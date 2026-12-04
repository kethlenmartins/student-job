import { beforeEach, describe, expect, it } from "vitest";
import { clearSession, readSession, saveSession } from "./session";
describe("stored session", () => { beforeEach(() => clearSession()); it("persists and clears only the auth session", () => { saveSession({ access_token: "token", email: "person@example.test" }); expect(readSession()).toEqual({ access_token: "token", email: "person@example.test" }); clearSession(); expect(readSession()).toBeNull(); }); it("ignores malformed storage", () => { localStorage.setItem("student-job-v4-session", "{"); expect(readSession()).toBeNull(); }); });
