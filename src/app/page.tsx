"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { DemoNotice, ErrorState, LoadingState } from "@/components/ui";
import { can, type Permission } from "@/lib/permissions";
import type { Role } from "@/lib/constants";
import { ROLE_LABELS } from "@/lib/constants";

interface Health {
  status: string;
  demoMode: boolean;
  apiReachable: boolean;
  checkedAt: string;
}

interface SessionResp {
  authenticated: boolean;
  demo: boolean;
  name?: string | null;
  roles: Role[];
  csrfToken?: string | null;
}

/**
 * Accueil : tâches récentes adaptées au rôle, accès rapides autorisés,
 * état du service, bannière démonstration. Aucun KPI inventé : seuls
 * les éléments réellement chargés sont affichés.
 */
export default function AccueilPage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [healthError, setHealthError] = useState<unknown>(null);
  const [session, setSession] = useState<SessionResp | null>(null);
  const [recent, setRecent] = useState<Array<{ id: string; reference: string; commune: string; statut: string }>>([]);
  const [recentError, setRecentError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setHealthError(null);
    setRecentError(null);
    try {
      const s = await api.get<SessionResp>("/api/auth/session");
      setSession(s.data);
      const h = await api.get<Health>("/api/health");
      setHealth(h.data);
      // Tâches récentes : on charge les parcelles visibles pour le rôle.
      // En cas d'erreur, on affiche l'état d'erreur sans KPI inventé.
      try {
        const p = await api.get<{ items: Array<{ id: string; reference: string; commune: string; statut: string }> }>("/api/v1/parcelles?page=1&size=5");
        setRecent(p.data.items ?? []);
      } catch (e) {
        setRecentError(e);
      }
    } catch (e) {
      setHealthError(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <LoadingState label="Chargement de l'accueil…" />;
  if (healthError && !health) return <ErrorState error={healthError} onRetry={load} title="Accueil indisponible" />;

  const roles = session?.roles ?? [];
  const quick: Array<{ href: string; label: string; desc: string; perm: Permission }> = [
    { href: "/recherche", label: "Rechercher une parcelle", desc: "Par référence, commune, statut ou zone géographique.", perm: "parcelles:rechercher" },
    { href: "/imports", label: "Suivre les imports", desc: "Progression, contrôles et décisions de validation.", perm: "imports:lire" },
    { href: "/recherche", label: "Explorer la carte", desc: "Couche de parcelles GeoJSON, liste synchronisée.", perm: "couches:lire" },
  ];

  return (
    <div>
      <h1 className="page-title">Accueil</h1>
      <p className="page-intro">
        Bonjour{session?.name ? ` ${session.name}` : ""}. Voici vos accès rapides pour le rôle actif :{" "}
        {roles.length ? roles.map((r) => ROLE_LABELS[r]).join(", ") : "aucun rôle"}.
      </p>
      {session?.demo ? <DemoNotice /> : null}

      <div className="grid grid--2" style={{ marginTop: "1rem" }}>
        <section className="card" aria-labelledby="acces-rapide">
          <h2 id="acces-rapide">Accès rapides</h2>
          <ul style={{ display: "grid", gap: "0.75rem", paddingLeft: "1.1rem" }}>
            {quick
              .filter((q) => can(roles, q.perm))
              .map((q) => (
                <li key={q.label}>
                  <Link href={q.href}>{q.label}</Link>
                  <div className="hint">{q.desc}</div>
                </li>
              ))}
          </ul>
          <p className="hint">Les accès non autorisés pour votre rôle sont masqués. L&apos;API reste l&apos;autorité finale.</p>
        </section>

        <section className="card" aria-labelledby="etat-service">
          <h2 id="etat-service">État du service</h2>
          {health ? (
            <dl className="kv">
              <dt>Application</dt>
              <dd>En ligne</dd>
              <dt>Gateway SysCad</dt>
              <dd>{health.apiReachable ? "Joignable" : "Non joignable (vérifiez que l'API est démarrée)"}</dd>
              <dt>Mode</dt>
              <dd>{health.demoMode ? "Démonstration (données fictives)" : "Réel"}</dd>
            </dl>
          ) : (
            <p>État inconnu.</p>
          )}
        </section>
      </div>

      <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="recentes">
        <h2 id="recentes">Parcelles récentes (visibles pour votre rôle)</h2>
        {recentError ? (
          <ErrorState error={recentError} onRetry={load} title="Liste indisponible" />
        ) : recent.length === 0 ? (
          <p>Aucune parcelle visible pour le moment.</p>
        ) : (
          <table className="data">
            <thead>
              <tr>
                <th scope="col">Référence</th>
                <th scope="col">Commune</th>
                <th scope="col">Statut</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((p) => (
                <tr key={p.id}>
                  <td>{p.reference}</td>
                  <td>{p.commune}</td>
                  <td>{p.statut}</td>
                  <td>
                    <Link href={`/parcelles/${encodeURIComponent(p.id)}`}>Ouvrir</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
