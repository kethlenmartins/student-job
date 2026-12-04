export const apiBase = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ?? "";
export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, "") ?? "";
export const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "";
export const isConfigured = Boolean(apiBase && supabaseUrl && publishableKey);
