import unittest
from student_job_agent.enrichment import batches, consolidate, execute, merge_descriptions, plan, task_key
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
    def test_two_agents_retry_and_deterministic_silver_consolidation(self):
        jobs=[{"research_id":"r1","job_id":"a","source_url":"mock://a"},{"research_id":"r1","job_id":"b","source_url":"mock://b"},{"research_id":"r1","job_id":"cached","source_url":"mock://cached","description_text":"existente"}]
        self.assertEqual([[row["job_id"] for row in batch] for batch in batches(jobs,1)],[["a"],["b"]])
        attempts={"mock://a":0,"mock://b":0}
        def agent_fetch(url):
            attempts[url]+=1
            if url=="mock://a" and attempts[url]==1: raise TimeoutError("temporary")
            return "desc "+url[-1]
        first=execute(plan(batches(jobs,1)[0]),agent_fetch,max_attempts=1)
        self.assertEqual(first[0].status,"retryable")
        # A reatribuição simula o segundo agente após lease expirado.
        second=execute(plan(batches(jobs,1)[0]),agent_fetch,max_attempts=1)+execute(plan(batches(jobs,1)[1]),agent_fetch,max_attempts=1)
        merged=merge_descriptions(jobs,first+second)
        self.assertEqual({row["job_id"]:row["enrichment_status"] for row in merged},{"a":"succeeded","b":"succeeded","cached":"preserved"})
        self.assertEqual(next(row for row in merged if row["job_id"]=="cached")["description_text"],"existente")
