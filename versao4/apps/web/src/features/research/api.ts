import type { CollectionSettings, DatasetVersion, Research, ResearchConfig, ResearchPlan } from "@student-job/contracts";
import { api } from "../../services/api/client";
export const researchApi = (base: string, token: string) => ({
  list: () => api<Research[]>(base, "/api/v1/researches", token),
  config: (id: string) => api<ResearchConfig | null>(base, `/api/v1/researches/${id}/configs`, token),
  plan: (id: string) => api<ResearchPlan>(base, `/api/v1/researches/${id}/plan`, token),
  datasets: (id: string) => api<DatasetVersion[]>(base, `/api/v1/researches/${id}/datasets`, token),
  create: (title: string, slug: string) => api<Research>(base, "/api/v1/researches", token, { method: "POST", body: JSON.stringify({ title, slug }) }),
  saveConfig: (id: string, input: { keywords: string[]; ufs: string[]; collection_settings: CollectionSettings }) => api<ResearchConfig>(base, `/api/v1/researches/${id}/configs`, token, { method: "POST", body: JSON.stringify(input) }),
  prepare: (id: string) => api<Research>(base, `/api/v1/researches/${id}/ready`, token, { method: "POST" }),
  start: (id: string) => api<{ pipeline_run_id: string; task_count: number }>(base, `/api/v1/researches/${id}/start`, token, { method: "POST" }),
  govern: (researchId: string, datasetId: string, action: "approve" | "publish") => api(base, `/api/v1/researches/${researchId}/datasets/${datasetId}/${action}`, token, { method: "POST", body: JSON.stringify({}) }),
});
