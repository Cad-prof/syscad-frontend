import { describe, it, expect } from "vitest";
import { ApiError, problemMessage } from "@/lib/api-client";

describe("problemMessage — mapping des statuts", () => {
  it("401 → session expirée", () => {
    const e = new ApiError(401, "x", { title: "Unauthorized", status: 401 });
    expect(problemMessage(e)).toContain("Session expirée");
  });
  it("403 → accès refusé", () => {
    expect(problemMessage(new ApiError(403, "x", null))).toContain("Accès refusé");
  });
  it("404 → introuvable", () => {
    expect(problemMessage(new ApiError(404, "x", null))).toContain("introuvable");
  });
  it("409 → conflit ETag", () => {
    expect(problemMessage(new ApiError(409, "x", null))).toContain("Conflit");
  });
  it("413 → taille", () => {
    expect(problemMessage(new ApiError(413, "x", null))).toContain("trop volumineux");
  });
  it("429 → délai de reprise", () => {
    const e = new ApiError(429, "x", null, { retryAfter: "30" });
    expect(problemMessage(e)).toContain("30");
  });
  it("5xx → réessayable, saisies conservées", () => {
    expect(problemMessage(new ApiError(502, "x", null))).toContain("saisies sont conservées");
  });
  it("TypeError (réseau) → message réseau", () => {
    expect(problemMessage(new TypeError("fetch failed"))).toContain("Réseau");
  });
  it("detail Problem Details prioritaire pour les autres statuts", () => {
    const e = new ApiError(422, "x", { title: "T", detail: "Règle métier violée", status: 422 });
    expect(problemMessage(e)).toBe("Règle métier violée");
  });
});
