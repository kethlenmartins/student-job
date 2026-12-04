import type { ReactNode } from "react";
import { Button } from "../ui/button";
export function WorkspaceShell({ label, user, onLogout, children }: { label: string; user: string; onLogout(): void; children: ReactNode }) { return <main className="sj-shell"><header className="sj-topbar"><strong>{label}</strong><span>{user}</span><Button variant="ghost" size="sm" onClick={onLogout}>Sair</Button></header>{children}</main>; }
