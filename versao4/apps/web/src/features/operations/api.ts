import type { AgentCredentialRotated, AgentProvisionInput, AgentProvisioned, AgentTaskAssignment, AuditEvent, DatasetDetail, OperationalAgent, OperationalSummary, OperationalTask, Paginated, PipelineRun, TaskAttempt } from "@student-job/contracts";
import { api } from "../../services/api/client";
export const operationsApi = (base: string, token: string) => ({
  summary: (researchId?: string) => api<OperationalSummary>(base, `/api/v1/operations/summary${researchId ? `?research_id=${encodeURIComponent(researchId)}` : ""}`, token),
  agents: () => api<OperationalAgent[]>(base, "/api/v1/agents", token),
  provisionAgent: (input: AgentProvisionInput) => api<AgentProvisioned>(base, "/api/v1/agents", token, { method: "POST", body: JSON.stringify(input) }),
  rotateAgentCredential: (id: string) => api<AgentCredentialRotated>(base, `/api/v1/agents/${id}/credentials/rotate`, token, { method: "POST" }),
  revokeAgentCredential: (id: string) => api<{agent_id:string;status:string}>(base, `/api/v1/agents/${id}/credentials/revoke`, token, { method: "DELETE" }),
  agent: (id: string) => api<OperationalAgent>(base, `/api/v1/agents/${id}`, token),
  agentTasks: (id: string) => api<Paginated<AgentTaskAssignment>>(base, `/api/v1/agents/${id}/tasks`, token),
  tasks: (query = "") => api<Paginated<OperationalTask>>(base, `/api/v1/tasks${query ? `?${query}` : ""}`, token),
  task: (id: string) => api<OperationalTask>(base, `/api/v1/tasks/${id}`, token),
  attempts: (id: string) => api<TaskAttempt[]>(base, `/api/v1/tasks/${id}/attempts`, token),
  runs: (researchId?: string) => api<PipelineRun[]>(base, `/api/v1/pipeline-runs${researchId ? `?research_id=${encodeURIComponent(researchId)}` : ""}`, token),
  datasetDetail: (id: string) => api<DatasetDetail>(base, `/api/v1/datasets/${id}`, token),
  quality: (researchId?: string) => api<Array<Record<string, unknown>>>(base, `/api/v1/quality-checks${researchId ? `?research_id=${encodeURIComponent(researchId)}` : ""}`, token),
  publications: () => api(base, "/api/v1/publications", token),
  audit: (query = "") => api<Paginated<AuditEvent>>(base, `/api/v1/audit-events${query ? `?${query}` : ""}`, token),
});
