"""Definições semânticas e verificações matemáticas dos produtos Gold."""
from __future__ import annotations
from typing import Iterable

METRIC_VERSION = "gold-v1"
METRICS = {
    "MKT-01": {"dataset": "market_overview", "unit": "count", "columns": ("metric", "metric_value"), "availability": "available"},
    "MKT-02": {"dataset": "market_overview", "unit": "percent", "columns": ("description_coverage",), "availability": "transformation_required"},
    "MKT-03": {"dataset": "market_overview", "unit": "percent", "columns": ("salary_coverage",), "availability": "transformation_required"},
    "AREA-01": {"dataset": "area_seniority", "unit": "count", "columns": ("area", "job_count"), "availability": "available"},
    "AREA-02": {"dataset": "area_seniority", "unit": "percent", "columns": ("area", "share"), "availability": "available"},
    "AREA-03": {"dataset": "area_seniority", "unit": "count", "columns": ("area", "seniority", "job_count"), "availability": "available"},
    "SKL-01": {"dataset": "skill_demand", "unit": "count", "columns": ("skill_name", "job_count"), "availability": "available"},
    "SKL-02": {"dataset": "skill_demand", "unit": "percent", "columns": ("skill_name", "share"), "availability": "available"},
    "GEO-01": {"dataset": "geography", "unit": "count", "columns": ("state", "job_count"), "availability": "available"},
    "GEO-02": {"dataset": "geography", "unit": "count", "columns": ("work_modality", "job_count"), "availability": "available"},
    "AI-01": {"dataset": "ai_trends", "unit": "count", "columns": (), "availability": "transformation_required"},
    "AI-02": {"dataset": "ai_trends", "unit": "percent", "columns": (), "availability": "transformation_required"},
    "SAL-01": {"dataset": "salary_distribution", "unit": "currency_brl", "columns": (), "availability": "methodology_required"},
    "SAL-02": {"dataset": "salary_distribution", "unit": "currency_brl", "columns": (), "availability": "methodology_required"},
    "HIST-01": {"dataset": "historical_metrics", "unit": "count", "columns": (), "availability": "historical_required"},
    "HIST-02": {"dataset": "historical_metrics", "unit": "percent", "columns": (), "availability": "historical_required"},
    "HIST-03": {"dataset": "historical_metrics", "unit": "percent", "columns": (), "availability": "historical_required"},
}

def percentile(values: Iterable[float], fraction: float) -> float | None:
    ordered = sorted(values)
    if not ordered: return None
    position = (len(ordered) - 1) * fraction; lower = int(position); upper = min(lower + 1, len(ordered) - 1)
    return ordered[lower] + (ordered[upper] - ordered[lower]) * (position - lower)

def validate_share(numerator: int, denominator: int, share: float) -> bool:
    return denominator >= 0 and 0 <= share <= 1 and (denominator == 0 and share == 0 or denominator > 0 and abs(share - numerator / denominator) < 1e-9)
