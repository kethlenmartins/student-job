import type { ReactNode } from "react";
export function ChartCard({ title, description, children }: { title: string; description: string; children: ReactNode }) { return <section className="config-panel"><h2>{title}</h2><p className="muted">{description}</p>{children}</section>; }
