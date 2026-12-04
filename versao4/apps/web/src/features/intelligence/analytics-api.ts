import type { AnalyticQueryResult, MetricDefinition } from "@student-job/contracts";
import { api } from "../../services/api/client";
export const analyticsApi = (base: string, token: string) => ({ metrics: () => api<MetricDefinition[]>(base, "/api/v1/analytics/metrics", token), query: (metricId: string, researchId: string) => api<AnalyticQueryResult>(base, `/api/v1/analytics/query?metric_id=${encodeURIComponent(metricId)}&research_id=${encodeURIComponent(researchId)}`, token) });
