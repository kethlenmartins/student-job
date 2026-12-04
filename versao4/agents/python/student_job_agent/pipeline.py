"""Executor local determinístico para Bronze -> Silver -> Gold.

Usa apenas a biblioteca padrão para ser executável nas máquinas coletoras. Os
arquivos derivados são CSVs canônicos e manifestos JSON; Parquet pode substituir
esta materialização sem alterar os contratos lógicos.
"""
from __future__ import annotations

import csv
import hashlib
import json
import re
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse
from .criteria import load_snapshot
from .silver import ai_terms as v3_ai_terms, location as v3_location, match_columns as v3_match_columns, salary as v3_salary, skills as v3_skills, triage as v3_triage
from .lineage import dependencies
from .quality import gold_checks, silver_checks
from .enrichment import EnrichmentResult, merge_descriptions
from .metrics import METRIC_VERSION, ai_trends as gold_ai_trends, area_seniority as gold_area_seniority, geography as gold_geography, historical_metrics as gold_historical_metrics, market_overview as gold_market_overview, salary_distribution as gold_salary_distribution, skill_demand as gold_skill_demand

SCHEMA_VERSION = "1.0"
DEFAULT_TECH_TERMS = ("software", "developer", "desenvolvedor", "programador", "dados", "data", "analista", "devops", "cloud", "segurança", "security", "produto", "product", "ux", "ui", "qa", "teste", "infraestrutura", "sistemas")
DEFAULT_BLACKLIST = ("vendas", "comercial", "recepcionista", "cozinheiro", "enfermeiro", "motorista", "advogado")
DEFAULT_SKILLS = {"python": "linguagem", "java": "linguagem", "javascript": "linguagem", "sql": "banco_de_dados", "aws": "cloud", "azure": "cloud", "gcp": "cloud", "docker": "devops", "kubernetes": "devops", "excel": "ferramenta", "power bi": "bi", "machine learning": "ia", "inteligência artificial": "ia"}


def now() -> str:
    return datetime.now(timezone.utc).isoformat()


