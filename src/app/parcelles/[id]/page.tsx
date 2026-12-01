"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { DemoNotice, ErrorState, LoadingState } from "@/components/ui";
import type { DemoParcelle } from "@/lib/demo-data";
import { formatDate, formatSurface } from "@/lib/format";
import { statutLabel } from "@/lib/constants";
import { can } from "@/lib/permissions";
import type { Role } from "@/lib/constants";

/**
 * Détail parcelle : données essentielles, liens vers historique et dossier
 * si autorisés. États introuvable / erreur. Aucune interprétation juridique.
 */
export default function ParcelleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [parcelle, setParcelle] = useState<DemoParcelle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const s = await api.get<{ roles: Role[] }>("/api/auth/session");
      setRoles(s.data.roles ?? []);
      const res = await api.get<DemoParcelle>(`/api/v1/parcelles/${encodeURIComponent(id)}`);
      setParcelle(res.data);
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

  if (loading) return <LoadingState label="Chargement de la parcelle…" />;
  if (error) return <ErrorState error={error} onRetry={load} title="Parcelle indisponible" />;
  if (!parcelle) return <ErrorState error={{ status: 404 }} title="Parcelle introuvable" />;

  return (
    <div>
      <h1 className="page-title">Parcelle {parcelle.reference}</h1>
      <p className="page-intro">Données essentielles de la parcelle. Aucune interprétation juridique n&apos;est proposée.</p>
      {isDemo ? <DemoNotice /> : null}

      <section className="card" aria-labelledby="essentiel">
        <h2 id="essentiel">Données essentielles</h2>
        <dl className="kv">
          <dt>Référence</dt>
          <dd>{parcelle.reference}</dd>
          <dt>Commune</dt>
          <dd>{parcelle.commune}</dd>
          <dt>Statut</dt>
          <dd>{statutLabel(parcelle.statut)}</dd>
          <dt>Surface</dt>
          <dd>{formatSurface(parcelle.surface)}</dd>
          <dt>Créée le</dt>
          <dd>{formatDate(parcelle.createdAt)}</dd>
          <dt>Mise à jour le</dt>
          <dd>{formatDate(parcelle.updatedAt)}</dd>
        </dl>
      </section>

      <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="liens">
        <h2 id="liens">Liens</h2>
        <ul style={{ display: "grid", gap: "0.5rem", paddingLeft: "1.1rem" }}>
          {can(roles, "parcelles:historique") ? (
            <li>
              <Link href={`/parcelles/${encodeURIComponent(id)}/historique`}>Consulter l&apos;historique</Link>
            </li>
          ) : null}
          {can(roles, "dossiers:lire") ? (
            <li>
              <Link href={`/parcelles/${encodeURIComponent(id)}/dossier`}>Ouvrir le dossier</Link>
            </li>
          ) : null}
          {can(roles, "demandes:lire") ? (
            <li>
              <Link href={`/parcelles/${encodeURIComponent(id)}/demandes`}>Voir les demandes</Link>
            </li>
          ) : null}
        </ul>
        <p className="hint">Les liens non autorisés pour votre rôle sont masqués. L&apos;API reste l&apos;autorité finale.</p>
      </section>
    </div>
  );
}
