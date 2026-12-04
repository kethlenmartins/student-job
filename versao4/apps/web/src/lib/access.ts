export type Role = "admin" | "operator" | "analyst" | "viewer";
export type Workspace = "technical" | "analyst" | "viewer";
export function workspaceFor(role: Role): Workspace { return role === "analyst" ? "analyst" : role === "viewer" ? "viewer" : "technical"; }
export function homeFor(role: Role): string { return workspaceFor(role) === "technical" ? "/operacao" : workspaceFor(role) === "analyst" ? "/inteligencia" : "/pesquisa"; }
export function canVisit(role: Role, path: string): boolean { return path.startsWith("/operacao") ? workspaceFor(role) === "technical" : path.startsWith("/inteligencia") ? workspaceFor(role) === "analyst" : path.startsWith("/pesquisa") ? workspaceFor(role) === "viewer" : true; }
