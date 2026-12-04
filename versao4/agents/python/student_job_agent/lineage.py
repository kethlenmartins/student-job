"""DAG explícito de produtos Silver/Gold; não depende da ordem de escrita."""
from __future__ import annotations
SILVER_DEPENDENCIES={"jobs_unique":(),"job_observation_links":("jobs_unique",),"tech_triage":("jobs_unique",),"job_enrichment":("jobs_unique",),"jobs_classified":("jobs_unique","tech_triage","job_enrichment"),"job_skills":("jobs_unique","job_enrichment"),"job_ai_terms":("jobs_unique","job_enrichment"),"jobs_curated":("jobs_unique","tech_triage","job_enrichment","jobs_classified","job_skills")}
GOLD_DEPENDENCIES={"market_overview":("jobs_unique","tech_triage","jobs_curated","jobs_classified"),"area_seniority":("jobs_curated","jobs_classified"),"skill_demand":("jobs_curated","job_skills","jobs_classified"),"salary_distribution":("jobs_curated","jobs_classified"),"geography":("jobs_curated","jobs_classified"),"ai_trends":("jobs_curated","jobs_classified","job_ai_terms"),"historical_metrics":()}
def dependencies(layer:str,name:str,versions:dict[str,str])->list[str]:
    table=SILVER_DEPENDENCIES if layer=="silver" else GOLD_DEPENDENCIES
    return [versions[item] for item in table[name] if item in versions]
