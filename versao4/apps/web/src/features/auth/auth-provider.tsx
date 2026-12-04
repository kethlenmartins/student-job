import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Role } from "../../lib/access";
import { clearSession, readSession, saveSession, type StoredSession } from "./session";
type Auth = { session: StoredSession | null; role: Role | null; setRole(role: Role | null): void; login(session: StoredSession): void; logout(): void };
const Context = createContext<Auth | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) { const [session, setSession] = useState<StoredSession | null>(readSession); const [role, setRole] = useState<Role | null>(null); const value = useMemo<Auth>(() => ({ session, role, setRole, login: (next) => { saveSession(next); setSession(next); }, logout: () => { clearSession(); setSession(null); setRole(null); } }), [session, role]); return <Context.Provider value={value}>{children}</Context.Provider>; }
export function useAuth() { const value = useContext(Context); if (!value) throw new Error("AuthProvider ausente"); return value; }
