import unittest
from student_job_agent.enrichment import consolidate, execute, plan, task_key
from student_job_agent.lineage import dependencies
from student_job_agent.quality import silver_checks

class EnrichmentLineageQualityTest(unittest.TestCase):
    def test_retry_resume_and_success_is_idempotent(self):
        calls=[]
        def fetch(url):
            calls.append(url)
            if len(calls)==1: raise TimeoutError()
            return "descrição válida"
        tasks=plan([{"research_id":"r","job_id":"j","source_url":"https://job"},{"research_id":"r","job_id":"cached","source_url":"x","description_raw":"já existe"}])
        result=execute(tasks,fetch); self.assertEqual(result[0].status,"succeeded"); self.assertEqual(result[0].attempt,2); self.assertEqual(result[1].status,"skipped")
        winner=consolidate(result+[result[0]])
        self.assertEqual(winner["j"].status,"succeeded"); self.assertTrue(task_key("r","j").startswith("enrich:"))
    def test_dag_and_quality_failures(self):
        versions={name:name+"-id" for name in ("jobs_unique","tech_triage","job_enrichment","jobs_classified","job_skills","jobs_curated")}
        self.assertEqual(set(dependencies("silver","jobs_classified",versions)),{"jobs_unique-id","tech_triage-id","job_enrichment-id"})
        checks=silver_checks([{},{ }],[{"job_id":"a"},{"job_id":"a"}],[{"job_id":"a","triage_class":"tech"}],[],"rules")
        self.assertEqual(next(c for c in checks if c["check_code"]=="dedup.job_id_unique")["status"],"failed")
