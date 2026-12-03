-- M2: planejamento de coleta, credenciais individuais de agentes e leases.
create table public.agent_credentials (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null unique references public.agents(id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index task_attempts_active_lease_idx
  on public.task_attempts (lease_expires_at)
  where status in ('leased', 'running', 'uploading', 'validating');

-- Called only through the Worker using the Supabase secret key. The function
-- serializes a ready research, materializes one task for each keyword x UF and
-- advances the research atomically to collecting.
create or replace function public.start_collection_run(p_research_id uuid, p_code_version text default 'm2')
returns table (pipeline_run_id uuid, research_id uuid, config_version integer, task_count integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_research public.researches%rowtype;
  v_config public.research_configs%rowtype;
  v_run_id uuid;
  v_count integer;
begin
  select * into v_research from public.researches where id = p_research_id for update;
  if not found then raise exception 'research_not_found'; end if;
  if v_research.status <> 'ready' then raise exception 'research_not_ready'; end if;

  select * into v_config from public.research_configs
    where research_configs.research_id = p_research_id
    order by config_version desc limit 1;
  if not found then raise exception 'research_config_missing'; end if;

  insert into public.pipeline_runs (research_id, stage, status, code_version)
    values (p_research_id, 'collection', 'running', p_code_version)
    returning id into v_run_id;

  insert into public.tasks (research_id, pipeline_run_id, type, payload, status, idempotency_key)
  select p_research_id, v_run_id, 'collect.glassdoor',
    jsonb_build_object(
      'keyword', keyword.value,
      'uf', uf.value,
      'source', v_config.source,
      'config_version', v_config.config_version,
      'collection_settings', v_config.collection_settings
    ),
    'pending',
    concat('collect:', v_config.config_version, ':', lower(keyword.value), ':', uf.value)
  from jsonb_array_elements_text(v_config.keywords) as keyword(value)
  cross join jsonb_array_elements_text(v_config.ufs) as uf(value);

  get diagnostics v_count = row_count;
  update public.researches set status = 'collecting', updated_at = now() where id = p_research_id;
  return query select v_run_id, p_research_id, v_config.config_version, v_count;
end;
$$;

-- Reclaims expired leases before atomically assigning one available task.
-- The raw lease token is returned once; only its SHA-256 hash is persisted.
create or replace function public.claim_collect_task(p_agent_id uuid, p_lease_seconds integer default 300)
returns table (task_id uuid, research_id uuid, pipeline_run_id uuid, task_type text, payload jsonb, idempotency_key text, attempt_id uuid, lease_token text, lease_expires_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_task public.tasks%rowtype;
  v_attempt_id uuid := gen_random_uuid();
  v_token text := encode(gen_random_bytes(32), 'hex');
  v_expiry timestamptz := now() + make_interval(secs => greatest(60, least(p_lease_seconds, 1800)));
begin
  if not exists (select 1 from public.agents where id = p_agent_id and revoked_at is null) then
    raise exception 'agent_not_active';
  end if;

  update public.task_attempts
    set status = 'retryable', ended_at = now(), error_code = 'lease_expired'
    where status in ('leased', 'running', 'uploading', 'validating') and lease_expires_at < now();
  update public.tasks t set status = 'retryable'
    where t.status in ('leased', 'running', 'uploading', 'validating')
      and not exists (select 1 from public.task_attempts a where a.task_id = t.id and a.status in ('leased', 'running', 'uploading', 'validating'));

  select t.* into v_task
    from public.tasks t
    join public.researches r on r.id = t.research_id
    join public.pipeline_runs run on run.id = t.pipeline_run_id
    where t.type = 'collect.glassdoor'
      and t.status in ('pending', 'retryable')
      and r.status = 'collecting'
      and run.stage = 'collection' and run.status = 'running'
    order by t.priority desc, t.id
    for update of t skip locked
    limit 1;
  if not found then return; end if;

  update public.tasks set status = 'leased' where id = v_task.id;
  insert into public.task_attempts (id, task_id, agent_id, lease_token_hash, lease_expires_at, status, started_at)
    values (v_attempt_id, v_task.id, p_agent_id, encode(digest(v_token, 'sha256'), 'hex'), v_expiry, 'leased', now());
  return query select v_task.id, v_task.research_id, v_task.pipeline_run_id, v_task.type, v_task.payload, v_task.idempotency_key, v_attempt_id, v_token, v_expiry;
end;
$$;

create or replace function public.renew_task_lease(p_attempt_id uuid, p_lease_token text, p_lease_seconds integer default 300)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare v_expiry timestamptz := now() + make_interval(secs => greatest(60, least(p_lease_seconds, 1800)));
begin
  update public.task_attempts
    set lease_expires_at = v_expiry, status = case when status = 'leased' then 'running'::public.task_status else status end
    where id = p_attempt_id
      and status in ('leased', 'running', 'uploading', 'validating')
      and lease_expires_at >= now()
      and lease_token_hash = encode(digest(p_lease_token, 'sha256'), 'hex');
  if not found then return null; end if;
  update public.tasks set status = 'running'
    where id = (select task_id from public.task_attempts where id = p_attempt_id) and status = 'leased';
  return v_expiry;
end;
$$;

revoke all on function public.start_collection_run(uuid, text) from public;
revoke all on function public.claim_collect_task(uuid, integer) from public;
revoke all on function public.renew_task_lease(uuid, text, integer) from public;
