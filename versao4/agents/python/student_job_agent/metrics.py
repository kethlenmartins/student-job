"""Catálogo semântico e produtos Gold reproduzíveis da metodologia V3."""
from __future__ import annotations
from collections import defaultdict
from typing import Any, Iterable

METRIC_VERSION="gold-v2-v3-methodology"
# Fonte única Python para fórmulas; a API será reconciliada somente na F4C.
METRICS={
 "MKT-01":{"dataset":"market_overview","unit":"count","formula":"count(jobs_curated)","dimensions":(),"population":"vagas únicas Tech"},"MKT-02":{"dataset":"market_overview","unit":"percent","formula":"descrições/vagas Tech","dimensions":(),"population":"vagas Tech"},"MKT-03":{"dataset":"market_overview","unit":"percent","formula":"salários mensais/vagas Tech","dimensions":(),"population":"vagas Tech"},
 "AREA-01":{"dataset":"area_seniority","unit":"count","formula":"count distinct job_id","dimensions":("area",),"population":"vagas Tech"},"AREA-02":{"dataset":"area_seniority","unit":"percent","formula":"área/vagas Tech","dimensions":("area",),"population":"vagas Tech"},"AREA-03":{"dataset":"area_seniority","unit":"count","formula":"count distinct job_id","dimensions":("area","seniority"),"population":"vagas Tech"},
 "SKL-01":{"dataset":"skill_demand","unit":"count","formula":"count distinct job_id por competência","dimensions":("skill_name","skill_type","area","seniority"),"population":"vagas Tech com descrição"},"SKL-02":{"dataset":"skill_demand","unit":"percent","formula":"vagas com competência/população elegível","dimensions":("skill_name","skill_type","area","seniority"),"population":"vagas Tech com descrição"},
 "SAL-01":{"dataset":"salary_distribution","unit":"currency_brl_month","formula":"percentile 0.5","dimensions":("area","seniority"),"population":"vagas com BRL/month"},"SAL-02":{"dataset":"salary_distribution","unit":"currency_brl_month","formula":"percentile 0.25 e 0.75","dimensions":("area","seniority"),"population":"vagas com BRL/month"},
 "GEO-01":{"dataset":"geography","unit":"count","formula":"count distinct job_id","dimensions":("state","city","work_modality"),"population":"vagas Tech; localização efetiva"},"GEO-02":{"dataset":"geography","unit":"count","formula":"count distinct job_id","dimensions":("work_modality",),"population":"vagas Tech"},
 "AI-01":{"dataset":"ai_trends","unit":"count","formula":"count distinct job_id com termo IA","dimensions":("area","ai_kind","term"),"population":"vagas Tech com descrição"},"AI-02":{"dataset":"ai_trends","unit":"percent","formula":"vagas IA/população elegível","dimensions":("area","ai_kind","term"),"population":"vagas Tech com descrição"},
 "HIST-01":{"dataset":"historical_metrics","unit":"count","formula":"requer Gold histórico compatível","dimensions":(),"population":"edições comparáveis"},"HIST-02":{"dataset":"historical_metrics","unit":"percent","formula":"variação relativa somente com base não zero","dimensions":(),"population":"edições comparáveis"},"HIST-03":{"dataset":"historical_metrics","unit":"percent","formula":"diferença em pontos percentuais","dimensions":(),"population":"edições comparáveis"}}

def percentile(values:Iterable[float],fraction:float)->float|None:
    ordered=sorted(values)
    if not ordered:return None
    position=(len(ordered)-1)*fraction; lower=int(position); upper=min(lower+1,len(ordered)-1)
    return ordered[lower]+(ordered[upper]-ordered[lower])*(position-lower)
def validate_share(numerator:int,denominator:int,share:float)->bool:return denominator>=0 and 0<=share<=1 and ((denominator==0 and share==0) or (denominator>0 and abs(share-numerator/denominator)<1e-9))
def _d(value:Any)->str:return str(value or "unknown")
def _share(n:int,d:int)->float:return n/d if d else 0.0
def _group(rows:list[dict],keys:tuple[str,...])->dict[tuple[str,...],set[str]]:
    result:dict[tuple[str,...],set[str]]=defaultdict(set)
    for row in rows:result[tuple(_d(row.get(key)) for key in keys)].add(str(row["job_id"]))
    return result

def market_overview(observations:list[dict],jobs:list[dict],triage:list[dict],curated:list[dict],classified:list[dict])->list[dict]:
    tech={str(row["job_id"]) for row in curated}; lookup={str(row["job_id"]):row for row in classified}; descriptions=sum(bool(lookup.get(job,{}).get("description_text")) for job in tech); salaries=sum(lookup.get(job,{}).get("salary_month_average") is not None for job in tech); rows=[("bronze_observations",len(observations),None),("unique_jobs",len(jobs),None),("triaged_tech_jobs",sum(row.get("triage_class")=="tech" for row in triage),None),("final_tech_jobs",len(tech),None),("description_coverage",descriptions,len(tech)),("salary_coverage",salaries,len(tech))]
    return [{"metric":m,"metric_value":v,"numerator":v if d is not None else None,"denominator":d,"coverage":_share(v,d) if d is not None else None,"data_status":"available","metric_version":METRIC_VERSION} for m,v,d in rows]

