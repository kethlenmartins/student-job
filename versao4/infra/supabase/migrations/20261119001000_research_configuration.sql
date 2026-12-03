-- Configuração imutável de coleta por pesquisa (M1).
alter table public.research_configs
  add column source text not null default 'glassdoor' check (source in ('glassdoor')),
  add column collection_settings jsonb not null default '{"max_jobs_per_search":300,"max_pause_seconds":10,"operation_timeout_seconds":60}'::jsonb,
  add column created_by uuid references public.profiles(user_id);

create index research_configs_latest_idx on public.research_configs (research_id, config_version desc);
