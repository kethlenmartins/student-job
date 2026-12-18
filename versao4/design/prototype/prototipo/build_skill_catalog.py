"""Extract only explicit skill definitions from preserved methodology workbooks."""
import csv
import io
import json
import re
import unicodedata
from hashlib import sha256
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[4]
NS = {'x': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}


def slug(value):
    value = value.replace('C++', 'cplusplus').replace('c++', 'cplusplus').replace('C#', 'csharp').replace('c#', 'csharp')
    value = unicodedata.normalize('NFKD', value.casefold())
    value = ''.join(c for c in value if not unicodedata.combining(c))
    return re.sub(r'\s+', '_', re.sub(r'[^a-z0-9\s#+.]', ' ', value).strip())


def workbook_rows(blob, sheet='skills'):
    with ZipFile(io.BytesIO(blob)) as archive:
        strings = []
        if 'xl/sharedStrings.xml' in archive.namelist():
            shared = ET.fromstring(archive.read('xl/sharedStrings.xml'))
            strings = [''.join(t.text or '' for t in item.findall('.//x:t', NS)) for item in shared]
        book = ET.fromstring(archive.read('xl/workbook.xml'))
        sheets = [node.attrib['name'] for node in book.findall('x:sheets/x:sheet', NS)]
        index = sheets.index(sheet) + 1
        root = ET.fromstring(archive.read(f'xl/worksheets/sheet{index}.xml'))
        rows = []
        for row in root.findall('.//x:sheetData/x:row', NS):
            values = {}
            for cell in row.findall('x:c', NS):
                col = re.match('[A-Z]+', cell.attrib['r']).group()
                node = cell.find('x:v', NS)
                if node is not None:
                    values[col] = strings[int(node.text)] if cell.attrib.get('t') == 's' else node.text
                elif cell.attrib.get('t') == 'inlineStr':
                    values[col] = ''.join(n.text or '' for n in cell.findall('.//x:t', NS))
            rows.append(values)
        header = rows.pop(0)
        return [{label: row.get(col, '') for col, label in header.items()} for row in rows]


def build(zip_2025=None):
    prototype = Path(__file__).resolve().parents[1]
    with ZipFile(zip_2025 or ROOT / 'Códigos Webscrapping (10).zip') as archive:
        old = archive.read('Códigos Webscrapping/data/criterios.xlsx')
    new = (ROOT / 'webscrapping/versao3/criterios-2026.xlsx').read_bytes()
    source = {'2025': (old, 'snapshot-10:criterios.xlsx#skills'),
              '2026-07': (new, 'criterios-2026.xlsx#skills; correspondência por cabeçalho, edição de julho não comprovada'),
              '2026-11': (new, 'criterios-2026.xlsx#skills')}
    catalog = {}
    for research, (blob, provenance) in source.items():
        definitions = {}
        for row in workbook_rows(blob):
            name = row.get('Skill', '').strip()
            if name:
                definitions['sk_' + slug(name)] = row
        csv_path = prototype / f'.local/historical/{research}/scp_03.csv'
        if research == '2026-11':
            csv_path = ROOT / 'webscrapping/versao3/data/runs/2026-nova/analytics/scp_03.csv'
        with csv_path.open(encoding='utf-8-sig', newline='') as stream:
            columns = next(csv.reader(stream))
        entries = []
        for col in columns:
            if not col.startswith('sk_'):
                continue
            rule = definitions.get(col)
            aliases = [part.strip() for part in re.split('[;,|]', rule.get('Sinônimos', '')) if part.strip()] if rule else []
            kind = rule.get('Tipo', '').strip().casefold() if rule else ''
            entries.append({'id': f'{research}:{col}', 'column': col, 'name': rule.get('Skill', col[3:].replace('_', ' ')) if rule else col[3:].replace('_', ' '),
                            'category': (rule.get('Domínio') or rule.get('Classe') or rule.get('Tipo') or None) if rule else None,
                            'kind': ('hard skill' if kind == 'programação' else kind) if kind in ('hard skill', 'soft skill', 'programação') else None,
                            'aliases': aliases, 'research_id': research, 'methodology_version': provenance,
                            'availability': 'available', 'classification_source': provenance if rule else None,
                            'criteria_sha256': sha256(blob).hexdigest()})
        catalog[research] = entries
    return {'version': 'skill-catalog-v1', 'studies': catalog}


if __name__ == '__main__':
    target = Path(__file__).with_name('skill-catalog-v1.json')
    target.write_text(json.dumps(build(), ensure_ascii=False, indent=2) + '\n')
    print(target)
