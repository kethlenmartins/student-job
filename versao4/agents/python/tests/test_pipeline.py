import csv
import json
import tempfile
import unittest
from pathlib import Path

from student_job_agent.pipeline import execute_pipeline
from student_job_agent.metrics import percentile, validate_share
from student_job_agent.criteria import snapshot


class PipelineTest(unittest.TestCase):
    def test_metric_math_is_deterministic(self) -> None:
        self.assertEqual(percentile([10, 20, 30, 40], .5), 25)
        self.assertEqual(percentile([], .5), None)
        self.assertTrue(validate_share(2, 4, .5))
        self.assertFalse(validate_share(2, 4, .4))

    def test_pipeline_accepts_versioned_v3_snapshot(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp); bronze = root / "bronze"; bronze.mkdir()
            fields = ["Palavra-chave", "UF buscada", "Local buscado", "Funcao", "Localização", "Empresa", "Data de Publicacao", "Skills Necessarias", "Média Salarial", "URL"]
            with (bronze / "cards.csv").open("w", encoding="utf-8", newline="") as handle:
                writer = csv.DictWriter(handle, fieldnames=fields); writer.writeheader(); writer.writerow({"Funcao": "Desenvolvedor Junior", "Localização": "São Paulo", "Skills Necessarias": "Python e machine learning", "Média Salarial": "NF", "URL": "https://example.test/job?jobListingId=99"})
            workbook = Path(__file__).parents[4] / "webscrapping/versao3/criterios-2026.xlsx"; criteria = snapshot(workbook, root / "criteria")
            result = execute_pipeline(bronze, root / "out", "11111111-1111-1111-1111-111111111111", "snapshot-run", criteria_snapshot=criteria)
            self.assertTrue(result["manifests"])
    def test_deduplicates_and_writes_gold_manifests(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp); bronze = root / "bronze"; bronze.mkdir()
            fields = ["Palavra-chave", "UF buscada", "Local buscado", "Funcao", "Localização", "Empresa", "Data de Publicacao", "Skills Necessarias", "Média Salarial", "URL"]
            with (bronze / "cards.csv").open("w", encoding="utf-8", newline="") as handle:
                writer = csv.DictWriter(handle, fieldnames=fields); writer.writeheader()
                writer.writerow({"Palavra-chave": "python", "UF buscada": "SP", "Local buscado": "São Paulo", "Funcao": "Desenvolvedor Python", "Localização": "São Paulo", "Empresa": "Acme", "Data de Publicacao": "hoje", "Skills Necessarias": "Python e SQL", "Média Salarial": "NF", "URL": "https://example.test/job?jobListingId=42"})
                writer.writerow({"Palavra-chave": "dev", "UF buscada": "SP", "Local buscado": "São Paulo", "Funcao": "Desenvolvedor Python", "Localização": "São Paulo", "Empresa": "Acme", "Data de Publicacao": "hoje", "Skills Necessarias": "NF", "Média Salarial": "NF", "URL": "https://example.test/job?jobListingId=42"})
            result = execute_pipeline(bronze, root / "out", "11111111-1111-1111-1111-111111111111", "test-run")
            self.assertEqual(result["observations"], 2)
            self.assertEqual(result["unique_jobs"], 1)
            self.assertEqual(result["tech_jobs"], 1)
            manifests = [Path(path) for path in result["manifests"]]
            self.assertTrue(any("gold" in path.as_posix() for path in manifests))
            self.assertTrue(all(json.loads(path.read_text())["objects"] for path in manifests))
            products={json.loads(path.read_text())["dataset_name"] for path in manifests if "/gold/" in path.as_posix()}
            self.assertEqual(products,{"market_overview","area_seniority","skill_demand","salary_distribution","geography","ai_trends","historical_metrics"})
            self.assertTrue(all(json.loads(path.read_text())["quality_checks"] for path in manifests if "/gold/" in path.as_posix()))


if __name__ == "__main__":
    unittest.main()
