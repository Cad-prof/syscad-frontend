"use client";

import { useEffect, useRef, useState } from "react";
import type { DemoParcelle } from "@/lib/demo-data";

/**
 * Carte Leaflet — chargée UNIQUEMENT côté client (dynamic ssr:false côté page).
 * Fond neutre par défaut : AUCUN appel à un fournisseur de tuiles tant que
 * NEXT_PUBLIC_MAP_TILE_URL n'est pas explicitement configuré et autorisé.
 * La liste/table accessible expose les mêmes résultats (voir page recherche).
 */

interface Props {
  parcelles: DemoParcelle[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onBounds?: (bbox: { minLon: number; minLat: number; maxLon: number; maxLat: number }) => void;
}

export function ParcelleMap({ parcelles, selectedId, onSelect, onBounds }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<unknown>(null);
  const layerRef = useRef<unknown>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tileUrl = process.env.NEXT_PUBLIC_MAP_TILE_URL ?? "";
  const attribution = process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ?? "";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const L = await import("leaflet");
        await import("leaflet/dist/leaflet.css");
        if (cancelled || !ref.current) return;
        // Centre par défaut : zone de démonstration (Pikine/Dakar fictif)
        const map = L.map(ref.current, { center: [14.73, -17.36], zoom: 11, attributionControl: true });
        mapRef.current = map;
        if (tileUrl) {
          L.tileLayer(tileUrl, { attribution: attribution || "Fond de carte configuré" }).addTo(map);
        } else {
          // Fond neutre : pas de tuiles, juste le fond Leaflet + géométries.
          // Attribution explicite demandée par la spec.
          const neutral = L.rectangle(
            [
              [14.55, -17.6],
              [14.95, -17.1],
            ],
            { color: "#cbd5e1", weight: 1, fillColor: "#e2e8f0", fillOpacity: 0.4 }
          );
          neutral.addTo(map);
          L.control.attribution({ prefix: "Fond neutre (démonstration) — aucune tuile externe" }).addTo(map);
        }
        if (onBounds) {
          map.on("moveend", () => {
            const b = map.getBounds();
            onBounds({ minLon: b.getWest(), minLat: b.getSouth(), maxLon: b.getEast(), maxLat: b.getNorth() });
          });
        }
        setReady(true);
      } catch {
        if (!cancelled) setError("La carte n'a pas pu être chargée. Utilisez la liste ci-dessous : elle expose les mêmes résultats.");
      }
    })();
    return () => {
      cancelled = true;
      try {
        const m = mapRef.current as { remove?: () => void } | null;
        m?.remove?.();
      } catch {
        /* ignore */
      }
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready || !mapRef.current) return;
    (async () => {
      const L = await import("leaflet");
      const map = mapRef.current as ReturnType<typeof L.map>;
      const prev = layerRef.current as ReturnType<typeof L.geoJSON> | null;
      if (prev) prev.removeFrom(map);
      const fc = {
        type: "FeatureCollection",
        features: parcelles
          .filter((p) => p.geometry)
          .map((p) => ({
            type: "Feature",
            id: p.id,
            properties: { id: p.id, reference: p.reference, commune: p.commune, statut: p.statut, surface: p.surface },
            geometry: p.geometry,
          })),
      } as unknown as GeoJSON.FeatureCollection;
      const layer = L.geoJSON(fc, {
        style: (feature) => {
          const id = (feature?.properties as { id?: string } | undefined)?.id;
          const selected = id === selectedId;
          return { color: selected ? "#b91c1c" : "#1d4ed8", weight: selected ? 3 : 2, fillColor: selected ? "#fca5a5" : "#93c5fd", fillOpacity: 0.45 };
        },
        onEachFeature: (feature, lyr) => {
          const props = feature.properties as { id: string; reference: string; commune: string; statut: string; surface: number | null };
          lyr.bindPopup(`<strong>${props.reference}</strong><br/>${props.commune}<br/>Statut : ${props.statut}<br/>Surface : ${props.surface ?? "—"} m²<br/><em>Données de démonstration</em>`);
          lyr.on("click", () => onSelect(props.id));
          lyr.on("keydown", (e: { originalEvent?: KeyboardEvent }) => {
            if (e.originalEvent?.key === "Enter" || e.originalEvent?.key === " ") onSelect(props.id);
          });
        },
      });
      layer.addTo(map);
      layerRef.current = layer;
      try {
        map.fitBounds(layer.getBounds(), { padding: [16, 16] });
      } catch {
        /* pas de géométrie */
      }
    })();
  }, [parcelles, selectedId, ready, onSelect]);

  if (error) {
    return (
      <div className="map-fallback" role="alert">
        <p>{error}</p>
      </div>
    );
  }
  return (
    <div>
      <div ref={ref} className="leaflet-map" role="application" aria-label="Carte des parcelles de démonstration. La liste ci-dessous expose les mêmes résultats." tabIndex={0} />
      <p className="hint">
        {tileUrl ? "Fond de carte : source configurée." : "Fond neutre — aucune tuile externe chargée. Sélectionnez une parcelle sur la carte ou dans la liste."} Données de démonstration.
      </p>
    </div>
  );
}
