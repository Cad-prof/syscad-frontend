/**
 * Données de DÉMONSTRATION — 100 % fictives.
 * Toutes les références commencent par DEMO pour ne pas ressembler à des
 * données officielles. Elles ne constituent ni un titre, ni une décision,
 * ni une preuve de propriété. Voir bannière constante dans l'interface.
 *
 * Coordonnées : polygones fictifs autour de Pikine / Dakar (zone de test),
 * uniquement pour exercer l'affichage GeoJSON. Ne pas utiliser comme
 * référence cadastrale.
 */

export interface DemoParcelle {
  id: string;
  reference: string;
  commune: string;
  statut: string;
  surface: number | null;
  /** GeoJSON Polygon (fictif) */
  geometry: { type: "Polygon"; coordinates: number[][][] } | null;
  createdAt: string;
  updatedAt: string;
}

const base: Array<[string, string, string, number, number, number]> = [
  // [id, commune, statut, surface, centreLon, centreLat]
  ["demo-0001", "Pikine (démonstration)", "ACTIF", 312.5, -17.402, 14.755],
  ["demo-0002", "Pikine (démonstration)", "EN_COURS", 187.0, -17.398, 14.758],
  ["demo-0003", "Guédiawaye (démonstration)", "ACTIF", 540.25, -17.388, 14.762],
  ["demo-0004", "Dakar (démonstration)", "EN_ATTENTE", 95.0, -17.435, 14.695],
  ["demo-0005", "Rufisque (démonstration)", "ACTIF", 1024.0, -17.272, 14.718],
  ["demo-0006", "Pikine (démonstration)", "VALIDE", 420.75, -17.41, 14.748],
];

function square(lon: number, lat: number, size = 0.004): { type: "Polygon"; coordinates: number[][][] } {
  const h = size / 2;
  return {
    type: "Polygon",
    coordinates: [
      [
        [lon - h, lat - h],
        [lon + h, lat - h],
        [lon + h, lat + h],
        [lon - h, lat + h],
        [lon - h, lat - h],
      ],
    ],
  };
}

export const DEMO_PARCELLES: DemoParcelle[] = base.map(([id, commune, statut, surface, lon, lat], i) => ({
  id,
  reference: `DEMO-2026-${String(i + 1).padStart(4, "0")}`,
  commune,
  statut,
  surface,
  geometry: square(lon, lat),
  createdAt: "2026-11-0" + ((i % 9) + 1) + "T09:00:00Z",
  updatedAt: "2026-11-2" + (i % 9) + "T14:30:00Z",
}));

export function demoParcelleById(id: string): DemoParcelle | undefined {
  return DEMO_PARCELLES.find((p) => p.id === id || p.reference === id);
}

export function demoGeoJson() {
  return {
    type: "FeatureCollection",
    features: DEMO_PARCELLES.filter((p) => p.geometry).map((p) => ({
      type: "Feature",
      id: p.id,
      properties: { id: p.id, reference: p.reference, commune: p.commune, statut: p.statut, surface: p.surface },
      geometry: p.geometry,
    })),
  };
}

export const DEMO_HISTORIQUE = [
  { date: "2026-11-20T10:00:00Z", auteur: "DEMO", action: "Création (démonstration)", detail: "Parcelle fictive créée pour le prototype." },
  { date: "2026-11-21T11:15:00Z", auteur: "DEMO", action: "Mise à jour attributs", detail: "Surface corrigée (démonstration)." },
];

export const DEMO_DOSSIER = {
  id: "demo-dossier-0001",
  parcelleId: "demo-0001",
  statut: "EN_COURS",
  resume: "Dossier fictif de démonstration. Aucune valeur juridique.",
  updatedAt: "2026-11-22T14:30:00Z",
  etag: '"demo-etag-1"',
  historique: [
    { date: "2026-11-20T10:00:00Z", statut: "BROUILLON", auteur: "DEMO" },
    { date: "2026-11-22T14:30:00Z", statut: "EN_COURS", auteur: "DEMO" },
  ],
  pieces: [
    { id: "demo-piece-1", nom: "DEMO-plan-fictif.pdf", type: "plan", date: "2026-11-20T10:05:00Z", taille: 204800 },
    { id: "demo-piece-2", nom: "DEMO-note-fictive.txt", type: "note", date: "2026-11-21T09:00:00Z", taille: 4096 },
  ],
};

export const DEMO_DEMANDES = [
  { id: "demo-demande-1", parcelleId: "demo-0001", type: "EXTRAIT_PLAN", statut: "EN_COURS", createdAt: "2026-11-21T09:00:00Z", description: "Demande fictive d'extrait de plan (démonstration)." },
  { id: "demo-demande-2", parcelleId: "demo-0002", type: "REATTRIBUTION", statut: "EN_ATTENTE", createdAt: "2026-11-22T09:00:00Z", description: "Demande fictive de réattribution (démonstration)." },
];

export const DEMO_IMPORTS = [
  { id: "demo-import-1", nom: "DEMO-lot-fictif.geojson", statut: "EN_COURS", createdAt: "2026-11-22T08:00:00Z", nbTotal: 6, nbOk: 5, nbErreurs: 1, erreurs: ["DEMO-2026-0002 : géométrie fictive à vérifier (démonstration)."] },
  { id: "demo-import-2", nom: "DEMO-lot-fictif-2.geojson", statut: "VALIDE", createdAt: "2026-11-20T08:00:00Z", nbTotal: 3, nbOk: 3, nbErreurs: 0, erreurs: [] },
];
