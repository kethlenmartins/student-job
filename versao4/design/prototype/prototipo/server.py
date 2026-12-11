"""Servidor local da simulação de governança do CDL."""
import argparse
import hmac
import json
import os
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import secrets
import subprocess
import threading
import time
from urllib.parse import parse_qs, unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_FILES = {'/index.html', '/app.js', '/style.css', '/tokens-v4.css', '/fixtures.js', '/publicacao.js', '/GOVERNANCA.md'}
VERSIONS = json.loads(subprocess.check_output(['node', str(ROOT / 'prototipo/snapshots.mjs')]))
INITIAL = {
    'history': [
        {'id': 'publicacao-arquivo', 'round': 'legado-2025', 'version': 'v3-arquivo', 'approval': 'Arquivo legado'},
        {'id': 'publicacao-inicial', 'round': 'estudo-2026', 'version': '2026-publicado', 'approval': 'Publicação do estudo'},
    ],
    'approved': {},
}
NAMES = {'legado-2025': 'Rodada 2025 · legado', 'estudo-2026': 'Estudo 2026', 'alfa': 'Rodada Alfa', 'beta': 'Rodada Beta'}
LOCK = threading.RLock()
SESSIONS = {}


def data(round_id, version):
    return VERSIONS[round_id][version]


def deltas(current, previous):
    if not previous or current['schema'] != previous['schema']:
        return {}
    def difference(a, b):
        return round(a - b, 2)
    previous_areas = {a['id']: a['pct'] for a in previous['areas']}
    previous_english = dict(previous['englishLevels'])
    previous_soft = {row['n']: row['p'] for row in previous['softMarket']}
    return {
        'population': current['population'] - previous['population'],
        'areas': {a['id']: difference(a['pct'], previous_areas[a['id']]) for a in current['areas'] if a['id'] in previous_areas},
        'english': {name: difference(value, previous_english[name]) for name, value in current['englishLevels'] if name in previous_english},
        'soft': {row['n']: difference(row['p'], previous_soft[row['n']]) for row in current['softMarket'] if row['n'] in previous_soft},
    }


def active_payload():
    current = STORE['history'][-1]
    previous = STORE['history'][-2] if len(STORE['history']) > 1 else None
    current_data = data(current['round'], current['version'])
    previous_data = data(previous['round'], previous['version']) if previous else None
    return public_projection(current_data, previous_data)


def public_projection(current_data, previous_data):
    fields = ('synthetic', 'edition', 'period', 'source', 'collected', 'population', 'areas', 'salarios',
              'sectors', 'softMarket', 'hardMarket', 'englishLevels', 'aiSalary', 'aiByArea2026', 'salarySimulation')
    return {**{key: current_data[key] for key in fields if key in current_data}, 'changes': deltas(current_data, previous_data)}


