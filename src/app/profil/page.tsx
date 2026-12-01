"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DemoNotice, ErrorState, LoadingState } from "@/components/ui";
import { ROLE_LABELS, type Role } from "@/lib/constants";
import { formatDate } from "@/lib/format";

interface SessionResp {
  authenticated: boolean;
  expired?: boolean;
  demo: boolean;
  name?: string | null;
  email?: string | null;
  sub?: string | null;
  roles: Role[];
  issuer?: string | null;
  audience?: string | null;
  expiresAt?: number | null;
}

/**
 * Profil / session : identité depuis la session OIDC, rôle(s) issus des
 * claims Keycloak, expiration et déconnexion. Le rôle n'est jamais présenté
 * comme une preuve d'autorisation durable. En démo : simulateur de rôle.
 */
export default function ProfilPage() {
  const router = useRouter();
  const [session, setSession] = useState<SessionResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [demoRole, setDemoRole] = useState<Role>("AGENT_CONTROLE");
  const [switching, setSwitching] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/session", { credentials: "same-origin" });
      const data = (await res.json()) as SessionResp;
      setSession(data);
      if (data.roles[0]) setDemoRole(data.roles[0]);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function switchDemoRole() {
    setSwitching(true);
    try {
      await fetch("/api/auth/demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role: demoRole }), credentials: "same-origin" });
      await load();
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    router.push("/connexion");
    router.refresh();
  }

  if (loading) return <LoadingState label="Chargement de la session…" />;
  if (error) return <ErrorState error={error} onRetry={load} />;
  if (!session?.authenticated) {
    return (
      <div>
        <h1 className="page-title">Profil / session</h1>
        <p>Vous n&apos;êtes pas connecté.</p>
        <calcite-button kind="brand" href="/connexion">
          Se connecter
        </calcite-button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="page-title">Profil / session</h1>
      <p className="page-intro">Identité et rôles issus de votre session. L&apos;autorisation définitive est toujours vérifiée par l&apos;API.</p>
      {session.demo ? <DemoNotice /> : null}

      <section className="card" aria-labelledby="identite">
        <h2 id="identite">Identité</h2>
        <dl className="kv">
          <dt>Nom</dt>
          <dd>{session.name ?? "—"}</dd>
          <dt>E-mail</dt>
          <dd>{session.email ?? "— (non exposé)"}</dd>
          <dt>Identifiant (sub)</dt>
          <dd>{session.sub ?? "—"}</dd>
          <dt>Émetteur (iss)</dt>
          <dd>{session.issuer ?? "—"}</dd>
          <dt>Audience (aud)</dt>
          <dd>{session.audience ?? "—"}</dd>
          <dt>Expiration</dt>
          <dd>{session.expiresAt ? formatDate(new Date(session.expiresAt).toISOString()) : session.demo ? "Session de démonstration (locale)" : "—"}</dd>
        </dl>
        <p className="hint">
          Les rôles ci-dessous proviennent des claims signées de Keycloak. Ils ne constituent pas une preuve d&apos;autorisation durable :
          chaque appel API est re-vérifié (signature, issuer, expiration, audience, rôle).
        </p>
      </section>

      <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="roles">
        <h2 id="roles">Rôle(s) actif(s)</h2>
        {session.roles.length ? (
          <ul>
            {session.roles.map((r) => (
              <li key={r}>
                {ROLE_LABELS[r]} <code>({r})</code>
              </li>
            ))}
          </ul>
        ) : (
          <p>Aucun rôle SysCad dans vos claims. Contactez votre administrateur.</p>
        )}
      </section>

      {session.demo ? (
        <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="simulateur">
          <h2 id="simulateur">Simulateur de rôle (démonstration uniquement)</h2>
          <p className="hint">Changez de rôle pour tester les parcours des cinq personas. Aucune valeur d&apos;autorisation réelle.</p>
          <div className="filters" style={{ maxWidth: 420 }}>
            <label>
              Rôle simulé
              <select value={demoRole} onChange={(e) => setDemoRole(e.target.value as Role)}>
                {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]} ({r})
                  </option>
                ))}
              </select>
            </label>
            <calcite-button kind="neutral" loading={switching} onClick={switchDemoRole}>
              Appliquer le rôle simulé
            </calcite-button>
          </div>
        </section>
      ) : null}

      <div style={{ marginTop: "1rem" }}>
        <calcite-button kind="danger" onClick={logout}>
          Se déconnecter
        </calcite-button>
      </div>
    </div>
  );
}
