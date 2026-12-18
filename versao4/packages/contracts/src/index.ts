export const SCHEMA_VERSION = "1.0" as const;
export { analyticsCatalog, ANALYTICS_CATALOG_VERSION } from "./analytics-catalog";
export type ResearchStatus = "draft" | "ready" | "collecting" | "processing" | "awaiting_review" | "published" | "paused" | "failed" | "archived";
export type TaskStatus = "pending" | "leased" | "running" | "uploading" | "validating" | "succeeded" | "retryable" | "failed" | "blocked" | "cancelled";
export type ArtifactStatus = "pending" | "accepted" | "rejected" | "quarantined";
export interface Research { id: string; slug: string; title: string; status: ResearchStatus; created_at: string; }
export interface ResearchCreateInput { slug: string; title: string; source?: "glassdoor"; }
export interface CollectionSettings { max_jobs_per_search: number; max_pause_seconds: number; operation_timeout_seconds: number; }
export interface ResearchConfig { id: string; research_id: string; config_version: number; source: "glassdoor"; keywords: string[]; ufs: string[]; collection_settings: CollectionSettings; config_hash: string; created_at: string; }
export interface ResearchConfigCreateInput { keywords: string[]; ufs: string[]; source?: "glassdoor"; collection_settings?: Partial<CollectionSettings>; }
export interface ResearchPlan { research_id: string; config_version: number; source: "glassdoor"; keywords: string[]; ufs: string[]; collection_settings: CollectionSettings; expected_collect_tasks: number; }
export interface CollectTaskPayload { keyword: string; uf: string; source: "glassdoor"; config_version: number; collection_settings: CollectionSettings; }
/** Tipos aceitos pelo control plane. O discriminante é preservado no payload. */
export type AgentTaskType = "collect.glassdoor" | "enrich.glassdoor";
export interface EnrichmentJobInput { job_id: string; source_url: string | null; description_text?: string | null; }
export interface EnrichTaskPayload {
  source: "glassdoor";
  jobs: EnrichmentJobInput[];
  silver_version_id: string;
  criteria_version: string;
  idempotency_key: string;
}
export type AgentTask = Task<CollectTaskPayload> & { type: "collect.glassdoor" } | Task<EnrichTaskPayload> & { type: "enrich.glassdoor" };
export interface Task<T = Record<string, unknown>> { id: string; research_id: string; pipeline_run_id: string; type: string; payload: T; status: TaskStatus; idempotency_key: string; }
export interface CollectionRun { pipeline_run_id: string; research_id: string; config_version: number; task_count: number; }
export interface AgentProvisionInput { machine_name: string; agent_version: string; capabilities?: string[]; max_scraping_slots?: number; }
export interface AgentProvisioned { agent_id: string; machine_id: string; token: string; }
export interface AgentCredentialRotated { agent_id: string; token: string; }
export interface AgentHeartbeatInput { machine_name: string; agent_version?: string; capabilities?: string[]; max_scraping_slots?: number; }
export interface ClaimedTask { task: AgentTask; attempt_id: string; lease_token: string; lease_expires_at: string; }
export interface EnrichmentResultInput {
  task_id: string;
  attempt_id: string;
  lease_token: string;
  silver_version_id: string;
  criteria_version: string;
  results: Array<{ job_id: string; status: "succeeded" | "skipped" | "failed" | "retryable"; description_text?: string | null; error_code?: string | null }>;
}
export interface BronzeUploadInput { task_id: string; attempt_id: string; lease_token: string; sha256: string; byte_size: number; row_count: number; schema_version: typeof SCHEMA_VERSION; }
export interface BronzeArtifact { id: string; object_key: string; status: ArtifactStatus; }
export type DatasetLayer = "silver" | "gold";
export type DatasetStatus = "building" | "validated" | "approved" | "published" | "rejected" | "superseded";
export interface DatasetVersion { id: string; research_id: string; layer: DatasetLayer; dataset_name: string; version: number; manifest_key: string; status: DatasetStatus; pipeline_run_id: string | null; metadata: Record<string, unknown>; created_at: string; }
export interface QualityCheck { check_code: string; severity: "info" | "warning" | "blocking"; status: "passed" | "failed" | "waived"; observed?: Record<string, unknown>; threshold?: Record<string, unknown>; }
export interface DatasetRegisterInput { layer: DatasetLayer; dataset_name: string; manifest: ArtifactManifest; input_version_ids: string[]; quality_checks: QualityCheck[]; }
export interface Publication { id: string; research_id: string; gold_version_id: string; approved_by: string; published_at: string; superseded_at: string | null; }
export interface ArtifactManifest { schema_version: typeof SCHEMA_VERSION; research_id: string; dataset_version_id: string; dataset_name: string; layer: "bronze" | "silver" | "gold"; pipeline_run_id: string; row_count: number; objects: Array<{ key: string; sha256: string; bytes: number }>; created_at: string; }
export type AgentConnectivity = "online" | "stale" | "offline" | "revoked";
export interface OperationalAgent { id: string; machine_id: string; machine_name: string; machine_status: string; max_scraping_slots: number; agent_version: string; capabilities: string[]; last_seen_at: string | null; connectivity: AgentConnectivity; active_slots: number; available_slots: number; research_ids: string[]; }
export interface OperationalTask { id: string; research_id: string; research_title: string; pipeline_run_id: string; type: string; status: TaskStatus; priority: number; max_attempts: number; idempotency_key: string; payload: Record<string, unknown>; }
export interface TaskAttempt { id: string; task_id: string; agent_id: string; agent_version?: string; status: TaskStatus; lease_expires_at: string; started_at: string | null; ended_at: string | null; error_code: string | null; }
/** Tentativa atribuída a um agente, com a tarefa humana relacionada quando ela ainda existe. */
export interface AgentTaskAssignment extends TaskAttempt { task: OperationalTask | null; }
export interface PipelineRun { id: string; research_id: string; stage: string; status: string; input_version_ids: string[]; code_version: string; created_at: string; ended_at: string | null; }
export interface OperationalSummary { research_id?: string; generated_at: string; researches_active: number; tasks_total: number; tasks_by_status: Partial<Record<TaskStatus, number>>; agents_online: number; capacity_total: number; capacity_available: number; last_activity_at: string | null; }
export interface DatasetDetail extends DatasetVersion { lineage: Array<{ input_version_id: string; dataset_name: string; layer: string; version: number }>; quality_checks: Array<QualityCheck & { id: string; created_at: string }>; publication: Publication | null; }
export interface AuditEvent { id: string; actor_type: string; actor_id: string | null; action: string; entity_type: string; entity_id: string; metadata: Record<string, unknown>; created_at: string; }
export interface Paginated<T> { data: T[]; next_cursor: string | null; }
export type MetricUnit = "count" | "percent" | "currency_brl" | "currency_brl_month" | "unavailable";
export type AnalyticStatus = "available" | "no_data" | "insufficient_sample" | "unavailable" | "not_comparable";
export interface MetricDefinition { id: "MKT-01" | "MKT-02" | "MKT-03" | "AREA-01" | "AREA-02" | "AREA-03" | "SKL-01" | "SKL-02" | "GEO-01" | "GEO-02" | "AI-01" | "AI-02" | "SAL-01" | "SAL-02" | "HIST-01" | "HIST-02" | "HIST-03"; name: string; description: string; dataset_name: string; unit: MetricUnit; dimensions: string[]; filters: string[]; denominator_policy: string; methodology_version: string; missing_value_policy: string; availability: "available" | "unavailable" | "historical_required"; }
export interface AnalyticPoint { metric_id: MetricDefinition["id"]; research_id: string; publication_id: string | null; gold_version_id: string; metric_definition_version: string; dimensions: Record<string, string>; value: number | null; unit: MetricUnit; denominator: number | null; valid_sample_size: number | null; coverage: number | null; comparability_status: "comparable" | "qualified" | "not_comparable"; quality_notes: string[]; status: AnalyticStatus; }
export interface AnalyticQueryResult { metric: MetricDefinition; points: AnalyticPoint[]; filters: Record<string, string>; dataset_version_ids?: string[]; pipeline_run_id?: string | null; }
