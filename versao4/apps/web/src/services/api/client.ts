export type ApiResult<T> = { data: T; message?: string };
export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
export async function api<T>(baseUrl: string, path: string, token: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, { ...init, headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...init.headers } });
  const result = await response.json() as ApiResult<T>;
  if (!response.ok) throw new ApiError(response.status, result.message ?? "A operação não pôde ser concluída.");
  return result.data;
}
