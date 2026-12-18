"""Read-only analytics over preserved historical scp_03 CSVs.

This module never classifies jobs or changes a historical artifact. Its unit is
one row in the selected snapshot; no cross-snapshot job identity is inferred.
"""
from __future__ import annotations

import csv
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
from typing import BinaryIO


AREA_IDS = {
    "Desenvolvimento de Software": "dev",
    "Infraestrutura e Suporte": "infra",
    "Dados e Inteligência Artificial": "dados",
    "Projetos e Gerenciamento": "projetos",
    "Testes e Controle de Qualidade": "testes",
    "Segurança da Informação": "seg",
    "Automação de Processos e Sistemas": "auto",
}
LEVELS = ("Júnior", "Pleno/Sênior", "Liderança", "Não informado", "Categoria desconhecida")
LEVEL_MAP = {
    "Nível Júnior": "Júnior",
    "Nível Pleno / Sênior": "Pleno/Sênior",
    "Nível Liderança": "Liderança",
}
REQUIRED = {"Cargo", "area", "tipo", "nivel", "estado", "salario", "IA"}
VERSION = "historical-scp03-counts-v1"
SALARY_BANDS = ("|- 2", "2 |- 5", "5 |- 10", "10 |- 30", "30 |-")


def known(value: str | None) -> str | None:
    value = (value or "").strip()
    return None if value.casefold() in {"", "n/f", "n/e", "nan", "none"} else value


def normalized_row(raw: dict[str, str], snapshot_id: str, ordinal: int) -> dict:
    """Preserve raw fields and an identity scoped to the source snapshot."""
    area = known(raw.get("area"))
    level = known(raw.get("nivel"))
    return {
        "source_id": f"{snapshot_id}:{ordinal}",
        "area": area,
        "area_id": AREA_IDS.get(area),
        "title": known(raw.get("Cargo")),
        "seniority": LEVEL_MAP.get(level, "Categoria desconhecida") if level else "Não informado",
        "seniority_original": level,
        "role_type": known(raw.get("tipo")),
        "state": known(raw.get("estado")),
        "skills": tuple(key for key, value in raw.items() if key.startswith("sk_") and value == "1"),
        "original": raw,
    }


def metric(context: dict, metric_id: str, value: int | float | None, unit: str,
           numerator: int | None, denominator: int | None, dimensions: dict | None = None,
           coverage: float | None = None, availability: str = "available",
           methodology_version: str = VERSION) -> dict:
    return {
        "research_id": context["id"],
        "dataset_version_id": context["dataset_version_id"],
        "metric_id": metric_id,
        "methodology_version": methodology_version,
        "value": value,
        "unit": unit,
        "numerator": numerator,
        "denominator": denominator,
        "population": context["population"],
        "coverage": coverage,
        "availability": availability,
        "comparability": "not_comparable",
        "dimensions": dimensions or {},
        "provenance": {"sha256": context["sha256"], "file": context["filename"], "snapshot": context["snapshot"]},
    }


