-- M7: extensão aditiva do control plane para enriquecimento distribuído.
-- Não altera a semântica de collect.glassdoor nem remove a RPC legada.

create table public.enrichment_results (
  id uuid primary key default gen_random_uuid(),
  research_id uuid not null references public.researches(id),
  pipeline_run_id uuid not null references public.pipeline_runs(id),
  silver_version_id uuid not null references public.dataset_versions(id),
  task_id uuid not null references public.tasks(id),
  attempt_id uuid not null references public.task_attempts(id),
  job_id text not null,
  criteria_version text not null,
  status text not null check (status in ('succeeded', 'skipped', 'failed', 'retryable')),
  description_text text,
  error_code text,
  object_key text not null,
  accepted_at timestamptz not null default now(),
  unique (research_id, silver_version_id, job_id)
);
create index enrichment_results_run_idx on public.enrichment_results (pipeline_run_id, task_id);

-- Mantém a RPC antiga intacta para agentes M2/M3 e oferece claim por capability.
create or replace function public.claim_agent_task(p_agent_id uuid, p_lease_seconds integer default 300)
returns table (task_id uuid, research_id uuid, pipeline_run_id uuid, task_type text, payload jsonb, idempotency_key text, attempt_id uuid, lease_token text, lease_expires_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  v_task public.tasks%rowtype;
  v_attempt_id uuid := gen_random_uuid();
  v_token text := encode(gen_random_bytes(32), 'hex');
  v_expiry timestamptz := now() + make_interval(secs => greatest(60, least(p_lease_seconds, 1800)));
  v_capacity integer;
  v_active integer;
begin
  if not exists (select 1 from public.agents where id = p_agent_id and revoked_at is null) then raise exception 'agent_not_active'; end if;
  -- Serializa claims por máquina para respeitar slots sem depender do cliente.
  select m.max_scraping_slots into v_capacity from public.agents a join public.machines m on m.id=a.machine_id where a.id=p_agent_id for update of m;
  select count(*) into v_active from public.task_attempts ta join public.agents a on a.id=ta.agent_id
    where a.machine_id=(select machine_id from public.agents where id=p_agent_id)
      and ta.status in ('leased','running','uploading','validating') and ta.lease_expires_at >= now();
  if coalesce(v_active,0) >= coalesce(v_capacity,0) then return; end if;
  update public.task_attempts set status = 'retryable', ended_at = now(), error_code = 'lease_expired'
    where status in ('leased','running','uploading','validating') and lease_expires_at < now();
  update public.tasks t set status = 'retryable'
    where t.status in ('leased','running','uploading','validating')
      and not exists (select 1 from public.task_attempts a where a.task_id=t.id and a.status in ('leased','running','uploading','validating'));
  update public.tasks t set status='failed'
    where t.status='retryable' and (select count(*) from public.task_attempts a where a.task_id=t.id) >= t.max_attempts;
  select t.* into v_task from public.tasks t
    join public.agents a on a.id = p_agent_id
    join public.pipeline_runs run on run.id=t.pipeline_run_id
    where t.status in ('pending','retryable') and run.status='running'
      and (select count(*) from public.task_attempts prior where prior.task_id=t.id) < t.max_attempts
      and ((t.type='collect.glassdoor' and a.capabilities ? 'collect')
        or (t.type='enrich.glassdoor' and a.capabilities ? 'enrich'))
    order by t.priority desc, t.id for update of t skip locked limit 1;
  if not found then return; end if;
  update public.tasks set status='leased' where id=v_task.id;
  insert into public.task_attempts (id,task_id,agent_id,lease_token_hash,lease_expires_at,status,started_at)
    values (v_attempt_id,v_task.id,p_agent_id,encode(digest(v_token,'sha256'),'hex'),v_expiry,'leased',now());
  return query select v_task.id,v_task.research_id,v_task.pipeline_run_id,v_task.type,v_task.payload,v_task.idempotency_key,v_attempt_id,v_token,v_expiry;
end; $$;

-- Jobs já enriquecidos são filtrados pelo planejador; a chave do lote impede
-- que replanejamento idêntico materialize tarefas em duplicidade.
create or replace function public.plan_enrichment_tasks(
  p_research_id uuid, p_pipeline_run_id uuid, p_silver_version_id uuid,
  p_criteria_version text, p_jobs jsonb, p_batch_size integer default 25)
returns integer language plpgsql security definer set search_path = public as $$
declare v_batch jsonb; v_count integer := 0; v_batch_size integer := greatest(1, least(p_batch_size, 100));
begin
  if not exists (select 1 from public.pipeline_runs where id=p_pipeline_run_id and research_id=p_research_id and stage='enrichment') then raise exception 'enrichment_run_invalid'; end if;
  if not exists (select 1 from public.dataset_versions where id=p_silver_version_id and research_id=p_research_id and layer='silver') then raise exception 'silver_version_invalid'; end if;
  if jsonb_typeof(p_jobs) <> 'array' then raise exception 'jobs_invalid'; end if;
  for v_batch in
    select jsonb_agg(value order by value->>'job_id') from (
      select value, (row_number() over (order by value->>'job_id') - 1) / v_batch_size as bucket
      from jsonb_array_elements(p_jobs) value
      where coalesce(nullif(value->>'description_text',''), '') = ''
        and not exists (select 1 from public.enrichment_results r where r.research_id=p_research_id and r.silver_version_id=p_silver_version_id and r.job_id=value->>'job_id' and r.status in ('succeeded','skipped'))
    ) grouped group by bucket order by bucket
  loop
    insert into public.tasks (research_id,pipeline_run_id,type,payload,status,idempotency_key)
    values (p_research_id,p_pipeline_run_id,'enrich.glassdoor',jsonb_build_object('source','glassdoor','jobs',v_batch,'silver_version_id',p_silver_version_id,'criteria_version',p_criteria_version,'idempotency_key','enrich:'||encode(digest(v_batch::text,'sha256'),'hex')),'pending','enrich:'||p_silver_version_id::text||':'||encode(digest(v_batch::text,'sha256'),'hex'))
    on conflict (pipeline_run_id,idempotency_key) do nothing;
    if found then v_count := v_count + 1; end if;
  end loop;
  return v_count;
end; $$;

create or replace function public.accept_enrichment_result(
  p_task_id uuid, p_attempt_id uuid, p_agent_id uuid, p_lease_token text,
  p_silver_version_id uuid, p_criteria_version text, p_results jsonb, p_object_key text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_task public.tasks%rowtype; v_inserted integer; v_retry boolean;
begin
  select t.* into v_task from public.tasks t join public.task_attempts a on a.task_id=t.id
   where t.id=p_task_id and a.id=p_attempt_id and a.agent_id=p_agent_id
     and a.status in ('leased','running','uploading') and a.lease_expires_at >= now()
     and a.lease_token_hash=encode(digest(p_lease_token,'sha256'),'hex') for update of t;
  if not found or v_task.type <> 'enrich.glassdoor' or (v_task.payload->>'silver_version_id')::uuid <> p_silver_version_id then return false; end if;
  if jsonb_array_length(p_results) <> jsonb_array_length(v_task.payload->'jobs')
     or (select count(distinct item->>'job_id') from jsonb_array_elements(p_results) item) <> jsonb_array_length(p_results) then return false; end if;
  if exists (select 1 from jsonb_array_elements(p_results) item where item->>'status' not in ('succeeded','skipped','failed','retryable')) then return false; end if;
  select exists(select 1 from jsonb_array_elements(p_results) item where item->>'status'='retryable') into v_retry;
  if v_retry then
    update public.task_attempts set status='retryable',ended_at=now(),error_code='enrichment_retryable' where id=p_attempt_id;
    update public.tasks set status='retryable' where id=p_task_id;
    return true;
  end if;
  insert into public.enrichment_results (research_id,pipeline_run_id,silver_version_id,task_id,attempt_id,job_id,criteria_version,status,description_text,error_code,object_key)
  select v_task.research_id,v_task.pipeline_run_id,p_silver_version_id,p_task_id,p_attempt_id,item->>'job_id',p_criteria_version,item->>'status',nullif(item->>'description_text',''),nullif(item->>'error_code',''),p_object_key
    from jsonb_array_elements(p_results) item
    where item->>'job_id' in (select value->>'job_id' from jsonb_array_elements(v_task.payload->'jobs') value)
  on conflict (research_id,silver_version_id,job_id) do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then return false; end if;
  update public.task_attempts set status='succeeded',ended_at=now() where id=p_attempt_id;
  update public.tasks set status='succeeded' where id=p_task_id;
  return true;
end; $$;

revoke all on function public.claim_agent_task(uuid,integer) from public;
revoke all on function public.plan_enrichment_tasks(uuid,uuid,uuid,text,jsonb,integer) from public;
revoke all on function public.accept_enrichment_result(uuid,uuid,uuid,text,uuid,text,jsonb,text) from public;
