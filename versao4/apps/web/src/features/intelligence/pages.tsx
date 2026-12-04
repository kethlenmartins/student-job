import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import type { DatasetVersion } from "@student-job/contracts";
import { PageHeader } from "../../components/layout/page-header";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { EmptyState, ErrorState, LoadingState } from "../../components/feedback/states";
import { StatusBadge } from "../../components/ui/status-badge";
import { apiBase } from "../../app/env";
import { useAuth } from "../auth/auth-provider";
import { useDatasets, useResearches, useResearchMutations } from "../research/hooks";
import { analyticsApi } from "./analytics-api";

export function IntelligenceHome() {
  const researches = useResearches(); const [id, setId] = useState("");
  const research = researches.data?.find((item) => item.id === id) ?? researches.data?.[0];
  const datasets = useDatasets(research?.id); const mutations = useResearchMutations(); const { session } = useAuth(); const overviewCandidates=(datasets.data??[]).filter((dataset)=>dataset.layer==="gold"&&dataset.dataset_name==="market_overview"); const overviewVersion=overviewCandidates.length===1?overviewCandidates[0]:undefined; const overview = useQuery({ queryKey: ["analytics", "MKT-01", research?.id,overviewVersion?.id], queryFn: () => analyticsApi(apiBase, session!.access_token).query("MKT-01", research!.id,overviewVersion!.id), enabled: Boolean(session && research && overviewVersion) });
  if (researches.isLoading) return <LoadingState label="Carregando pesquisas"/>;
  if (researches.isError) return <ErrorState title="Não foi possível carregar a curadoria"/>;
  return <>
    <PageHeader eyebrow="A01 · INTELIGÊNCIA DE CARREIRAS" title="Curadoria Gold" description="Revise versões Gold e confirme a aprovação ou publicação." actions={<Link to="/inteligencia/exportacoes"><button className="quiet">Exportações</button></Link>}/>
    <label>Pesquisa<select value={research?.id ?? ""} onChange={(e) => setId(e.target.value)}>{(researches.data ?? []).map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}</select></label>{overviewCandidates.length>1&&<EmptyState title="Selecione o contexto analítico em uma tela temática; há múltiplas versões de panorama."/>}{overview.data?.points[0] && <section className="grid"><article className="metric"><span>Vagas Tech finais</span><b>{overview.data.points[0].value ?? "—"}</b><small>Gold {overview.data.points[0].gold_version_id}</small></article></section>}
    {datasets.isLoading ? <LoadingState label="Carregando datasets"/> : datasets.isError ? <ErrorState title="Não foi possível carregar datasets"/> : <GoldGovernance datasets={datasets.data ?? []} busy={mutations.govern.isPending} onAction={(dataset, action) => { if (research) mutations.govern.mutate({ researchId: research.id, datasetId: dataset.id, action }); }}/>}
  </>;
}
export function ExportsPage() {
  const researches = useResearches(); const [id, setId] = useState(""); const research = researches.data?.find((item) => item.id === id) ?? researches.data?.[0]; const datasets = useDatasets(research?.id);
  return <><PageHeader eyebrow="A09 · EXPORTAÇÕES" title="Downloads Gold" description="O formato disponível é CSV; exportações filtradas, PDF e XLSX não possuem suporte nesta fase."/>
    {researches.isLoading ? <LoadingState label="Carregando pesquisas"/> : <label>Pesquisa<select value={research?.id ?? ""} onChange={(e) => setId(e.target.value)}>{(researches.data ?? []).map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}</select></label>}
    <DownloadList researchId={research?.id} datasets={(datasets.data ?? []).filter((d) => d.layer === "gold")}/>
  </>;
}
export function GoldGovernance({ datasets, busy, onAction }: { datasets: DatasetVersion[]; busy: boolean; onAction(dataset: DatasetVersion, action: "approve" | "publish"): void }) { const gold = datasets.filter((d) => d.layer === "gold"); return <section className="datasets"><h2>Versões Gold</h2>{gold.length === 0 ? <EmptyState title="Nenhuma versão Gold disponível"/> : gold.map((d) => <article key={d.id}><div><strong>{d.dataset_name} v{d.version}</strong><code>Run {d.pipeline_run_id ?? "—"}</code></div><div className="actions"><StatusBadge status={d.status}/>{d.status === "validated" && <ConfirmDialog trigger={<button className="quiet" disabled={busy}>Aprovar</button>} title="Aprovar versão Gold" description={`A versão ${d.version} será marcada como aprovada.`} confirmLabel="Aprovar" disabled={busy} onConfirm={() => onAction(d, "approve")}/>} {d.status === "approved" && <ConfirmDialog trigger={<button disabled={busy}>Publicar</button>} title="Publicar versão Gold" description={`A versão ${d.version} ficará disponível para viewers autenticados.`} confirmLabel="Publicar" disabled={busy} onConfirm={() => onAction(d, "publish")}/>}</div></article>)}</section>; }
export function DownloadList({ researchId, datasets }: { researchId?: string; datasets: DatasetVersion[] }) { const { session } = useAuth(); const [error, setError] = useState(""); const [downloading, setDownloading] = useState(""); const download = async (dataset: DatasetVersion) => { if (!session || !researchId) return; setDownloading(dataset.id); setError(""); try { const response = await fetch(`${apiBase}/api/v1/researches/${researchId}/datasets/${dataset.id}/data`, { headers: { authorization: `Bearer ${session.access_token}` } }); if (!response.ok) throw new Error("Não foi possível baixar o dataset Gold."); const url = URL.createObjectURL(await response.blob()); const link = document.createElement("a"); link.href = url; link.download = `${dataset.dataset_name}-v${dataset.version}.csv`; link.click(); URL.revokeObjectURL(url); } catch (reason) { setError(reason instanceof Error ? reason.message : "Falha ao baixar dataset."); } finally { setDownloading(""); } }; return <section className="datasets"><h2>Arquivos disponíveis</h2>{error && <p className="error" role="alert">{error}</p>}{datasets.length === 0 ? <EmptyState title="Nenhum CSV Gold disponível"/> : datasets.map((d) => <article key={d.id}><div><strong>{d.dataset_name} v{d.version}</strong><code>CSV · {d.status}</code></div><button className="quiet" disabled={downloading === d.id} onClick={() => void download(d)}>Baixar CSV</button></article>)}</section>; }
