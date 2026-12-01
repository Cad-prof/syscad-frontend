import { describe, it, expect } from "vitest";
import { DEMO_PARCELLES, demoGeoJson, demoParcelleById } from "@/lib/demo-data";

describe("données de démonstration", () => {
  it("toutes les références sont étiquetées DEMO (jamais officielles)", () => {
    for (const p of DEMO_PARCELLES) {
      expect(p.reference.startsWith("DEMO-")).toBe(true);
    }
  });

  it("le GeoJSON contient les parcelles avec géométrie", () => {
    const fc = demoGeoJson();
    expect(fc.type).toBe("FeatureCollection");
    expect(fc.features.length).toBeGreaterThan(0);
    for (const f of fc.features) {
      expect(f.type).toBe("Feature");
      expect(f.geometry).not.toBeNull();
    }
  });

  it("demoParcelleById retrouve par id et par référence", () => {
    expect(demoParcelleById("demo-0001")?.reference).toBe("DEMO-2026-0001");
    expect(demoParcelleById("DEMO-2026-0002")?.id).toBe("demo-0002");
    expect(demoParcelleById("inexistant")).toBeUndefined();
  });
});
