import io
import json
import unittest
from pathlib import Path

from student_job_agent.historical import known, normalized_row, summarize


ROOT = Path(__file__).resolve().parents[3]
PRODUCT = ROOT / "design/prototype/prototipo/historical-products.json"


class HistoricalAnalyticsTest(unittest.TestCase):
    def test_skill_flags_invalid_and_missing_column(self):
        base = "Cargo,area,tipo,nivel,estado,salario,IA,sk_python,sk_comunicacao\n"
        rows = ("Dev,Desenvolvimento de Software,Cargo técnico,Nível Júnior,SP,2 |- 5,1,1,0\n"
                "Dev,Desenvolvimento de Software,Cargo técnico,Nível Júnior,SP,invalid,0,0,1\n"
                "Dev,Desenvolvimento de Software,Cargo técnico,Nível Júnior,SP,n/f,x,invalid,\n")
        catalog = [{"id": "r:" + col, "column": col, "kind": kind, "category": None}
                   for col, kind in (("sk_python", "hard skill"), ("sk_comunicacao", "soft skill"))]
        args = dict(research_id="r", name="r", period="r", snapshot="s", drive_id="d", source="s", digest="a" * 64)
        study = summarize(io.BytesIO((base + rows).encode()), skill_catalog=catalog, **args)
        python = next(row for row in study["metrics"] if row["metric_id"] == "SKILL-02"
                      and row["dimensions"]["column"] == "sk_python")
        ai = next(row for row in study["metrics"] if row["metric_id"] == "AI-01")
        self.assertEqual((python["numerator"], python["denominator"], python["value"]), (1, 2, 50))
        self.assertEqual((ai["numerator"], ai["denominator"], ai["value"]), (1, 2, 50))
        self.assertEqual(python["coverage"], 2 / 3)
        self.assertEqual((study["salary"]["valid"], study["salary"]["invalid"],
                          study["salary"]["missing"]), (1, 1, 1))
        self.assertRaises(ValueError, summarize, io.BytesIO((base + rows).encode()),
                          skill_catalog=catalog[:1], **args)

    def test_missing_values_and_snapshot_scoped_identity(self):
        row = normalized_row({"Cargo": "Engenheira", "area": "Desenvolvimento de Software",
                              "nivel": "n/f", "tipo": "n/e", "estado": "", "sk_python": "1"}, "jul", 1)
        self.assertEqual(row["source_id"], "jul:1")
        self.assertEqual(row["seniority"], "Não informado")
        self.assertIsNone(row["role_type"])
        self.assertIsNone(row["state"])
        self.assertEqual(row["skills"], ("sk_python",))
        self.assertIsNone(known("n/e"))
        unknown = normalized_row({"nivel": "Nível emergente"}, "jul", 2)
        self.assertEqual(unknown["seniority"], "Categoria desconhecida")
        self.assertEqual(unknown["seniority_original"], "Nível emergente")

    def test_independent_hand_count_on_real_july_sample(self):
        # First four July 2026 scp_03 rows, reduced to the fields this phase uses.
        sample = ("Cargo,area,tipo,nivel,estado,salario,IA\n"
                  "application support analyst  -  remote work,Desenvolvimento de Software,Cargo técnico,n/f,SP,n/f,0\n"
                  "tech lead  -  -  ai - first product engineering,Projetos e Gerenciamento,Cargo gestão,Nível Liderança,SP,n/f,1\n"
                  "tech lead  -  -  ai - first product engineering,Projetos e Gerenciamento,Cargo gestão,Nível Liderança,SP,n/f,1\n"
                  "backend javascript engineer  -  remote work,Desenvolvimento de Software,Cargo técnico,n/f,SP,n/f,0\n")
        study = summarize(io.BytesIO(sample.encode()), research_id="2026-07", name="Julho",
                          period="Julho de 2026", snapshot="v3-2026-07", drive_id="source",
                          source="sample", digest="a" * 64)
        records = study["metrics"]
        self.assertEqual(study["context"]["population"], 4)
        area = next(r for r in records if r["metric_id"] == "AREA-02" and r["dimensions"]["area_id"] == "projetos")
        self.assertEqual((area["numerator"], area["denominator"], area["value"]), (2, 4, 50))
        level = next(r for r in records if r["metric_id"] == "LEVEL-01" and r["dimensions"]["seniority"] == "Não informado")
        self.assertEqual(level["value"], 2)
        title = next(r for r in records if r["metric_id"] == "TITLE-01" and r["dimensions"]["area_id"] == "projetos")
        self.assertEqual(title["value"], 2)

    def test_committed_products_reconcile_and_are_independent(self):
        studies = json.loads(PRODUCT.read_text())["studies"]
        self.assertEqual({key: value["context"]["population"] for key, value in studies.items()},
                         {"2025": 19293, "2026-07": 15514, "2026-11": 11502})
        self.assertEqual({key: value["context"]["sha256"] for key, value in studies.items()}, {
            "2025": "6f18a802387723f69c8431f57d2283de1c6f4ef536cebc8e637597a795fddda5",
            "2026-07": "c8025fbfe8eccfc12e5a155bbe640cd5b7ccd948b8230ece5c7cf2d91429476a",
            "2026-11": "045d1e603c33e5c5967cb5cd216a8a6b30b8e666c44fa2abc50b7dc9c305201e",
        })
        self.assertEqual(len({value["context"]["sha256"] for value in studies.values()}), 3)
        for research_id, study in studies.items():
            context, rows = study["context"], study["metrics"]
            self.assertEqual(context["publication_status"], "unpublished")
            self.assertTrue(all(row["research_id"] == research_id and row["dataset_version_id"] == context["dataset_version_id"] for row in rows))
            self.assertEqual(sum(row["numerator"] for row in rows if row["metric_id"] == "AREA-01"), context["population"])
            self.assertEqual(sum(row["numerator"] for row in rows if row["metric_id"] == "LEVEL-01"), context["population"])
            for row in rows:
                if row["metric_id"] == "AREA-02":
                    self.assertAlmostEqual(row["value"], row["numerator"] / row["denominator"] * 100, places=5)


if __name__ == "__main__":
    unittest.main()
