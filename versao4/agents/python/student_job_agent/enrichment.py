"""Executor determinístico de enriquecimento, compatível com tarefas/leases V4.

O navegador real fica em um adapter externo; este módulo só coordena inputs,
retentativas, retomada e consolidação idempotente para permitir testes seguros.
"""
from __future__ import annotations
from dataclasses import dataclass
from hashlib import sha256
from typing import Callable, Iterable

VALID_STATES={"pending","leased","running","succeeded","retryable","failed","skipped"}
@dataclass(frozen=True)
class EnrichmentTask: job_id:str; research_id:str; source_url:str|None; status:str="pending"; attempt:int=0
@dataclass(frozen=True)
class EnrichmentResult: job_id:str; research_id:str; status:str; description_text:str|None; attempt:int; error_code:str|None=None
def task_key(research_id:str,job_id:str)->str:return "enrich:"+sha256(f"{research_id}:{job_id}".encode()).hexdigest()
def plan(jobs:Iterable[dict])->list[EnrichmentTask]:
    result=[]
    for job in jobs:
        description=job.get("description_text") or job.get("description_raw")
        if description: result.append(EnrichmentTask(str(job["job_id"]),str(job["research_id"]),job.get("source_url"),"skipped"))
        else: result.append(EnrichmentTask(str(job["job_id"]),str(job["research_id"]),job.get("source_url")))
    return result
def execute(tasks:Iterable[EnrichmentTask], fetch:Callable[[str],str], max_attempts:int=3)->list[EnrichmentResult]:
    results=[]
    for task in tasks:
        if task.status=="skipped": results.append(EnrichmentResult(task.job_id,task.research_id,"skipped",None,task.attempt)); continue
        if not task.source_url: results.append(EnrichmentResult(task.job_id,task.research_id,"failed",None,task.attempt,"missing_url")); continue
        error=None
        for attempt in range(task.attempt+1,max_attempts+1):
            try:
                text=fetch(task.source_url).strip()
                if text: results.append(EnrichmentResult(task.job_id,task.research_id,"succeeded",text,attempt)); break
                error="empty_description"
            except Exception as exc: error=f"fetch_error:{type(exc).__name__}"
        else: results.append(EnrichmentResult(task.job_id,task.research_id,"retryable",None,max_attempts,error))
    return results
def consolidate(results:Iterable[EnrichmentResult])->dict[str,EnrichmentResult]:
    """Não deixa tentativa expirada/duplicada substituir sucesso já aceito."""
    final={}
    for result in results:
        old=final.get(result.job_id)
        if old and old.status=="succeeded": continue
        if not old or result.attempt>=old.attempt: final[result.job_id]=result
    return final

def batches(jobs:Iterable[dict], size:int=25)->list[list[dict]]:
    """Planejamento determinístico usado pelo adaptador do control plane.

    Descrições válidas não entram na fila; assim o replanejamento é estável e
    não reenriquece vagas já atendidas.
    """
    if not 1 <= size <= 100: raise ValueError("batch size must be between 1 and 100")
    pending=sorted((job for job in jobs if not (job.get("description_text") or job.get("description_raw"))),key=lambda job:str(job["job_id"]))
    return [pending[index:index+size] for index in range(0,len(pending),size)]

def merge_descriptions(jobs:Iterable[dict], results:Iterable[EnrichmentResult])->list[dict]:
    """Consolidação Silver determinística, preservando descrição pré-existente."""
    accepted=consolidate(results); merged=[]
    for job in jobs:
        row=dict(job); existing=row.get("description_text") or row.get("description_raw")
        result=accepted.get(str(row["job_id"]))
        if not existing and result and result.status=="succeeded" and result.description_text:
            row["description_text"]=result.description_text
        row["enrichment_status"] = "preserved" if existing else (result.status if result else "pending")
        merged.append(row)
    return merged
