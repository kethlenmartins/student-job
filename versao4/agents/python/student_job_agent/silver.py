"""Transformações determinísticas que reproduzem a metodologia V3."""
from __future__ import annotations
import re
from typing import Any
from .criteria import normalize
def ordered(rows:list[dict[str,str]])->list[dict[str,str]]: return sorted(rows,key=lambda r:float(r.get("Prioridade") or "inf"))
def match_columns(rows:list[dict[str,str]], title:object)->str:
    text=normalize(title)
    if not text:return "n/e"
    result="n/f"
    for row in ordered(rows):
        term=normalize(row.get("Cargo"))
        if term and f" {term} " in f" {text} ":
            for column,value in list(row.items())[2:]:
                if str(value).strip()=="1": result=column; break
    return result
def triage(title:object, criteria:dict[str,Any])->dict[str,Any]:
    text=f" {normalize(title)} "; tech=[r.get("Cargo","") for r in ordered(criteria["sheets"]["palavras_chave"]) if normalize(r.get("Cargo")) and f" {normalize(r.get('Cargo'))} " in text]; blocked=[r.get("Termo","") for r in criteria["sheets"]["blacklist"] if normalize(r.get("Termo")) and f" {normalize(r.get('Termo'))} " in text]
    return {"triage_class":"tech" if tech and not blocked else "ambigua" if tech else "nao_tech","matched_tech_terms":tech,"matched_blacklist_terms":blocked}
def location(value:object, description:object, criteria:dict[str,Any])->tuple[str,str,str]:
    raw=str(value or "").strip()
    if not raw:return "n/e","n/e","n/e"
    rows=criteria["sheets"]["cidades"]; row=next((r for r in rows if r.get("Local")==raw),None) or next((r for r in rows if normalize(r.get("Local"))==normalize(raw)),None)
    city,state,kind=(row.get("Local Cidade","n/f"),row.get("Local Estado","n/f"),row.get("Local Tipo","n/f")) if row else ("n/f","n/f","n/f")
    if not row and "," in raw:
        suffix=raw.rsplit(",",1)[1].strip(); state_row=next((r for r in rows if normalize(r.get("Local"))==normalize(suffix)),None)
        if state_row: state,kind=state_row.get("Local Estado","n/f"),"nacional"
    desc=str(description or "")
    if kind not in ("remoto","internacional"):
        if re.search(r"(?:100\s*%\s*remoto|modelo\s+(?:de\s+trabalho\s+)?remoto|vaga\s+remota|fully\s+remote)",desc,re.I):kind="remoto"
        elif re.search(r"(?:modelo\s+(?:de\s+trabalho\s+)?h[íi]brid|trabalho\s+h[íi]brid|vaga\s+h[íi]brid)",desc,re.I):kind="hibrido"
    return city,state,kind
def salary(raw:object,criteria:dict[str,Any])->dict[str,str|float|None]:
    value=str(raw or "").strip()
    if not value:return {"salary_normalized":"n/e","salary_band":"n/e","salary_month_min":None,"salary_month_average":None,"salary_month_max":None,"salary_unit":None}
    row=next((r for r in criteria["sheets"]["salario"] if r.get("Salario")==value),None)
    if not row:return {"salary_normalized":"n/f","salary_band":"n/f","salary_month_min":None,"salary_month_average":None,"salary_month_max":None,"salary_unit":None}
    def number(name:str)->float|None:
        try:return float(str(row.get(name,"")).replace(",","."))
        except ValueError:return None
    return {"salary_normalized": value, "salary_band":row.get("faixa","n/f"), "salary_month_min":number("mês mín"), "salary_month_average":number("mês média"), "salary_month_max":number("mês máx"), "salary_unit":"BRL/month"}
def skills(text:object,criteria:dict[str,Any])->list[dict[str,str]]:
    source=normalize(text); found=[]
    for row in criteria["sheets"]["skills"]:
        terms=[row.get("Skill","")]+str(row.get("Sinônimos","")).split(",")
        if any(t and (normalize(t)=="r" and re.search(r"(?<!\w)r(?!\w)",source) or normalize(t)!="r" and re.search(rf"(?<!\w){re.escape(normalize(t))}(?!\w)",source)) for t in terms):found.append({"skill_name":row.get("Skill",""),"skill_type":row.get("Tipo",""),"skill_class":row.get("Classe",""),"skill_domain":row.get("Domínio","")})
    return found
def ai_terms(text:object,criteria:dict[str,Any])->list[str]:
    source=normalize(text); return [r.get("Palavra","") for r in criteria["sheets"]["IA"] if normalize(r.get("Palavra")) and re.search(rf"(?<!\w){re.escape(normalize(r.get('Palavra')))}(?!\w)",source)]
