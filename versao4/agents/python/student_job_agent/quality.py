"""Checks estruturais, sem thresholds estatísticos implícitos."""
from __future__ import annotations
from typing import Iterable
def check(code:str,severity:str,status:str,observed:dict,threshold:dict)->dict:return {"check_code":code,"severity":severity,"status":status,"observed":observed,"threshold":threshold}
def silver_checks(observations:list[dict],jobs:list[dict],triage_rows:list[dict],skills:list[dict],ruleset:str,enrichment_rows:list[dict]|None=None)->list[dict]:
    job_ids=[row["job_id"] for row in jobs]; triage_ids=[row["job_id"] for row in triage_rows]; skill_keys=[(r["job_id"],r["skill_id"]) for r in skills]
    categories={r.get("triage_class") for r in triage_rows}; valid=categories <= {"tech","ambigua","nao_tech"}
    enrichment_rows=enrichment_rows or []
    enrichment_ids=[row.get("job_id") for row in enrichment_rows]; valid_states={"ja_preenchida","sem_descricao","preserved","succeeded","skipped","failed","retryable","pending"}
    return [check("dedup.job_id_unique","blocking","passed" if len(job_ids)==len(set(job_ids)) else "failed",{"rows":len(job_ids),"distinct":len(set(job_ids))},{"unique":True}),check("dedup.observation_links","blocking","passed" if len(jobs)<=len(observations) else "failed",{"observations":len(observations),"jobs":len(jobs)},{"jobs_lte_observations":True}),check("triage.categories","blocking","passed" if valid and set(job_ids)==set(triage_ids) else "failed",{"categories":sorted(str(x) for x in categories),"jobs":len(job_ids),"triage":len(triage_ids)},{"valid_categories":True}),check("enrichment.unique_and_states","blocking","passed" if len(enrichment_ids)==len(set(enrichment_ids)) and set(enrichment_ids)==set(job_ids) and {row.get("enrichment_status") for row in enrichment_rows}<=valid_states else "failed",{"rows":len(enrichment_ids),"distinct":len(set(enrichment_ids))},{"one_per_job":True,"states":"explicit"}),check("skills.unique_per_job","blocking","passed" if len(skill_keys)==len(set(skill_keys)) else "failed",{"rows":len(skill_keys),"distinct":len(set(skill_keys))},{"unique":True}),check("ruleset.traceable","blocking","passed" if ruleset else "failed",{"ruleset":ruleset},{"present":True})]

def gold_checks(dataset:str,rows:list[dict])->list[dict]:
    """Checks matemáticos comuns; baixa cobertura é informação, não bloqueio."""
    percentages=[row for row in rows if "share" in row and row.get("share") is not None]
    shares_ok=all(0<=float(row["share"])<=1 and (int(row.get("denominator",0)) != 0 or float(row["share"])==0) for row in percentages)
    salary_ok=all(row.get("salary_unit") in ("BRL/month",None) and (row.get("median") is None or row.get("q1") is None or row.get("q3") is None or row["q1"]<=row["median"]<=row["q3"]) for row in rows) if dataset=="salary_distribution" else True
    ids=[tuple(sorted((key,str(value)) for key,value in row.items() if key not in ("distribution",))) for row in rows]
    return [check("gold.percentages_valid","blocking","passed" if shares_ok else "failed",{"rows":len(percentages)},{"range":"[0,1]"}),check("gold.salary_units_and_quartiles","blocking","passed" if salary_ok else "failed",{"dataset":dataset},{"unit":"BRL/month when available"}),check("gold.rows_unique","blocking","passed" if len(ids)==len(set(ids)) else "failed",{"rows":len(ids),"distinct":len(set(ids))},{"unique":True})]
