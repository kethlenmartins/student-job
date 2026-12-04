import { describe, expect, it } from "vitest";
import { canVisit, homeFor } from "./access";
describe("workspace access", () => { it("routes each role to its permitted workspace", () => { expect(homeFor("operator")).toBe("/operacao"); expect(homeFor("analyst")).toBe("/inteligencia"); expect(homeFor("viewer")).toBe("/pesquisa"); expect(canVisit("viewer", "/operacao")).toBe(false); expect(canVisit("analyst", "/inteligencia")).toBe(true); }); });
