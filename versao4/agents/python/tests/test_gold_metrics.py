import unittest
from pathlib import Path
from student_job_agent.metrics import ai_trends, area_seniority, geography, market_overview, salary_distribution, skill_demand
from student_job_agent.export_metrics_catalog import render
from student_job_agent.quality import gold_checks

class GoldMetricsTest(unittest.TestCase):
    def setUp(self):
        self.curated=[{"job_id":"a"},{"job_id":"b"},{"job_id":"c"}]
        self.classified=[
          {"job_id":"a","area":"Dados e Inteligência Artificial","seniority":"Nível Júnior","role_type":"Cargo técnico","description_text":"python ia","state":"SP","city":"São Paulo","work_modality":"remoto","salary_month_average":1000.0,"salary_unit":"BRL/month"},
          {"job_id":"b","area":"Desenvolvimento de Software","seniority":"Nível Pleno / Sênior","role_type":"Cargo técnico","description_text":"python sql","state":"RJ","city":"Rio de Janeiro","work_modality":"hibrido","salary_month_average":3000.0,"salary_unit":"BRL/month"},
          {"job_id":"c","area":None,"seniority":None,"role_type":None,"description_text":None,"state":None,"city":None,"work_modality":None,"salary_month_average":None,"salary_unit":None},]
    def test_overview_area_skill_and_geography_have_distinct_denominators(self):
        overview=market_overview([{}, {}, {}, {}],[{"job_id":"a"},{"job_id":"b"},{"job_id":"c"}],[{"triage_class":"tech"}]*3,self.curated,self.classified)
        self.assertEqual(next(row for row in overview if row["metric"]=="description_coverage")["coverage"],2/3)
        areas=area_seniority(self.curated,self.classified)
        self.assertEqual(sum(row["job_count"] for row in areas if row["grain"]=="area"),3)
        skills=skill_demand(self.curated,self.classified,[{"job_id":"a","skill_name":"Python","skill_type":"hard skill"},{"job_id":"a","skill_name":"Python","skill_type":"hard skill"},{"job_id":"b","skill_name":"Python","skill_type":"hard skill"}])
        self.assertEqual(skills[0]["job_count"],1); self.assertEqual(skills[0]["denominator"],2)
        geo=geography(self.curated,self.classified); self.assertTrue(any(row.get("state")=="SP" for row in geo))
    def test_salary_quartiles_ai_and_quality(self):
        salary=salary_distribution(self.curated,self.classified)
        self.assertEqual(sorted(row["median"] for row in salary if row["median"] is not None),[1000.0,3000.0])
        ai=ai_trends(self.curated,self.classified,[{"job_id":"a","term":"ia","ai_kind":"mention"},{"job_id":"a","term":"ia","ai_kind":"mention"}])
        self.assertEqual(ai[0]["job_count"],1); self.assertEqual(ai[0]["denominator"],2)
        self.assertTrue(all(check["status"]=="passed" for check in gold_checks("salary_distribution",salary)))
    def test_typescript_catalog_is_generated_from_python(self):
        target=Path(__file__).parents[3] / "packages" / "contracts" / "src" / "analytics-catalog.ts"
        self.assertEqual(target.read_text(encoding="utf-8"),render())

if __name__=="__main__": unittest.main()
