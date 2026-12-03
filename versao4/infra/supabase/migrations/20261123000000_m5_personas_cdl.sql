-- M5: separa operação de dados da curadoria/publicação CDL.
create or replace function public.approve_dataset_version(p_version_id uuid, p_actor_id uuid, p_reason text default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_dataset public.dataset_versions%rowtype;
begin
  if not exists (select 1 from public.profiles where user_id = p_actor_id and role = 'analyst' and status = 'active') then return false; end if;
  select * into v_dataset from public.dataset_versions where id = p_version_id for update;
  if not found or v_dataset.status <> 'validated' or v_dataset.layer <> 'gold' then return false; end if;
  if exists (select 1 from public.quality_checks where dataset_version_id = p_version_id and severity = 'blocking' and status = 'failed') then return false; end if;
  insert into public.approvals(research_id, gate, version_id, decision, actor_id, reason)
    values(v_dataset.research_id, 'gold', p_version_id, 'approved', p_actor_id, p_reason);
  update public.dataset_versions set status = 'approved' where id = p_version_id;
  update public.researches set status = 'awaiting_review', updated_at = now() where id = v_dataset.research_id and status in ('processing','collecting');
  return true;
end; $$;

create or replace function public.publish_gold_version(p_version_id uuid, p_actor_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_dataset public.dataset_versions%rowtype; v_publication_id uuid;
begin
  if not exists (select 1 from public.profiles where user_id = p_actor_id and role = 'analyst' and status = 'active') then return null; end if;
  select * into v_dataset from public.dataset_versions where id = p_version_id for update;
  if not found or v_dataset.layer <> 'gold' or v_dataset.status <> 'approved' then return null; end if;
  update public.publications set superseded_at = now() where research_id = v_dataset.research_id and superseded_at is null;
  insert into public.publications(research_id, gold_version_id, approved_by)
    values(v_dataset.research_id, p_version_id, p_actor_id) returning id into v_publication_id;
  update public.dataset_versions set status = 'published' where id = p_version_id;
  update public.researches set status = 'published', updated_at = now() where id = v_dataset.research_id;
  return v_publication_id;
end; $$;

revoke all on function public.approve_dataset_version(uuid, uuid, text) from public;
revoke all on function public.publish_gold_version(uuid, uuid) from public;
