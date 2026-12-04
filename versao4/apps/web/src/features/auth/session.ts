export type StoredSession = { access_token: string; email: string };
const key = "student-job-v4-session";
export function readSession(): StoredSession | null { try { return JSON.parse(localStorage.getItem(key) ?? "null") as StoredSession | null; } catch { return null; } }
export function saveSession(value: StoredSession) { localStorage.setItem(key, JSON.stringify(value)); }
export function clearSession() { localStorage.removeItem(key); }