def digest(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def normal(value: object) -> str:
    value = "" if value is None else str(value)
    return re.sub(r"\s+", " ", value).strip().casefold()


def nullable(value: object) -> str | None:
    clean = str(value or "").strip()
    return None if not clean or clean.upper() == "NF" else clean


def source_job_id(url: str | None) -> str | None:
    if not url:
        return None
    parsed = urlparse(url)
    query = parse_qs(parsed.query)
    for name in ("jobListingId", "jobListingID", "jl"):
        if query.get(name):
            return query[name][0]
    match = re.search(r"jobListingId[=/](\d+)", url, re.I)
    return match.group(1) if match else None


def load_rules(path: Path | None) -> tuple[tuple[str, ...], tuple[str, ...], dict[str, str], str]:
    if not path:
        return DEFAULT_TECH_TERMS, DEFAULT_BLACKLIST, DEFAULT_SKILLS, "builtin-v1"
    raw = path.read_bytes()
    data = json.loads(raw)
    tech = tuple(normal(term) for term in data.get("tech_terms", DEFAULT_TECH_TERMS) if normal(term))
    blacklist = tuple(normal(term) for term in data.get("blacklist_terms", DEFAULT_BLACKLIST) if normal(term))
    skills = {normal(name): str(category) for name, category in data.get("skills", DEFAULT_SKILLS).items() if normal(name)}
    return tech, blacklist, skills, f"sha256:{hashlib.sha256(raw).hexdigest()}"


def contains_terms(text: str, terms: tuple[str, ...]) -> list[str]:
    return [term for term in terms if re.search(rf"(?<!\w){re.escape(term)}(?!\w)", text)]


def read_bronze(input_dir: Path, research_id: str) -> list[dict[str, Any]]:
    observations: list[dict[str, Any]] = []
    for path in sorted(input_dir.rglob("*.csv")):
        with path.open("r", encoding="utf-8-sig", newline="") as handle:
            for number, row in enumerate(csv.DictReader(handle), start=1):
                title = nullable(row.get("Funcao"))
                company = nullable(row.get("Empresa"))
                location = nullable(row.get("Localização"))
                url = nullable(row.get("URL"))
                raw_key = source_job_id(url)
                fallback = "|".join((normal(title), normal(company), normal(location)))
                key = f"source:{raw_key}" if raw_key else f"fallback:{fallback}"
                observations.append({
                    "observation_id": digest(f"{path.resolve()}:{number}"), "research_id": research_id,
                    "source_file": str(path), "row_number": number, "keyword": nullable(row.get("Palavra-chave")),
                    "searched_uf": nullable(row.get("UF buscada")), "searched_location": nullable(row.get("Local buscado")),
                    "title_raw": title, "company_raw": company, "location_raw": location,
                    "posted_at_raw": nullable(row.get("Data de Publicacao")), "description_raw": nullable(row.get("Skills Necessarias")),
                    "salary_raw": nullable(row.get("Média Salarial")), "source_url": url, "dedup_key": key,
                    "source_job_id": raw_key,
                })
    return observations


def write_csv(path: Path, rows: list[dict[str, Any]], fields: list[str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        for row in rows:
            writer.writerow({field: "" if row.get(field) is None else row.get(field) for field in fields})


def object_record(path: Path, root: Path) -> dict[str, Any]:
    content = path.read_bytes()
    return {"key": path.relative_to(root).as_posix(), "sha256": hashlib.sha256(content).hexdigest(), "bytes": len(content)}


def manifest(root: Path, research_id: str, layer: str, dataset_name: str, dataset_version_id: str, pipeline_run_id: str, rows: list[dict[str, Any]], artifact: Path, inputs: list[str], ruleset: str, checks: list[dict[str, Any]]) -> Path:
    document = {"schema_version": SCHEMA_VERSION, "research_id": research_id, "dataset_version_id": dataset_version_id, "dataset_name": dataset_name, "layer": layer, "pipeline_run_id": pipeline_run_id, "input_dataset_versions": inputs, "code_revision": "v4-local-pipeline", "ruleset_version": ruleset, "row_count": len(rows), "objects": [object_record(artifact, root)], "quality_checks": checks, "created_at": now()}
    target = artifact.with_suffix(".manifest.json")
    target.write_text(json.dumps(document, ensure_ascii=False, indent=2), encoding="utf-8")
    return target


def execute_pipeline(input_dir: Path, output_dir: Path, research_id: str, pipeline_run_id: str, rules_path: Path | None = None, criteria_snapshot: Path | None = None, enrichment_results: list[EnrichmentResult] | None = None) -> dict[str, Any]:
    """Materializa Silver/Gold e retorna a localização de todos os manifestos."""
    tech_terms, blacklist, skills, ruleset = load_rules(rules_path)
    criteria = load_snapshot(criteria_snapshot) if criteria_snapshot else None
    if criteria: ruleset = f"criteria:{criteria['source_sha256']}"
    observations = read_bronze(input_dir, research_id)
    by_key: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for observation in observations:
        by_key[observation["dedup_key"]].append(observation)
    jobs: list[dict[str, Any]] = []
    links: list[dict[str, Any]] = []
    for key, group in sorted(by_key.items()):
        representative = max(group, key=lambda item: sum(bool(item[name]) for name in ("title_raw", "company_raw", "location_raw", "description_raw", "source_url")))
        job_id = digest(f"{research_id}:{key}")
        jobs.append({"research_id": research_id, "job_id": job_id, "source_job_id": representative["source_job_id"], "dedup_key": key, "dedup_method": "source_job_id" if representative["source_job_id"] else "title_company_location", "dedup_ruleset_version": "v1", "representative_observation_id": representative["observation_id"], "title_raw": representative["title_raw"], "company_raw": representative["company_raw"], "location_raw": representative["location_raw"], "source_url": representative["source_url"], "description_text": representative["description_raw"], "source_observation_count": len(group)})
        links.extend({"research_id": research_id, "job_id": job_id, "observation_id": item["observation_id"], "match_rule": "dedup_key"} for item in group)
    # Resultados aceitos pelo control plane são consolidados antes das regras
    # dependentes de descrição; não sobrescrevem conteúdo já válido do Bronze.
    if enrichment_results: jobs = merge_descriptions(jobs, enrichment_results)
    triage: list[dict[str, Any]] = []
    enrichment: list[dict[str, Any]] = []
    classified: list[dict[str, Any]] = []
    job_skills: list[dict[str, Any]] = []
    job_ai_terms: list[dict[str, Any]] = []
    descriptions = {item["observation_id"]: item["description_raw"] for item in observations}
    job_lookup = {job["job_id"]: job for job in jobs}
    for job in jobs:
        title = normal(job["title_raw"])
        triage_result = v3_triage(job["title_raw"], criteria) if criteria else None
        matched = triage_result["matched_tech_terms"] if triage_result else contains_terms(title, tech_terms); blocked = triage_result["matched_blacklist_terms"] if triage_result else contains_terms(title, blacklist)
        triage_class = triage_result["triage_class"] if triage_result else "ambigua" if matched and blocked else "tech" if matched else "nao_tech"
        description = job.get("description_text") or descriptions.get(job["representative_observation_id"])
        enrichment_status = job.get("enrichment_status") or ("ja_preenchida" if description else "sem_descricao")
        triage.append({"research_id": research_id, "job_id": job["job_id"], "triage_class": triage_class, "matched_tech_terms": json.dumps(matched, ensure_ascii=False), "matched_blacklist_terms": json.dumps(blocked, ensure_ascii=False), "ruleset_version": ruleset, "classifier_kind": "rules", "review_status": "pending" if triage_class == "ambigua" else "not_required"})
        enrichment.append({"research_id": research_id, "job_id": job["job_id"], "source_url": job["source_url"], "description_text": description, "enrichment_status": enrichment_status, "processed_at": now()})
        area = v3_match_columns(criteria["sheets"]["palavras_chave"],job["title_raw"]) if criteria else "dados" if any(term in title for term in ("data", "dados", "analytics")) else "software" if any(term in title for term in ("dev", "software", "programador")) else None
        role_type = v3_match_columns(criteria["sheets"]["tipo_cargo"],job["title_raw"]) if criteria else None; seniority = v3_match_columns(criteria["sheets"]["nivel_cargo"],job["title_raw"]) if criteria else None
        city,state,modality=v3_location(job["location_raw"],description,criteria) if criteria else (None,None,None)
        source_salary=next((o["salary_raw"] for o in observations if o["observation_id"]==job["representative_observation_id"]),None)
        pay=v3_salary(source_salary,criteria) if criteria else {"salary_normalized":None,"salary_band":None,"salary_month_min":None,"salary_month_average":None,"salary_month_max":None,"salary_unit":None}
        classified.append({"research_id": research_id, "job_id": job["job_id"], "is_tech": str(triage_class == "tech").lower(), "area": area, "role_type": role_type, "seniority": seniority, "city": city, "state": state, "work_modality": modality, "salary_raw": source_salary, "salary_normalized": pay["salary_normalized"], "salary_band":pay["salary_band"], "salary_month_min":pay["salary_month_min"], "salary_month_average":pay["salary_month_average"], "salary_month_max":pay["salary_month_max"], "salary_unit":pay["salary_unit"], "description_text": description, "classification_status": "classified" if triage_class == "tech" else "unknown", "classifier_kind": "rules", "ruleset_version": ruleset})
        text = f"{title} {normal(description)}"
        detected = v3_skills(text,criteria) if criteria else [{"skill_name":name,"skill_type":category} for name,category in skills.items() if contains_terms(text,(name,))]
        for item in detected:
            name=item["skill_name"]; category=item.get("skill_type","")
            if name:
                job_skills.append({"research_id": research_id, "job_id": job["job_id"], "skill_id": digest(name)[:16], "skill_name": name, "skill_type": item.get("skill_type",category), "skill_class":item.get("skill_class",""), "skill_domain":item.get("skill_domain",""), "skill_category": category, "detected": "true", "classifier_kind": "rules", "ruleset_version": ruleset})
        for term in (v3_ai_terms(text,criteria) if criteria else []):
            job_ai_terms.append({"research_id":research_id,"job_id":job["job_id"],"term":term,"ai_kind":"mention","ruleset_version":ruleset})
    triage_lookup = {row["job_id"]: row for row in triage}; classified_lookup = {row["job_id"]: row for row in classified}
    curated = [{**job, "eligibility_reason": "tech_triage", "quality_flags": "[]", "area": classified_lookup[job["job_id"]]["area"]} for job in jobs if triage_lookup[job["job_id"]]["triage_class"] == "tech"]
    total = len(jobs); tech = len(curated)
    def gold_rows(rows:list[dict[str,Any]])->list[dict[str,Any]]: return [{"research_id":research_id,"pipeline_run_id":pipeline_run_id,"criteria_version":ruleset,"metric_definition_version":METRIC_VERSION,**row} for row in rows]
    overview=gold_rows(gold_market_overview(observations,jobs,triage,curated,classified)); area_seniority=gold_rows(gold_area_seniority(curated,classified)); skill_demand=gold_rows(gold_skill_demand(curated,classified,job_skills)); geography=gold_rows(gold_geography(curated,classified)); salary_distribution=gold_rows(gold_salary_distribution(curated,classified)); ai_trends=gold_rows(gold_ai_trends(curated,classified,job_ai_terms)); historical=gold_rows(gold_historical_metrics())
    silver = {"jobs_unique": (jobs, ["research_id", "job_id", "source_job_id", "dedup_key", "dedup_method", "dedup_ruleset_version", "representative_observation_id", "title_raw", "company_raw", "location_raw", "source_url", "description_text", "source_observation_count"]), "job_observation_links": (links, ["research_id", "job_id", "observation_id", "match_rule"]), "tech_triage": (triage, list(triage[0].keys()) if triage else ["research_id", "job_id", "triage_class"]), "job_enrichment": (enrichment, list(enrichment[0].keys()) if enrichment else ["research_id", "job_id", "enrichment_status"]), "jobs_classified": (classified, list(classified[0].keys()) if classified else ["research_id", "job_id", "classification_status"]), "job_skills": (job_skills, list(job_skills[0].keys()) if job_skills else ["research_id", "job_id", "skill_id"]), "job_ai_terms":(job_ai_terms,list(job_ai_terms[0].keys()) if job_ai_terms else ["research_id","job_id","term","ai_kind"]), "jobs_curated": (curated, list(curated[0].keys()) if curated else ["research_id", "job_id", "eligibility_reason"])}
    gold_rows_by_name={"market_overview":overview,"area_seniority":area_seniority,"skill_demand":skill_demand,"salary_distribution":salary_distribution,"geography":geography,"ai_trends":ai_trends,"historical_metrics":historical}
    gold_fields={"market_overview":["research_id","pipeline_run_id","criteria_version","metric_definition_version","metric","metric_value","numerator","denominator","coverage","data_status"],"area_seniority":["research_id","pipeline_run_id","criteria_version","metric_definition_version","grain","area","seniority","role_type","job_count","denominator","share"],"skill_demand":["research_id","pipeline_run_id","criteria_version","metric_definition_version","skill_name","skill_type","area","seniority","job_count","denominator","share"],"salary_distribution":["research_id","pipeline_run_id","criteria_version","metric_definition_version","area","seniority","salary_unit","valid_salary_count","median","q1","q3","minimum","maximum","distribution","data_status"],"geography":["research_id","pipeline_run_id","criteria_version","metric_definition_version","grain","state","city","work_modality","job_count","denominator","share"],"ai_trends":["research_id","pipeline_run_id","criteria_version","metric_definition_version","area","ai_kind","term","job_count","denominator","share"],"historical_metrics":["research_id","pipeline_run_id","criteria_version","metric_definition_version","data_status"]}
    gold = {name:(rows,list(rows[0].keys()) if rows else gold_fields[name]) for name,rows in gold_rows_by_name.items()}
    manifests: list[str] = []
    versions={name:digest(f"{research_id}:{pipeline_run_id}:{layer}:{name}:{ruleset}")[:32] for layer,datasets in (("silver",silver),("gold",gold)) for name in datasets}
    checks_by_dataset={name:silver_checks(observations,jobs,triage,job_skills,ruleset,enrichment) if name=="jobs_curated" else [{"check_code":"row_count_nonnegative","severity":"blocking","status":"passed","observed":{"row_count":len(rows)},"threshold":{"minimum":0}}] for name,(rows,_) in silver.items()}
    for layer, datasets in (("silver", silver), ("gold", gold)):
        for name, (rows, fields) in datasets.items():
            artifact = output_dir / layer / name / "part-000.csv"; write_csv(artifact, rows, fields)
            version_id=versions[name]; inputs=dependencies(layer,name,versions) or (["bronze:local"] if layer=="silver" and name=="jobs_unique" else [])
            checks=checks_by_dataset.get(name,[{"check_code":"row_count_nonnegative","severity":"blocking","status":"passed","observed":{"row_count":len(rows)},"threshold":{"minimum":0}}]) if layer=="silver" else gold_checks(name,rows)
            manifests.append(str(manifest(output_dir, research_id, layer, name, version_id, pipeline_run_id, rows, artifact, inputs, ruleset, checks)))
    return {"research_id": research_id, "pipeline_run_id": pipeline_run_id, "observations": len(observations), "unique_jobs": len(jobs), "tech_jobs": tech, "manifests": manifests, "ruleset_version": ruleset}
