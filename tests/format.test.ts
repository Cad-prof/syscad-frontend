import { describe, it, expect } from "vitest";
import { formatBytes, formatDate, formatNumber, formatSurface } from "@/lib/format";
import { statutLabel } from "@/lib/constants";

describe("formatage fr-FR", () => {
  it("formatSurface affiche m² ou tiret", () => {
    expect(formatSurface(312.5)).toContain("m²");
    expect(formatSurface(null)).toBe("—");
    expect(formatSurface(undefined)).toBe("—");
  });

  it("formatDate gère null et dates invalides", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate("2026-11-20T10:00:00Z")).not.toBe("—");
    expect(formatDate("pas-une-date")).toBe("pas-une-date");
  });

  it("formatNumber et formatBytes", () => {
    expect(formatNumber(1000)).toContain("1");
    expect(formatBytes(512)).toBe("512 o");
    expect(formatBytes(null)).toBe("—");
  });

  it("statutLabel mappe les statuts connus et conserve les inconnus", () => {
    expect(statutLabel("ACTIF")).toBe("Actif");
    expect(statutLabel("VALIDE")).toBe("Validé");
    expect(statutLabel("CUSTOM")).toBe("CUSTOM");
    expect(statutLabel(null)).toBe("Non renseigné");
  });
});
