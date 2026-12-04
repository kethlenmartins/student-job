import json
import tempfile
import unittest
from pathlib import Path
from student_job_agent.criteria import snapshot
from student_job_agent.silver import ai_terms, location, match_columns, salary, skills, triage

class CriteriaAndSilverTest(unittest.TestCase):
    def setUp(self):
        self.criteria={"sheets":{"palavras_chave":[{"Cargo":"desenvolvedor","Prioridade":"1","Desenvolvimento de Software":"1"}],"blacklist":[{"Termo":"vendas"}],"tipo_cargo":[{"Cargo":"desenvolvedor","Prioridade":"1","Cargo técnico":"1"}],"nivel_cargo":[{"Cargo":"junior","Prioridade":"1","Nível Júnior":"1"}],"cidades":[{"Local":"São Paulo","Local Cidade":"São Paulo","Local Estado":"São Paulo","Local Tipo":"nacional"}],"salario":[{"Salario":"R$ 5.000","faixa":"5k"}],"skills":[{"Skill":"Python","Tipo":"hard skill","Classe":"Linguagem","Domínio":"Dados","Sinônimos":"py"},{"Skill":"R","Tipo":"hard skill","Classe":"Linguagem","Domínio":"Dados","Sinônimos":""}],"IA":[{"Palavra":"machine learning"}]}}
    def test_v3_classification_rules(self):
        self.assertEqual(triage("Desenvolvedor",self.criteria)["triage_class"],"tech")
        self.assertEqual(triage("Desenvolvedor vendas",self.criteria)["triage_class"],"ambigua")
        self.assertEqual(match_columns(self.criteria["sheets"]["tipo_cargo"],"Desenvolvedor"),"Cargo técnico")
        self.assertEqual(match_columns(self.criteria["sheets"]["nivel_cargo"],"Dev Junior"),"Nível Júnior")
    def test_location_salary_skills_and_ai(self):
        self.assertEqual(location("São Paulo","",self.criteria),("São Paulo","São Paulo","nacional"))
        self.assertEqual(location("x","vaga remota",self.criteria)[2],"remoto")
        self.assertEqual(salary("R$ 5.000",self.criteria)["salary_band"],"5k")
        self.assertEqual([x["skill_name"] for x in skills("Python, py e R",self.criteria)],["Python","R"])
        self.assertEqual(ai_terms("Machine learning",self.criteria),["machine learning"])
    def test_real_workbook_snapshot_is_hashed(self):
        workbook=Path(__file__).parents[4]/"webscrapping/versao3/criterios-2026.xlsx"
        with tempfile.TemporaryDirectory() as root:
            path=snapshot(workbook,Path(root))
            manifest=json.loads((Path(root)/"criteria_manifest.json").read_text())
            self.assertTrue(path.exists()); self.assertEqual(manifest["sheet_counts"]["skills"],134)
