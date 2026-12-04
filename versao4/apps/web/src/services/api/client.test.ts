import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "./client";
describe("API client", () => { afterEach(() => vi.restoreAllMocks());
  it("sends the session token and unwraps data", async () => { const fetcher = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ data: { id: "r1" } }), { status: 200 })); await expect(api("https://api.test", "/researches", "jwt")).resolves.toEqual({ id: "r1" }); expect(fetcher).toHaveBeenCalledWith("https://api.test/researches", expect.objectContaining({ headers: expect.objectContaining({ authorization: "Bearer jwt" }) })); fetcher.mockRestore(); });
  it("normalizes HTTP failures", async () => { const fetcher = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ message: "Sessão expirada" }), { status: 401 })); await expect(api("https://api.test", "/me", "jwt")).rejects.toMatchObject({ status: 401, message: "Sessão expirada" }); });
  it.each([403, 409, 500])("keeps HTTP status %s for interface feedback", async (status) => { vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ message: "falhou" }), { status })); await expect(api("https://api.test", "/x", "jwt")).rejects.toMatchObject({ status }); });
  it("normalizes a network failure", async () => { vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("network")); await expect(api("https://api.test", "/x", "jwt")).rejects.toThrow("network"); });
});
