"""Checks estruturais, sem thresholds estatísticos implícitos."""
from __future__ import annotations
from typing import Iterable
def check(code:str,severity:str,status:str,observed:dict,threshold:dict)->dict:return {"check_code":code,"severity":severity,"status":status,"observed":observed,"threshold":threshold}
def silver_checks(observations:list[dict],jobs:list[dict],triage_rows:list[dict],skills:list[dict],ruleset:str)->list[dict]:
    job_ids=[row["job_id"] for row in jobs]; triage_ids=[row["job_id"] for row in triage_rows]; skill_keys=[(r["job_id"],r["skill_id"]) for r in skills]
    categories={r.get("triage_class") for r in triage_rows}; valid=categories <= {"tech","ambigua","nao_tech"}
    return [check("dedup.job_id_unique","blocking","passed" if len(job_ids)==len(set(job_ids)) else "failed",{"rows":len(job_ids),"distinct":len(set(job_ids))},{"unique":True}),check("dedup.observation_links","blocking","passed" if len(jobs)<=len(observations) else "failed",{"observations":len(observations),"jobs":len(jobs)},{"jobs_lte_observations":True}),check("triage.categories","blocking","passed" if valid and set(job_ids)==set(triage_ids) else "failed",{"categories":sorted(str(x) for x in categories),"jobs":len(job_ids),"triage":len(triage_ids)},{"valid_categories":True}),check("skills.unique_per_job","blocking","passed" if len(skill_keys)==len(set(skill_keys)) else "failed",{"rows":len(skill_keys),"distinct":len(set(skill_keys))},{"unique":True}),check("ruleset.traceable","blocking","passed" if ruleset else "failed",{"ruleset":ruleset},{"present":True})]
