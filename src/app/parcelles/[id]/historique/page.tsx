"use client";

import { use, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { DemoNotice, EmptyState, ErrorState, LoadingState } from "@/components/ui";
import { formatDate } from "@/lib/format";

interface HistoItem {
  date: string;
  auteur?: string;
  action: string;
  detail?: string;
}

/** Historique d'une parcelle : GET /api/v1/parcelles/{id}/historique */
export default function HistoriquePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [items, setItems] = useState<HistoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [isDemo, setIsDemo] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ items: HistoItem[] }>(`/api/v1/parcelles/${encodeURIComponent(id)}/historique`);
      setItems(res.data.items ?? []);
      setIsDemo(res.demo);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    <div>
      <h1 className="page-title">Historique — parcelle {id}</h1>
      <p className="page-intro">Événements consignés pour cette parcelle, du plus récent au plus ancien.</p>
      {isDemo ? <DemoNotice /> : null}
      {loading ? (
        <LoadingState label="Chargement de l'historique…" />
      ) : error ? (
        <ErrorState error={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState title="Aucun événement" description="Aucun événement n'est consigné pour cette parcelle." />
      ) : (
        <section className="card">
          <table className="data">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Événement</th>
                <th scope="col">Détail</th>
              </tr>
            </thead>
            <tbody>
              {items.map((h, i) => (
                <tr key={i}>
                  <td>{formatDate(h.date)}</td>
                  <td>{h.action}</td>
                  <td>{h.detail ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
