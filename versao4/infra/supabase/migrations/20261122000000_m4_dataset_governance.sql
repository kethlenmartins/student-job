-- M4: catálogo imutável de Silver/Gold, qualidade, aprovação e publicação.
create table public.dataset_lineage (
  output_version_id uuid not null references public.dataset_versions(id) on delete cascade,
  input_version_id uuid not null references public.dataset_versions(id),
  primary key (output_version_id, input_version_id),
  check (output_version_id <> input_version_id)
);

create table public.quality_checks (
  id uuid primary key default gen_random_uuid(),
  dataset_version_id uuid not null references public.dataset_versions(id) on delete cascade,
  check_code text not null,
  severity text not null check (severity in ('info','warning','blocking')),
  status text not null check (status in ('passed','failed','waived')),
  observed jsonb not null default '{}',
  threshold jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique(dataset_version_id, check_code)
);

create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  research_id uuid not null references public.researches(id),
  gate text not null check (gate in ('silver','gold')),
  version_id uuid not null references public.dataset_versions(id),
  decision text not null check (decision in ('approved','rejected')),
  actor_id uuid not null references public.profiles(user_id),
  reason text,
  created_at timestamptz not null default now()
);

create table public.publications (
  id uuid primary key default gen_random_uuid(),
  research_id uuid not null references public.researches(id),
  gold_version_id uuid not null unique references public.dataset_versions(id),
  approved_by uuid not null references public.profiles(user_id),
  published_at timestamptz not null default now(),
  superseded_at timestamptz
);
create unique index publications_one_current_per_research on public.publications(research_id) where superseded_at is null;

alter table public.dataset_versions add column if not exists metadata jsonb not null default '{}';
alter table public.dataset_versions add column if not exists created_at timestamptz not null default now();
alter table public.dataset_versions add constraint dataset_versions_status_check check (status in ('building','validated','approved','published','rejected','superseded'));
create index dataset_versions_research_layer_idx on public.dataset_versions(research_id, layer, created_at desc);

create or replace function public.approve_dataset_version(p_version_id uuid, p_actor_id uuid, p_reason text default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_dataset public.dataset_versions%rowtype;
begin
  select * into v_dataset from public.dataset_versions where id = p_version_id for update;
  if not found or v_dataset.status <> 'validated' then return false; end if;
  if v_dataset.layer not in ('silver','gold') then return false; end if;
  if exists (select 1 from public.quality_checks where dataset_version_id = p_version_id and severity = 'blocking' and status = 'failed') then return false; end if;
  insert into public.approvals(research_id, gate, version_id, decision, actor_id, reason)
    values(v_dataset.research_id, v_dataset.layer, p_version_id, 'approved', p_actor_id, p_reason);
  update public.dataset_versions set status = 'approved' where id = p_version_id;
  update public.researches set status = 'awaiting_review', updated_at = now() where id = v_dataset.research_id and status in ('processing','collecting');
  return true;
end; $$;

create or replace function public.publish_gold_version(p_version_id uuid, p_actor_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_dataset public.dataset_versions%rowtype; v_publication_id uuid;
begin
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
