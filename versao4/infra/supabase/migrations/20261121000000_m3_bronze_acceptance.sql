-- M3: aceita um Bronze somente da tentativa corrente, após armazenamento privado.
create or replace function public.accept_bronze_artifact(p_artifact_id uuid, p_agent_id uuid, p_lease_token text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare v_artifact public.artifacts%rowtype; v_attempt public.task_attempts%rowtype;
begin
  select * into v_artifact from public.artifacts where id = p_artifact_id for update;
  if not found or v_artifact.status <> 'pending' then return false; end if;
  select * into v_attempt from public.task_attempts where id = v_artifact.attempt_id for update;
  if not found or v_attempt.agent_id <> p_agent_id or v_attempt.lease_expires_at < now()
    or v_attempt.status not in ('leased','running','uploading','validating')
    or v_attempt.lease_token_hash <> encode(digest(p_lease_token, 'sha256'), 'hex') then return false; end if;
  update public.artifacts set status = 'accepted' where id = p_artifact_id;
  update public.task_attempts set status = 'succeeded', ended_at = now() where id = v_attempt.id;
  update public.tasks set status = 'succeeded' where id = v_attempt.task_id;
  return true;
end;
$$;
revoke all on function public.accept_bronze_artifact(uuid, uuid, text) from public;
