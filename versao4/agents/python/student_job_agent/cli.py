"""Agente M3: heartbeat, claim e execução isolada de coleta Bronze."""
from __future__ import annotations
import argparse, hashlib, json, os, platform, subprocess, sys, time, signal, threading
from concurrent.futures import ThreadPoolExecutor, Future
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError
try:
    from .pipeline import execute_pipeline
    from .criteria import snapshot
    from .enrichment import EnrichmentResult, EnrichmentTask, execute
except ImportError:  # permite `python student_job_agent/cli.py` nos guias locais
    from pipeline import execute_pipeline
    from criteria import snapshot
    from enrichment import EnrichmentResult, EnrichmentTask, execute

DEFAULT_COLLECTOR_PATH = Path(__file__).resolve().parents[4] / "webscrapping" / "versao3" / "coleta_glassdoor.py"

def post(url: str, token: str, payload: dict | None = None) -> dict | None:
    request = Request(url, data=json.dumps(payload or {}).encode(), method="POST", headers={"X-Agent-Token": token, "Content-Type": "application/json"})
    with urlopen(request, timeout=20) as response: return json.loads(response.read())["data"]

def renew_lease(url: str, token: str, claim: dict) -> bool | None:
    try:
        post(f"{url.rstrip('/')}/api/v1/agents/claims/{claim['attempt_id']}/heartbeat", token, {"lease_token": claim["lease_token"]})
        return True
    except HTTPError as error:
        return False if error.code in (401, 409) else None
    except Exception:
        return None

def effective_slots(requested: int, capabilities: list[str]) -> int:
    """One persistent Glassdoor profile is serial; non-browser work may use N slots."""
    requested=max(1,requested)
    return min(requested,1) if "collect" in capabilities else requested

def upload_bronze(url: str, token: str, claim: dict, artifact: Path, record: dict) -> dict:
    request = Request(f"{url.rstrip('/')}/api/v1/artifacts/bronze", data=artifact.read_bytes(), method="PUT", headers={"X-Agent-Token": token, "Content-Type": "text/csv; charset=utf-8", "X-Task-Id": record["task_id"], "X-Attempt-Id": record["attempt_id"], "X-Lease-Token": claim["lease_token"], "X-Sha256": record["sha256"], "X-Row-Count": str(record["row_count"])})
    with urlopen(request, timeout=180) as response: return json.loads(response.read())["data"]

def upload_dataset_object(url: str, token: str, research_id: str, output_dir: Path, object_record: dict) -> dict:
    artifact = output_dir / object_record["key"]
    request = Request(f"{url.rstrip('/')}/api/v1/agents/dataset-objects", data=artifact.read_bytes(), method="PUT", headers={"X-Agent-Token": token, "Content-Type": "text/csv; charset=utf-8", "X-Research-Id": research_id, "X-Object-Path": object_record["key"], "X-Sha256": object_record["sha256"]})
    with urlopen(request, timeout=180) as response: return json.loads(response.read())["data"]

def register_datasets(url: str, token: str, output_dir: Path, manifests: list[str]) -> list[dict]:
    """Envia objetos, reescreve suas chaves R2 e registra snapshots em ordem."""
    registered: dict[str, str] = {}; results: list[dict] = []
    for manifest_path in manifests:
        document = json.loads(Path(manifest_path).read_text(encoding="utf-8")); research_id = document["research_id"]
        uploaded = []
        for item in document["objects"]:
            response = upload_dataset_object(url, token, research_id, output_dir, item)
            uploaded.append({**item, "key": response["object_key"], "bytes": response["byte_size"]})
        document["objects"] = uploaded
        # Gold consumes the curated Silver snapshot registered in this same run.
        inputs = [registered["jobs_curated"]] if document["layer"] == "gold" and "jobs_curated" in registered else []
        payload = {"layer": document["layer"], "dataset_name": document["dataset_name"], "manifest": document, "input_version_ids": inputs, "quality_checks": document.get("quality_checks", [])}
        registered_dataset = post(f"{url.rstrip('/')}/api/v1/agents/datasets", token, payload)
        registered[document["dataset_name"]] = registered_dataset["id"]; results.append(registered_dataset)
    return results