def summarize(stream: BinaryIO, *, research_id: str, name: str, period: str,
              snapshot: str, drive_id: str, source: str, digest: str,
              skill_catalog: list[dict] | None = None) -> dict:
    import io

    reader = csv.DictReader(io.TextIOWrapper(stream, encoding="utf-8-sig", newline=""))
    columns = reader.fieldnames or []
    skill_columns = [column for column in columns if column.startswith("sk_")]
    if skill_catalog is not None and {item["column"] for item in skill_catalog} != set(skill_columns):
        raise ValueError(f"{research_id}: catalog and Gold skill columns differ")
    missing = REQUIRED - set(columns)
    if missing:
        raise ValueError(f"{research_id}: missing columns {sorted(missing)}")
    areas: Counter[str] = Counter()
    seniority: Counter[str] = Counter()
    area_levels: dict[str, Counter[str]] = defaultdict(Counter)
    titles: dict[str, Counter[str]] = defaultdict(Counter)
    coverage: Counter[str] = Counter()
    unknown_areas: Counter[str] = Counter()
    population = 0
    cohorts: dict[tuple, dict] = {}
    salary_cohorts: Counter[tuple] = Counter()
    salary_status: Counter[str] = Counter()
    for ordinal, raw in enumerate(reader, 1):
        row = normalized_row(raw, snapshot, ordinal)
        population += 1
        salary = known(raw.get("salario"))
        if salary in SALARY_BANDS:
            salary_status["valid"] += 1
            salary_cohorts[(row["area_id"], row["seniority"], row["title"],
                            raw.get("IA") if raw.get("IA") in {"0", "1"} else None, salary)] += 1
        elif salary is None:
            salary_status["missing"] += 1
        else:
            salary_status["invalid"] += 1
        if skill_catalog is not None:
            ia = raw.get("IA")
            if ia not in {"0", "1"}:
                ia = None
            key = (row["area_id"], row["seniority"], row["title"], ia)
            cohort = cohorts.setdefault(key, {"area_id": key[0], "seniority": key[1],
                                          "title": key[2], "ai": key[3], "count": 0,
                                          "skills": {}, "invalid": {}})
            cohort["count"] += 1
            for column in skill_columns:
                flag = raw.get(column)
                if flag == "1":
                    cohort["skills"][column] = cohort["skills"].get(column, 0) + 1
                elif flag != "0":
                    cohort["invalid"][column] = cohort["invalid"].get(column, 0) + 1
        area = row["area"] or "Não informado"
        level = row["seniority"]
        areas[area] += 1
        seniority[level] += 1
        area_levels[area][level] += 1
        if row["title"]:
            titles[area][row["title"]] += 1
        if area != "Não informado" and row["area_id"] is None:
            unknown_areas[area] += 1
        for field, value in (("area", row["area"]), ("title", row["title"]),
                             ("seniority", row["seniority_original"]), ("role_type", row["role_type"]),
                             ("state", row["state"])):
            if value is not None:
                coverage[field] += 1
    if not population:
        raise ValueError(f"{research_id}: empty Gold")
    if unknown_areas:
        raise ValueError(f"{research_id}: unrecognized areas {dict(unknown_areas)}")
    context = {
        "id": research_id, "name": name, "period": period, "snapshot": snapshot,
        "layer": "gold_historical", "filename": "scp_03.csv", "source": source,
        "drive_id": drive_id, "sha256": digest,
        "dataset_version_id": f"{research_id}-scp03-{digest[:12]}",
        "schema": columns, "methodology_version": VERSION,
        "publication_status": "unpublished", "population": population,
        "limitations": ["Sem ID persistente de vaga no Gold", "Comparabilidade entre pesquisas não avaliada",
                        "Salário, competências e grafo não integrados nesta fase"],
    }
    records = [metric(context, "MKT-01", population, "count", population, None)]
    for area, count in sorted(areas.items(), key=lambda item: (-item[1], item[0])):
        area_id = AREA_IDS.get(area)
        dims = {"area": area, "area_id": area_id}
        records.append(metric(context, "AREA-01", count, "count", count, population, dims))
        records.append(metric(context, "AREA-02", round(count / population * 100, 6), "percent", count, population, dims))
        for level in LEVELS:
            if level == "Categoria desconhecida" and not seniority[level]:
                continue
            n = area_levels[area][level]
            records.append(metric(context, "AREA-03", n, "count", n, count, {**dims, "seniority": level}))
        for title, n in titles[area].most_common(30):
            records.append(metric(context, "TITLE-01", n, "count", n, count, {**dims, "title": title}))
    for level in LEVELS:
        if level == "Categoria desconhecida" and not seniority[level]:
            continue
        n = seniority[level]
        records.append(metric(context, "LEVEL-01", n, "count", n, population, {"seniority": level}))
    for field in ("area", "title", "seniority", "role_type", "state"):
        n = coverage[field]
        records.append(metric(context, "COV-01", round(n / population * 100, 6), "percent", n,
                              population, {"field": field}, n / population))
    result = {"context": context, "metrics": records}
    if skill_catalog is not None:
        context["limitations"] = [item for item in context["limitations"] if not item.startswith("Salário, competências")]
        context["limitations"].append("Flags sk_* medem menção, não exigência; classificação dos critérios de julho não confirmada byte a byte")
        valid_ai = sum(item["count"] for item in cohorts.values() if item["ai"] is not None)
        positive_ai = sum(item["count"] for item in cohorts.values() if item["ai"] == "1")
        records.append(metric(context, "AI-01", round(positive_ai / valid_ai * 100, 6) if valid_ai else None,
                              "percent", positive_ai, valid_ai, coverage=valid_ai / population,
                              availability="available" if valid_ai else "unavailable",
                              methodology_version="historical-scp03-mentions-v1"))
        for skill in skill_catalog:
            column = skill["column"]
            valid = sum(item["count"] - item["invalid"].get(column, 0) for item in cohorts.values())
            positive = sum(item["skills"].get(column, 0) for item in cohorts.values())
            dimensions = {"skill_id": skill["id"], "column": column, "kind": skill["kind"],
                          "category": skill["category"]}
            records.append(metric(context, "SKILL-01", positive, "count", positive, valid,
                                  dimensions, valid / population, "available" if valid else "unavailable",
                                  methodology_version="historical-scp03-mentions-v1"))
            records.append(metric(context, "SKILL-02", round(positive / valid * 100, 6) if valid else None,
                                  "percent", positive, valid, dimensions, valid / population,
                                  "available" if valid else "unavailable",
                                  methodology_version="historical-scp03-mentions-v1"))
        result["skill_catalog"] = skill_catalog
        records.append(metric(context, "SAL-COV-01", round(salary_status["valid"] / population * 100, 6),
                              "percent", salary_status["valid"], population,
                              coverage=salary_status["valid"] / population,
                              methodology_version="historical-scp03-salary-band-v1"))
        result["salary"] = {"bands": list(SALARY_BANDS), "valid": salary_status["valid"],
                            "missing": salary_status["missing"], "invalid": salary_status["invalid"],
                            "unit": "R$ mil/mês, faixa classificada", "source": "scp_03.csv:salario",
                            "cohorts": [[*key, count] for key, count in salary_cohorts.items()]}
        position = {column: index for index, column in enumerate(skill_columns)}
        result["cohorts"] = [[item["area_id"], item["seniority"], item["title"], item["ai"], item["count"],
                              [[position[column], count] for column, count in item["skills"].items()],
                              [[position[column], count] for column, count in item["invalid"].items()]]
                             for item in cohorts.values()]
    return result


def file_sha256(path: Path) -> str:
    h = sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()