def save(store):
    STORE_PATH.parent.mkdir(parents=True, exist_ok=True)
    temp = STORE_PATH.with_suffix('.tmp')
    temp.write_text(json.dumps(store, ensure_ascii=False))
    os.replace(temp, STORE_PATH)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'private, no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        super().end_headers()

    def response(self, content, status=200, cookie=None):
        raw = json.dumps(content, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(raw)))
        if cookie is not None:
            origin = urlsplit(self.headers.get('Origin', ''))
            https = (self.headers.get('X-Forwarded-Proto') == 'https' or
                     (origin.scheme == 'https' and origin.netloc in {
                         self.headers.get('Host'), self.headers.get('X-Forwarded-Host')
                     }))
            policy = 'SameSite=None; Secure; Partitioned' if https else 'SameSite=Strict'
            self.send_header('Set-Cookie', f'cdl_proto={cookie}; Path=/; HttpOnly; {policy}; Max-Age={28800 if cookie else 0}')
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(raw)

    def session(self):
        cookie = SimpleCookie()
        try:
            cookie.load(self.headers.get('Cookie', ''))
        except Exception:
            return None, None
        token = cookie['cdl_proto'].value if 'cdl_proto' in cookie else None
        with LOCK:
            entry = SESSIONS.get(token)
            if entry and entry['expires'] > time.monotonic():
                return token, entry
        return token, None

    def do_POST(self):
        path = urlsplit(self.path).path
        origin = self.headers.get('Origin')
        hosts = {self.headers.get('Host'), self.headers.get('X-Forwarded-Host')}
        if (origin and urlsplit(origin).netloc not in hosts) or self.headers.get_content_type() != 'application/json':
            return self.response({'error': 'Origem ou formato inválido.'}, 403)
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 4096:
                raise ValueError()
            body = json.loads(self.rfile.read(size))
            if not isinstance(body, dict):
                raise ValueError()
        except (ValueError, UnicodeError):
            return self.response({'error': 'Corpo inválido.'}, 400)

        token, session = self.session()
        if path == '/api/session':
            code = body.get('code')
            if not isinstance(code, str):
                return self.response({'error': 'Informe o código da sessão CDL.'}, 400)
            publish = hmac.compare_digest(code, CDL_CODE)
            if not publish and not (READ_CODE and hmac.compare_digest(code, READ_CODE)):
                return self.response({'error': 'Código CDL inválido.'}, 403)
            token = secrets.token_urlsafe(32)
            with LOCK:
                SESSIONS[token] = {'publish': publish, 'expires': time.monotonic() + 28800}
            return self.response({'role': 'CDL', 'canPublish': publish}, cookie=token)
        if path == '/api/session/logout':
            with LOCK:
                SESSIONS.pop(token, None)
            return self.response({'role': 'Viewer'}, cookie='')
        if path not in ('/api/cdl/approve', '/api/cdl/publish'):
            return self.response({'error': 'Rota inexistente.'}, 404)
        if not session or not session['publish']:
            return self.response({'error': 'Aprovação e publicação exigem autorização CDL.'}, 403)
        round_id, version = body.get('round'), body.get('version')
        if not isinstance(round_id, str) or round_id not in ('alfa', 'beta') or not isinstance(version, str) or version not in VERSIONS[round_id]:
            return self.response({'error': 'Rodada ou versão de simulação inválida.'}, 400)
        key = round_id + ':' + version
        with LOCK:
            if any(row['round'] == round_id for row in STORE['history']):
                return self.response({'error': 'Esta rodada já tem uma publicação preservada.'}, 409)
            store = json.loads(json.dumps(STORE))
            if path.endswith('/approve'):
                store['approved'][key] = True
            else:
                if not store['approved'].get(key):
                    return self.response({'error': 'Aprove a versão Gold selecionada antes de publicar.'}, 409)
                store['history'].append({'id': secrets.token_hex(8), 'round': round_id, 'version': version,
                                         'approval': 'Aprovação CDL · simulação'})
            save(store)
            STORE.update(store)
            return self.response({'ok': True})

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        url = urlsplit(self.path)
        path = unquote(url.path)
        if not path.startswith('/') or any(part in ('.', '..') for part in path.split('/')) or '//' in path or '\\' in path:
            return self.response({'error': 'Rota inválida.'}, 404)
        _, session = self.session()
        if path == '/api/session':
            return self.response({'role': 'CDL' if session else 'Viewer', 'canPublish': bool(session and session['publish'])})
        if path == '/api/publication/current':
            if url.query:
                return self.response({'error': 'A publicação vigente não recebe seletores de rodada ou versão.'}, 400)
            with LOCK:
                return self.response(active_payload())
        if path.startswith('/api/cdl/'):
            if not session:
                return self.response({'error': 'Acesso reservado ao CDL.'}, 403)
            with LOCK:
                if path == '/api/cdl/catalog':
                    return self.response({
                        'rounds': [{'id': key, 'name': NAMES[key], 'versions': list(versions),
                                    'edition': next(iter(versions.values()))['edition'],
                                    'period': next(iter(versions.values()))['period']}
                                   for key, versions in VERSIONS.items()],
                        'current': STORE['history'][-1], 'history': STORE['history'], 'approved': STORE['approved'],
                        'canPublish': session['publish'],
                    })
                if path == '/api/cdl/preview':
                    query = parse_qs(url.query)
                    round_id = query.get('round', [''])[0]
                    version = query.get('version', [''])[0]
                    candidate = VERSIONS.get(round_id, {}).get(version)
                    if not candidate:
                        return self.response({'error': 'Não há prévia para esta seleção.'}, 404)
                    current = STORE['history'][-1]
                    if (round_id, version) == (current['round'], current['version']):
                        return self.response(active_payload())
                    published_index = next((i for i, record in enumerate(STORE['history'])
                                            if (record['round'], record['version']) == (round_id, version)), None)
                    previous = None
                    if published_index is None:
                        previous = current
                    elif published_index > 0:
                        previous = STORE['history'][published_index - 1]
                    previous_data = data(previous['round'], previous['version']) if previous else None
                    return self.response(public_projection(candidate, previous_data))
                if path.startswith('/api/cdl/rounds/'):
                    round_id = path.rsplit('/', 1)[-1]
                    version = parse_qs(url.query).get('version', [''])[0]
                    if version not in VERSIONS.get(round_id, {}):
                        return self.response({'error': 'Rodada ou versão inexistente.'}, 404)
                    return self.response(data(round_id, version))
            return self.response({'error': 'Rota inexistente.'}, 404)
        if path.startswith('/api/'):
            return self.response({'error': 'Rota inexistente.'}, 404)
        is_studio = path == '/experimentos' or path.startswith('/experimentos/')
        if is_studio and not session:
            if path in ('/experimentos', '/experimentos/', '/experimentos/index.html'):
                self.send_response(303)
                self.send_header('Location', '/')
                self.end_headers()
                return
            return self.response({'error': 'Acesso reservado ao CDL.'}, 403)
        if path.startswith('/prototipo/') or not (
            path in PUBLIC_FILES or path == '/' or path.startswith('/fonts/') or session
        ):
            return self.response({'error': 'Acesso reservado ao CDL.'}, 403)
        if path != '/' and (ROOT / path.lstrip('/')).is_dir() and not is_studio:
            return self.response({'error': 'Rota inexistente.'}, 404)
        super().do_HEAD() if self.command == 'HEAD' else super().do_GET()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--host', default='0.0.0.0')
    parser.add_argument('--port', type=int, default=3000)
    parser.add_argument('--state', type=Path, default=Path('/tmp/cdl-publicacao-state.json'))
    args = parser.parse_args()
    STORE_PATH = args.state
    CDL_CODE = os.environ.get('CDL_DEMO_CODE')
    READ_CODE = os.environ.get('CDL_READ_CODE')
    if not CDL_CODE:
        parser.error('Defina CDL_DEMO_CODE para iniciar a simulação.')
    STORE = json.loads(STORE_PATH.read_text()) if STORE_PATH.exists() else INITIAL
    ThreadingHTTPServer((args.host, args.port), Handler).serve_forever()
