export function LoadingState({ label = "Carregando…" }: { label?: string }) { return <p aria-live="polite" className="sj-state">{label}</p>; }
export function EmptyState({ label, title }: { label?: string; title?: string }) { return <p className="sj-state">{title ?? label}</p>; }
export function ErrorState({ label, title, description }: { label?: string; title?: string; description?: string }) { return <p role="alert" className="sj-error">{title ?? label}{description ? ` ${description}` : ""}</p>; }
export function UnavailableState({ label }: { label: string }) { return <p className="sj-state">Indisponível: {label}</p>; }
export function ForbiddenState() { return <p role="alert" className="sj-error">Você não tem permissão para acessar este conteúdo.</p>; }