def area_seniority(curated:list[dict],classified:list[dict])->list[dict]:
    lookup={str(row["job_id"]):row for row in classified}; rows=[{**lookup[str(row["job_id"])],"job_id":str(row["job_id"])} for row in curated if str(row["job_id"]) in lookup]; total=len(rows); out=[]
    for grain,groups in (("area",_group(rows,("area",))),("area_seniority",_group(rows,("area","seniority"))),("area_role_type",_group(rows,("area","role_type")))):
        for key,ids in sorted(groups.items()):out.append({"grain":grain,"area":key[0],"seniority":key[1] if grain=="area_seniority" else None,"role_type":key[1] if grain=="area_role_type" else None,"job_count":len(ids),"denominator":total,"share":_share(len(ids),total),"metric_version":METRIC_VERSION})
    return out

def skill_demand(curated:list[dict],classified:list[dict],skills:list[dict])->list[dict]:
    tech={str(row["job_id"]) for row in curated}; meta={str(row["job_id"]):row for row in classified}; eligible={job for job in tech if meta.get(job,{}).get("description_text")}; groups:dict[tuple[str,str,str,str],set[str]]=defaultdict(set)
    for row in skills:
        job=str(row["job_id"])
        if job in eligible:groups[(str(row.get("skill_name") or "unknown"),_d(row.get("skill_type")),_d(meta[job].get("area")),_d(meta[job].get("seniority")))].add(job)
    return [{"skill_name":k[0],"skill_type":k[1],"area":k[2],"seniority":k[3],"job_count":len(ids),"denominator":len(eligible),"share":_share(len(ids),len(eligible)),"metric_version":METRIC_VERSION} for k,ids in sorted(groups.items())]

def salary_distribution(curated:list[dict],classified:list[dict])->list[dict]:
    tech={str(row["job_id"]) for row in curated}; groups:dict[tuple[str,str],list[float]]=defaultdict(list)
    for row in classified:
        if str(row["job_id"]) in tech and row.get("salary_unit")=="BRL/month" and isinstance(row.get("salary_month_average"),(int,float)):groups[(_d(row.get("area")),_d(row.get("seniority")))].append(float(row["salary_month_average"]))
    out=[]
    for (area,seniority),values in sorted(groups.items()):out.append({"area":area,"seniority":seniority,"salary_unit":"BRL/month","valid_salary_count":len(values),"median":percentile(values,.5),"q1":percentile(values,.25),"q3":percentile(values,.75),"minimum":min(values),"maximum":max(values),"distribution":values,"data_status":"available","metric_version":METRIC_VERSION})
    return out or [{"area":"unknown","seniority":"unknown","salary_unit":None,"valid_salary_count":0,"median":None,"q1":None,"q3":None,"minimum":None,"maximum":None,"distribution":[],"data_status":"unavailable_no_compatible_monthly_salary","metric_version":METRIC_VERSION}]

def geography(curated:list[dict],classified:list[dict])->list[dict]:
    lookup={str(row["job_id"]):row for row in classified}; rows=[{**lookup[str(row["job_id"])] ,"job_id":str(row["job_id"])} for row in curated if str(row["job_id"]) in lookup]; total=len(rows); out=[]
    for grain,groups in (("state_city_modality",_group(rows,("state","city","work_modality"))),("modality",_group(rows,("work_modality",)))):
        for key,ids in sorted(groups.items()):out.append({"grain":grain,"state":key[0] if grain=="state_city_modality" else None,"city":key[1] if grain=="state_city_modality" else None,"work_modality":key[-1],"job_count":len(ids),"denominator":total,"share":_share(len(ids),total),"metric_version":METRIC_VERSION})
    return out

def ai_trends(curated:list[dict],classified:list[dict],ai_rows:list[dict])->list[dict]:
    tech={str(row["job_id"]) for row in curated}; meta={str(row["job_id"]):row for row in classified}; eligible={job for job in tech if meta.get(job,{}).get("description_text")}; groups:dict[tuple[str,str,str],set[str]]=defaultdict(set)
    for row in ai_rows:
        job=str(row["job_id"])
        if job in eligible:groups[(_d(meta[job].get("area")),_d(row.get("ai_kind")),str(row.get("term") or "unknown"))].add(job)
    return [{"area":k[0],"ai_kind":k[1],"term":k[2],"job_count":len(ids),"denominator":len(eligible),"share":_share(len(ids),len(eligible)),"metric_version":METRIC_VERSION} for k,ids in sorted(groups.items())]
def historical_metrics()->list[dict]:return [{"data_status":"unavailable_historical_gold_required","metric_version":METRIC_VERSION}]
