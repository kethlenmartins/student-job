-- M8: fencing de renewals e operações de credenciais de agentes.
create or replace function public.renew_agent_task_lease(
  p_attempt_id uuid, p_agent_id uuid, p_lease_token text,
  p_lease_seconds integer default 300
) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare v_expiry timestamptz := now() + make_interval(secs => greatest(60, least(p_lease_seconds, 1800)));
begin
  update public.task_attempts ta set
    lease_expires_at = v_expiry,
    status = case when ta.status = 'leased' then 'running'::public.task_status else ta.status end
  where ta.id = p_attempt_id and ta.agent_id = p_agent_id
    and ta.status in ('leased','running','uploading','validating')
    and ta.lease_expires_at >= now()
    and ta.lease_token_hash = encode(digest(p_lease_token, 'sha256'), 'hex')
    and exists(select 1 from public.agents a where a.id=p_agent_id and a.revoked_at is null)
    and exists(select 1 from public.agent_credentials c where c.agent_id=p_agent_id and c.revoked_at is null);
  if not found then return null; end if;
  update public.tasks t set status='running'
    where t.id=(select task_id from public.task_attempts where id=p_attempt_id) and t.status='leased';
  return v_expiry;
end; $$;

create or replace function public.rotate_agent_credential(p_agent_id uuid, p_token_hash text)
returns boolean language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from public.agents where id=p_agent_id and revoked_at is null for update) then return false; end if;
  update public.agent_credentials set revoked_at=now() where agent_id=p_agent_id and revoked_at is null;
  insert into public.agent_credentials(agent_id,token_hash) values(p_agent_id,p_token_hash);
  return true;
end; $$;

create or replace function public.revoke_agent_credential(p_agent_id uuid)
returns boolean language plpgsql security definer set search_path=public as $$
begin
  update public.agents set revoked_at=now() where id=p_agent_id and revoked_at is null;
  if not found then return false; end if;
  update public.agent_credentials set revoked_at=now() where agent_id=p_agent_id and revoked_at is null;
  -- Fencing imediato: tentativas ativas tornam-se inelegíveis para renewal/accept.
  update public.task_attempts set status='retryable',ended_at=now(),error_code='agent_credential_revoked'
    where agent_id=p_agent_id and status in ('leased','running','uploading','validating');
  update public.tasks t set status='retryable'
    where t.status in ('leased','running','uploading','validating')
      and exists(select 1 from public.task_attempts a where a.task_id=t.id and a.agent_id=p_agent_id and a.error_code='agent_credential_revoked');
  return true;
end; $$;

revoke all on function public.renew_agent_task_lease(uuid,uuid,text,integer) from public;
revoke all on function public.rotate_agent_credential(uuid,text) from public;
revoke all on function public.revoke_agent_credential(uuid) from public;