def run_collect_task(claim: dict, args: argparse.Namespace, lease_lost: threading.Event | None = None) -> None:
    """Executa uma combinação keyword × UF e cria manifesto recuperável local."""
    task = claim["task"]
    if task["type"] != "collect.glassdoor": raise RuntimeError(f"tipo não suportado: {task['type']}")
    payload = task["payload"]; collector = Path(args.collector_path).expanduser().resolve()
    if not collector.is_file(): raise FileNotFoundError(f"coletor não encontrado: {collector}")
    settings = payload["collection_settings"]
    command = [sys.executable, str(collector), "--keyword", payload["keyword"], "--ufs", payload["uf"], "--run-id", task["id"], "--perfil", args.profile, "--sem-enriquecer", "--assume-logged-in", "--max-vagas-por-busca", str(settings["max_jobs_per_search"]), "--max-pausa", str(settings["max_pause_seconds"]), "--timeout-operacao", str(max(30, settings["operation_timeout_seconds"]))]
    child = subprocess.Popen(command, cwd=collector.parent)
    while child.poll() is None:
        if lease_lost and lease_lost.wait(1):
            child.terminate()
            try: child.wait(timeout=10)
            except subprocess.TimeoutExpired: child.kill(); child.wait()
            raise RuntimeError("lease_lost_execution_stopped")
        time.sleep(0.2)
    if child.returncode: raise subprocess.CalledProcessError(child.returncode, command)
    bronze = collector.parent / "data" / "runs" / task["id"] / "bronze"; files = list(bronze.glob("*.csv"))
    if len(files) != 1: raise RuntimeError(f"esperava um CSV Bronze em {bronze}; encontrados {len(files)}")
    artifact = files[0]
    record = {"schema_version": "1.0", "kind": "bronze.collection_artifact", "task_id": task["id"], "attempt_id": claim["attempt_id"], "research_id": task["research_id"], "pipeline_run_id": task["pipeline_run_id"], "keyword": payload["keyword"], "uf": payload["uf"], "path": str(artifact), "sha256": hashlib.sha256(artifact.read_bytes()).hexdigest(), "byte_size": artifact.stat().st_size, "row_count": max(0, len(artifact.read_text(encoding="utf-8").splitlines()) - 1), "created_at": datetime.now(timezone.utc).isoformat()}
    manifest = artifact.with_suffix(".manifest.json"); manifest.write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding="utf-8")
    accepted = upload_bronze(args.api_url, args.token, claim, artifact, record)
    print(json.dumps({"status": "accepted", "artifact": accepted, "manifest": str(manifest)}, ensure_ascii=False))

def run_enrich_task(claim: dict, args: argparse.Namespace) -> None:
    """Executa um lote enrich.glassdoor; o adaptador de navegador é injetável nos testes.

    A CLI não dispara scraping durante testes: ``--enrichment-mock-file`` fornece
    um mapa URL → descrição. Em produção, a ausência de um adapter explícito falha
    de forma recuperável em vez de simular resultado.
    """
    task=claim["task"]
    if task["type"] != "enrich.glassdoor": raise RuntimeError(f"tipo não suportado: {task['type']}")
    payload=task["payload"]
    mocked={}
    if args.enrichment_mock_file:
        mocked=json.loads(args.enrichment_mock_file.read_text(encoding="utf-8"))
        if not isinstance(mocked,dict): raise ValueError("--enrichment-mock-file deve conter um objeto URL → descrição")
    def fetch(url:str)->str:
        if url in mocked: return str(mocked[url])
        raise RuntimeError("enrichment_adapter_not_configured")
    jobs=payload["jobs"]
    tasks=[EnrichmentTask(str(job["job_id"]),task["research_id"],job.get("source_url")) for job in jobs if not job.get("description_text")]
    cached=[{"job_id":str(job["job_id"]),"status":"skipped"} for job in jobs if job.get("description_text")]
    results=execute(tasks,fetch,max_attempts=1)
    body={"task_id":task["id"],"attempt_id":claim["attempt_id"],"lease_token":claim["lease_token"],"silver_version_id":payload["silver_version_id"],"criteria_version":payload["criteria_version"],"results":cached+[{"job_id":row.job_id,"status":row.status,"description_text":row.description_text,"error_code":row.error_code} for row in results]}
    accepted=post(f"{args.api_url.rstrip('/')}/api/v1/agents/enrichment-results",args.token,body)
    print(json.dumps({"status":"accepted","result":accepted,"jobs":len(body["results"])},ensure_ascii=False))

