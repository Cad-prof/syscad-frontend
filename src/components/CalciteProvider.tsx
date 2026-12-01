"use client";

import { useEffect } from "react";

/**
 * Enregistre les web components Calcite côté client uniquement.
 * Calcite Design System (@esri/calcite-components) est utilisé avant tout
 * composant maison (spec §3). Le chargement est dynamique pour ne pas
 * casser le SSR Next.js.
 */
export function CalciteProvider() {
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mod = await import("@esri/calcite-components/dist/loader");
        if (!cancelled && typeof mod.defineCustomElements === "function") {
          mod.defineCustomElements();
        }
      } catch {
        // Si Calcite ne charge pas (hors-ligne), l'interface reste lisible
        // grâce aux styles de repli dans globals.css.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}
