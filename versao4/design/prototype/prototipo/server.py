"""Servidor local da simulação de governança do CDL.

O ambiente é definido pela rota: `/` é o Viewer e `/cdl/` é o CDL. Não há login nem sessão;
esta separação é demonstrativa e não constitui controle de acesso."""
import argparse
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import secrets
import subprocess
import threading
from urllib.parse import parse_qs, unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_PREFIXES = ('/fonts/', '/vendor/', '/grafo/')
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

    def response(self, content, status=200):
        raw = json.dumps(content, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(raw)))
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(raw)

    @staticmethod
    def environment(path):
        """Devolve (é CDL, caminho sem o prefixo /cdl)."""
        if path == '/cdl' or path.startswith('/cdl/'):
            return True, path[4:] or '/'
        return False, path

    def do_POST(self):
        cdl, path = self.environment(urlsplit(self.path).path)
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

        if path not in ('/api/cdl/approve', '/api/cdl/publish'):
            return self.response({'error': 'Rota inexistente.'}, 404)
        if not cdl:
            return self.response({'error': 'Aprovação e publicação pertencem ao ambiente CDL.'}, 403)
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
        if path == '/cdl':
            self.send_response(303)
            self.send_header('Location', '/cdl/')
            self.end_headers()
            return
        cdl, path = self.environment(path)
        self.path = path + ('?' + url.query if url.query else '')
        if path == '/api/session':
            return self.response({'role': 'CDL' if cdl else 'Viewer', 'canPublish': cdl})
        if path == '/api/publication/current':
            if url.query:
                return self.response({'error': 'A publicação vigente não recebe seletores de rodada ou versão.'}, 400)
            with LOCK:
                return self.response(active_payload())
        if path.startswith('/api/cdl/'):
            if not cdl:
                return self.response({'error': 'Acesso reservado ao CDL.'}, 403)
            with LOCK:
                if path == '/api/cdl/catalog':
                    return self.response({
                        'rounds': [{'id': key, 'name': NAMES[key], 'versions': list(versions),
                                    'edition': next(iter(versions.values()))['edition'],
                                    'period': next(iter(versions.values()))['period']}
                                   for key, versions in VERSIONS.items()],
                        'current': STORE['history'][-1], 'history': STORE['history'], 'approved': STORE['approved'],
                        'canPublish': True,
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
        if is_studio and not cdl:
            if path in ('/experimentos', '/experimentos/', '/experimentos/index.html'):
                self.send_response(303)
                self.send_header('Location', '/')
                self.end_headers()
                return
            return self.response({'error': 'Acesso reservado ao CDL.'}, 403)
        if path.startswith('/prototipo/') or not (
            path in PUBLIC_FILES or path == '/' or path.startswith(PUBLIC_PREFIXES) or cdl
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
    STORE = json.loads(STORE_PATH.read_text()) if STORE_PATH.exists() else INITIAL
    ThreadingHTTPServer((args.host, args.port), Handler).serve_forever()