def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--api-url", default=os.getenv("STUDENT_JOB_API_URL"))
    parser.add_argument("--token", default=os.getenv("STUDENT_JOB_AGENT_TOKEN"))
    parser.add_argument("--machine-name", default=platform.node())
    parser.add_argument("--agent-version", default="0.1.0")
    parser.add_argument("--slots", type=int, default=4)
    parser.add_argument("--collector-path", default=os.getenv("STUDENT_JOB_COLLECTOR_PATH", str(DEFAULT_COLLECTOR_PATH)))
    parser.add_argument("--profile", default=os.getenv("STUDENT_JOB_CHROME_PROFILE", "chrome-profile-agent"))
    parser.add_argument("--input-dir", type=Path, help="Diretório com CSVs Bronze para o comando transform")
    parser.add_argument("--output-dir", type=Path, help="Destino dos datasets Silver/Gold")
    parser.add_argument("--research-id", help="UUID da pesquisa para o comando transform")
    parser.add_argument("--pipeline-run-id", default=None, help="Identificador reprodutível da execução local")
    parser.add_argument("--rules", type=Path, help="JSON versionado com tech_terms, blacklist_terms e skills")
    parser.add_argument("--criteria-workbook", type=Path, help="Planilha V3 para converter em snapshot JSON")
    parser.add_argument("--criteria-version", default="v3-2026", help="Versão declarada do snapshot de critérios")
    parser.add_argument("--criteria-snapshot", type=Path, help="Snapshot JSON V3 para o comando transform")
    parser.add_argument("--enrichment-results", type=Path, help="JSON de resultados aceitos para consolidação Silver")
    parser.add_argument("--capabilities", default=os.getenv("STUDENT_JOB_AGENT_CAPABILITIES", "collect,enrich"), help="Capabilities separadas por vírgula")
    parser.add_argument("--enrichment-mock-file", type=Path, help="Mapa JSON URL → descrição para execução segura/testes")
    parser.add_argument("--poll-seconds", type=int, default=15, help="Intervalo entre consultas da fila no modo run contínuo")
    parser.add_argument("--heartbeat-seconds", type=int, default=30)
    parser.add_argument("--lease-renew-seconds", type=int, default=60)
    parser.add_argument("--register", action="store_true", help="Após transformar, envia objetos ao R2 e registra snapshots")
    parser.add_argument("command", choices=("heartbeat", "claim", "run", "transform", "snapshot-criteria"), nargs="?", default="heartbeat")
    args = parser.parse_args()
    if args.command == "snapshot-criteria":
        if not args.criteria_workbook or not args.output_dir: parser.error("snapshot-criteria exige --criteria-workbook e --output-dir")
        result = snapshot(args.criteria_workbook.resolve(), args.output_dir.resolve(), args.criteria_version)
        print(json.dumps({"snapshot": str(result), "manifest": str(args.output_dir.resolve() / "criteria_manifest.json")}, ensure_ascii=False)); return
    if args.command == "transform":
        if not args.input_dir or not args.output_dir or not args.research_id: parser.error("transform exige --input-dir, --output-dir e --research-id")
        accepted=[]
        if args.enrichment_results:
            accepted=[EnrichmentResult(**row) for row in json.loads(args.enrichment_results.read_text(encoding="utf-8"))]
        result = execute_pipeline(args.input_dir.resolve(), args.output_dir.resolve(), args.research_id, args.pipeline_run_id or f"local-{datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')}", args.rules.resolve() if args.rules else None, args.criteria_snapshot.resolve() if args.criteria_snapshot else None, accepted)
        if args.register:
            if not args.api_url or not args.token: parser.error("--register exige --api-url/--token ou STUDENT_JOB_*")
            result["registered_datasets"] = register_datasets(args.api_url, args.token, args.output_dir.resolve(), result["manifests"])
        print(json.dumps(result, ensure_ascii=False, indent=2)); return
    if not args.api_url or not args.token: parser.error("defina --api-url/--token ou variáveis STUDENT_JOB_*")
    base_url = args.api_url.rstrip("/")
    capabilities=[value.strip() for value in args.capabilities.split(",") if value.strip()]
    effective_slots = effective_slots(args.slots, capabilities)
    def heartbeat() -> dict:
        return post(f"{base_url}/api/v1/agents/heartbeat", args.token, {"machine_name": args.machine_name, "agent_version": args.agent_version, "capabilities": capabilities, "max_scraping_slots": effective_slots}) or {}
    if args.command == "heartbeat":
        print(json.dumps(heartbeat(), ensure_ascii=False))
        return
    if args.command == "claim":
        heartbeat(); claim = post(f"{base_url}/api/v1/agents/claims/next", args.token)
        print(json.dumps(claim or {"message": "Nenhuma tarefa disponível"}, ensure_ascii=False)); return
    if args.poll_seconds < 2 or args.heartbeat_seconds < 5 or args.lease_renew_seconds < 10: parser.error("Intervalos inválidos")
    stopping = False
    def stop(_signal: int, _frame: object) -> None:
        nonlocal stopping
        stopping = True
    signal.signal(signal.SIGINT, stop)
    signal.signal(signal.SIGTERM, stop)
    # O coletor usa um único perfil Chrome persistente; não é seguro compartilhar
    # esse perfil entre processos. Até existir perfil/sessão isolada por slot,
    # coleta fica serializada. Enriquecimento sem navegador pode usar N slots.
    last_heartbeat = 0.0
    active: dict[Future, tuple[dict, threading.Event]] = {}
    def execute_claim(claim: dict) -> None:
        stop_renew=threading.Event(); lost=threading.Event()
        def lease_loop() -> None:
            while not stop_renew.wait(args.lease_renew_seconds):
                result=renew_lease(base_url,args.token,claim)
                if result is False: lost.set(); return
        renewer=threading.Thread(target=lease_loop,daemon=True); renewer.start()
        try:
            task_type=claim["task"]["type"]
            if task_type=="collect.glassdoor": run_collect_task(claim,args,lost)
            elif task_type=="enrich.glassdoor": run_enrich_task(claim,args)
            else: raise RuntimeError(f"tipo de tarefa desconhecido: {task_type}")
        finally:
            stop_renew.set(); renewer.join(timeout=2)
    print(f"Agente ativo; capabilities={','.join(capabilities)}; slots efetivos={effective_slots}",flush=True)
    with ThreadPoolExecutor(max_workers=effective_slots,thread_name_prefix="sj-agent-slot") as pool:
      while not stopping:
        now=time.monotonic()
        if now-last_heartbeat >= args.heartbeat_seconds:
            try: heartbeat(); last_heartbeat=now
            except Exception as error: print(f"Heartbeat indisponível ({type(error).__name__})",file=sys.stderr,flush=True)
        for future,(claim,lost) in list(active.items()):
            if future.done():
                try: future.result()
                except Exception as error: print(f"Tarefa {claim['task']['id']} falhou ({type(error).__name__})",file=sys.stderr,flush=True)
                del active[future]
        for _ in range(effective_slots-len(active)):
            try:
                claim=post(f"{base_url}/api/v1/agents/claims/next",args.token)
                if not claim: break
                lost=threading.Event(); future=pool.submit(execute_claim,claim); active[future]=(claim,lost)
            except Exception as error:
                print(f"Claim indisponível ({type(error).__name__})",file=sys.stderr,flush=True); break
        time.sleep(args.poll_seconds if not active else min(args.poll_seconds,2))
      for future in active: future.cancel()
    print("Encerramento solicitado; agente finalizado.", flush=True)

if __name__ == "__main__": main()
