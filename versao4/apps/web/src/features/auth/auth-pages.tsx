import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { isConfigured, publishableKey, supabaseUrl } from "../../app/env";
import { homeFor, type Role } from "../../lib/access";
import { useAuth } from "./auth-provider";

export function SetupPage() { return <main className="setup"><span className="eyebrow">STUDENT JOB · V4</span><h1>Conecte o ambiente de desenvolvimento</h1><p>Crie <code>apps/web/.env</code> a partir de <code>.env.example</code> e informe a URL da API, URL do Supabase e a chave publishable.</p><pre>VITE_API_BASE_URL=http://127.0.0.1:8787{"\n"}VITE_SUPABASE_URL=https://seu-projeto.supabase.co{"\n"}VITE_SUPABASE_PUBLISHABLE_KEY=...</pre></main>; }

export function LoginPage() {
  const { login } = useAuth(); const navigate = useNavigate(); const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  const submit = async (event: FormEvent) => { event.preventDefault(); setLoading(true); setError(""); try { const response = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: publishableKey, "content-type": "application/json" }, body: JSON.stringify({ email, password }) }); const result = await response.json() as { access_token?: string; user?: { email?: string }; error_description?: string; msg?: string }; if (!response.ok || !result.access_token) throw new Error(result.error_description ?? result.msg ?? "Não foi possível entrar."); login({ access_token: result.access_token, email: result.user?.email ?? email }); const me = await fetch(`${import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "")}/api/v1/me`, { headers: { authorization: `Bearer ${result.access_token}` } }); const profile = await me.json() as { data?: { profile?: { role?: Role } } }; navigate(homeFor(profile.data?.profile?.role ?? "viewer"), { replace: true }); } catch (reason) { setError(reason instanceof Error ? reason.message : "Falha no login."); } finally { setLoading(false); } };
  if (!isConfigured) return <SetupPage />;
  return <main className="login"><section><span className="eyebrow">STUDENT JOB · V4</span><h1>Student Job</h1><p>Entre com um usuário autorizado.</p><form onSubmit={submit}><label>E-mail<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></label><label>Senha<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" /></label>{error && <p className="error" role="alert">{error}</p>}<button disabled={loading}>{loading ? "Entrando…" : "Entrar"}</button></form></section></main>;
}
