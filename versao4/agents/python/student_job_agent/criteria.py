"""Leitura reproduzível da planilha V3, sem depender de pandas/openpyxl."""
from __future__ import annotations
import hashlib, json, xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile
from typing import Any

NS={"m":"http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
ACTIVE_SHEETS=("palavras_chave","blacklist","tipo_cargo","nivel_cargo","vagas_juniores","cidades","salario","skills","IA")
def normalize(value: object) -> str:
    import unicodedata
    return "".join(c for c in unicodedata.normalize("NFKD",str(value or "")) if not unicodedata.combining(c)).lower().strip()
def _column(ref: str)->int:
    value=0
    for char in "".join(c for c in ref if c.isalpha()): value=value*26+ord(char.upper())-64
    return value-1
def workbook(path: Path)->dict[str,list[dict[str,str]]]:
    with ZipFile(path) as z:
        shared=ET.fromstring(z.read("xl/sharedStrings.xml")); strings=["".join(x.itertext()) for x in shared.findall("m:si",NS)]
        book=ET.fromstring(z.read("xl/workbook.xml")); sheets=[x.get("name","") for x in book.findall(".//m:sheet",NS)]
        result={}
        for index,name in enumerate(sheets,1):
            doc=ET.fromstring(z.read(f"xl/worksheets/sheet{index}.xml")); lines=[]
            for row in doc.findall(".//m:sheetData/m:row",NS):
                cells={}
                for cell in row.findall("m:c",NS):
                    raw=(cell.findtext("m:v",default="",namespaces=NS)); cells[_column(cell.get("r","A1"))]=strings[int(raw)] if cell.get("t")=="s" and raw else raw
                if cells: lines.append([cells.get(i,"") for i in range(max(cells)+1)])
            if lines: result[name]=[{header: line[i] if i<len(line) else "" for i,header in enumerate(lines[0])} for line in lines[1:]]
    return result
def snapshot(source: Path, destination: Path, rules_version: str="v3-2026") -> Path:
    sheets=workbook(source); selected={name:sheets.get(name,[]) for name in ACTIVE_SHEETS}; destination.mkdir(parents=True,exist_ok=True)
    payload={"schema_version":"1.0","rules_version":rules_version,"source_sha256":hashlib.sha256(source.read_bytes()).hexdigest(),"active_sheets":list(ACTIVE_SHEETS),"sheets":selected}
    snapshot_path=destination/"criteria_snapshot.json"; snapshot_path.write_text(json.dumps(payload,ensure_ascii=False,sort_keys=True),encoding="utf-8")
    schema={"active_sheets":list(ACTIVE_SHEETS),"normalization":"NFKD, remove accents, lowercase, trim","priority":"ascending numeric; V3 matching retains the last matching row"}; schema_path=destination/"criteria_schema.json"; schema_path.write_text(json.dumps(schema,ensure_ascii=False,indent=2),encoding="utf-8")
    manifest={"rules_version":rules_version,"source":str(source),"source_sha256":payload["source_sha256"],"artifacts":{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in (snapshot_path,schema_path)},"sheet_counts":{n:len(v) for n,v in selected.items()}}
    (destination/"criteria_manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding="utf-8"); return snapshot_path
def load_snapshot(path: Path)->dict[str,Any]: return json.loads(path.read_text(encoding="utf-8"))
