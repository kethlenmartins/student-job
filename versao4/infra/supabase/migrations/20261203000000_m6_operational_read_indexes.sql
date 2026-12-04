-- M6: índices somente de leitura para as consultas humanas da Gestão Técnica.
-- Não altera RBAC, estados, RPCs ou dados existentes. Aplicar primeiro em Supabase local.
create index if not exists agents_last_seen_idx on public.agents(last_seen_at desc);
create index if not exists tasks_research_status_idx on public.tasks(research_id, status, id);
create index if not exists tasks_pipeline_status_idx on public.tasks(pipeline_run_id, status, id);
create index if not exists task_attempts_task_started_idx on public.task_attempts(task_id, started_at desc);
create index if not exists task_attempts_agent_active_idx on public.task_attempts(agent_id, lease_expires_at) where status in ('leased','running','uploading','validating');
create index if not exists pipeline_runs_research_created_idx on public.pipeline_runs(research_id, created_at desc);
create index if not exists audit_events_created_idx on public.audit_events(created_at desc);
create index if not exists audit_events_entity_idx on public.audit_events(entity_type, entity_id, created_at desc);
create index if not exists quality_checks_dataset_idx on public.quality_checks(dataset_version_id, created_at desc);
