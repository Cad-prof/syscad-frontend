"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { DemoNotice, EmptyState, ErrorState, LoadingState } from "@/components/ui";
import type { DemoParcelle } from "@/lib/demo-data";
import { formatSurface } from "@/lib/format";
import { statutLabel } from "@/lib/constants";

const ParcelleMap = dynamic(() => import("@/components/ParcelleMap").then((m) => m.ParcelleMap), {
  ssr: false,
  loading: () => <LoadingState label="Chargement de la carte…" />,
});

interface Filters {
  reference: string;
  commune: string;
  statut: string;
  bbox: string;
}

interface ListResp {
  items: DemoParcelle[];
  total: number;
  page: number;
  size: number;
  demo?: boolean;
}

/**
 * Recherche / carte : filtres référence, commune, statut, bbox ;
 * résultats paginés ; liste et carte synchronisées ; sélection clavier
 * et pointeur ; panneau parcelle. La table expose les mêmes résultats
 * que la carte (alternative accessible, spec §4).
 */
export default function RecherchePage() {
  const [filters, setFilters] = useState<Filters>({ reference: "", commune: "", statut: "", bbox: "" });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [mapBbox, setMapBbox] = useState<{ minLon: number; minLat: number; maxLon: number; maxLat: number } | null>(null);

  const load = useCallback(async (f: Filters, p: number) => {
    setLoading(true);
    setError(null);
    try {
      const q = new URLSearchParams();
      if (f.reference.trim()) q.set("reference", f.reference.trim());
      if (f.commune.trim()) q.set("commune", f.commune.trim());
      if (f.statut.trim()) q.set("statut", f.statut.trim());
      if (f.bbox.trim()) q.set("bbox", f.bbox.trim());
      q.set("page", String(p));
      q.set("size", "20");
      const res = await api.get<ListResp>(`/api/v1/parcelles?${q.toString()}`);
      setData(res.data);
      setIsDemo(res.demo);
      if (res.data.items.length > 0 && !selectedId) setSelectedId(res.data.items[0].id);
    } catch (e) {
      setError(e);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    void load(filters, page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    void load(filters, 1);
  }

  function reset() {
    const empty = { reference: "", commune: "", statut: "", bbox: "" };
    setFilters(empty);
    setPage(1);
    void load(empty, 1);
  }

  function useMapBounds() {
    if (!mapBbox) return;
    const bbox = `${mapBbox.minLon},${mapBbox.minLat},${mapBbox.maxLon},${mapBbox.maxLat}`;
    const next = { ...filters, bbox };
    setFilters(next);
    setPage(1);
    void load(next, 1);
  }

  const items = data?.items ?? [];
  const selected = items.find((p) => p.id === selectedId) ?? null;

  return (
    <div>
      <h1 className="page-title">Recherche / carte</h1>
      <p className="page-intro">
        Recherchez des parcelles par référence, commune, statut ou zone géographique (bbox). La carte et la liste sont synchronisées :
        sélectionner une parcelle dans l&apos;une met à jour l&apos;autre. La table ci-dessous expose les mêmes résultats sans carte.
      </p>
      {isDemo ? <DemoNotice /> : null}

      <div className="grid grid--search">
        <section className="card" aria-labelledby="filtres">
          <h2 id="filtres">Filtres</h2>
          <form className="filters" onSubmit={submit}>
            <label>
              Référence
              <input
                value={filters.reference}
                onChange={(e) => setFilters({ ...filters, reference: e.target.value })}
                placeholder="Ex. DEMO-2026-0001"
                autoComplete="off"
              />
            </label>
            <label>
              Commune
              <input value={filters.commune} onChange={(e) => setFilters({ ...filters, commune: e.target.value })} placeholder="Ex. Pikine" autoComplete="off" />
            </label>
            <label>
              Statut
              <select value={filters.statut} onChange={(e) => setFilters({ ...filters, statut: e.target.value })}>
                <option value="">Tous les statuts</option>
                <option value="ACTIF">Actif</option>
                <option value="EN_COURS">En cours</option>
                <option value="EN_ATTENTE">En attente</option>
                <option value="VALIDE">Validé</option>
              </select>
            </label>
            <label>
              Zone géographique (bbox : minLon,minLat,maxLon,maxLat)
              <input value={filters.bbox} onChange={(e) => setFilters({ ...filters, bbox: e.target.value })} placeholder="-17.5,14.6,-17.2,14.9" inputMode="decimal" />
            </label>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <calcite-button kind="brand" type="submit">
                Rechercher
              </calcite-button>
              <calcite-button kind="neutral" onClick={reset}>
                Réinitialiser
              </calcite-button>
            </div>
            <calcite-button kind="neutral" onClick={useMapBounds} disabled={!mapBbox}>
              Utiliser l&apos;emprise visible de la carte
            </calcite-button>
            <p className="hint">Format bbox : quatre nombres décimaux séparés par des virgules. Les filtres sont conservés en cas d&apos;erreur.</p>
          </form>
        </section>

        <section className="card" aria-labelledby="resultats">
          <h2 id="resultats">Résultats {data ? `(${data.total} au total)` : ""}</h2>
          {loading ? (
            <LoadingState label="Recherche en cours…" />
          ) : error ? (
            <ErrorState error={error} onRetry={() => void load(filters, page)} />
          ) : items.length === 0 ? (
            <EmptyState title="Aucun résultat" description="Aucune parcelle ne correspond à ces filtres. Essayez d'élargir la recherche ou de réinitialiser les filtres." />
          ) : (
            <>
              <ParcelleMap parcelles={items} selectedId={selectedId} onSelect={setSelectedId} onBounds={setMapBbox} />
              <div style={{ overflowX: "auto", marginTop: "1rem" }}>
                <table className="data" aria-label="Liste des parcelles (alternative accessible à la carte)">
                  <thead>
                    <tr>
                      <th scope="col">Référence</th>
                      <th scope="col">Commune</th>
                      <th scope="col">Statut</th>
                      <th scope="col">Surface</th>
                      <th scope="col">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((p) => (
                      <tr
                        key={p.id}
                        aria-selected={p.id === selectedId}
                        onClick={() => setSelectedId(p.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedId(p.id);
                          }
                        }}
                        tabIndex={0}
                      >
                        <td>{p.reference}</td>
                        <td>{p.commune}</td>
                        <td>{statutLabel(p.statut)}</td>
                        <td>{formatSurface(p.surface)}</td>
                        <td>
                          <Link href={`/parcelles/${encodeURIComponent(p.id)}`} onClick={(e) => e.stopPropagation()}>
                            Ouvrir
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="pager">
                <calcite-button kind="neutral" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  Précédent
                </calcite-button>
                <span aria-live="polite">Page {data?.page ?? page}</span>
                <calcite-button kind="neutral" disabled={items.length < 20} onClick={() => setPage((p) => p + 1)}>
                  Suivant
                </calcite-button>
              </div>
            </>
          )}
        </section>
      </div>

      {selected ? (
        <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="selection" aria-live="polite">
          <h2 id="selection">Parcelle sélectionnée</h2>
          <dl className="kv">
            <dt>Référence</dt>
            <dd>{selected.reference}</dd>
            <dt>Commune</dt>
            <dd>{selected.commune}</dd>
            <dt>Statut</dt>
            <dd>{statutLabel(selected.statut)}</dd>
            <dt>Surface</dt>
            <dd>{formatSurface(selected.surface)}</dd>
          </dl>
          <p>
            <Link href={`/parcelles/${encodeURIComponent(selected.id)}`}>Ouvrir le détail de la parcelle</Link>
          </p>
          <p className="hint">Informations factuelles uniquement — aucune interprétation juridique.</p>
        </section>
      ) : null}
    </div>
  );
}
