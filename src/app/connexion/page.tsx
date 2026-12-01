"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ROLE_LABELS, type Role } from "@/lib/constants";

const ERROR_LABELS: Record<string, string> = {
  session_expiree: "Votre session a expiré. Veuillez vous reconnecter.",
  keycloak_injoignable: "Le service d'authentification (Keycloak) est injoignable. Vérifiez qu'il est démarré, ou entrez en mode démonstration.",
  connexion_refusee: "La connexion a été refusée. Veuillez réessayer.",
  etat_invalide: "La demande de connexion est invalide (état OIDC). Veuillez recommencer.",
  echange_token_echec: "L'échange de tokens a échoué. Veuillez réessayer.",
};

function ConnexionInner() {
  const params = useSearchParams();
  const router = useRouter();
  const error = params.get("error");
  const next = params.get("next") ?? "/";
  const [demoRole, setDemoRole] = useState<Role>("AGENT_CONTROLE");
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  async function enterDemo() {
    setDemoBusy(true);
    setDemoError(null);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: demoRole }),
        credentials: "same-origin",
      });
      if (!res.ok) throw new Error("Entrée en démonstration impossible.");
      router.push(next.startsWith("/") ? next : "/");
      router.refresh();
    } catch {
      setDemoError("Entrée en démonstration impossible. Réessayez.");
      setDemoBusy(false);
    }
  }

  return (
    <main id="contenu">
      <div className="card">
        <h1 className="page-title">SysCad</h1>
        <p className="page-intro">
          Consultation cadastrale et gestion administrative des dossiers de parcelles au Sénégal. Connectez-vous avec votre compte
          institutionnel pour rechercher des parcelles, consulter leur historique et suivre vos dossiers et demandes.
        </p>
        <p className="hint">
          Aucun mot de passe n&apos;est collecté ici : la connexion est déléguée à Keycloak (OpenID Connect, Authorization Code + PKCE).
          Vos tokens restent côté serveur (cookie HttpOnly) et ne sont jamais stockés dans le navigateur.
        </p>

        {error ? (
          <div role="alert" className="state state--error" style={{ margin: "1rem 0" }}>
            <p>{ERROR_LABELS[error] ?? "Une erreur est survenue lors de la connexion."}</p>
          </div>
        ) : null}

        <div style={{ display: "grid", gap: "0.75rem", marginTop: "1rem" }}>
          <calcite-button kind="brand" scale="l" href={`/api/auth/login?next=${encodeURIComponent(next)}`}>
            Se connecter
          </calcite-button>
          <p>
            <a href="/aide">Besoin d&apos;aide ? Consulter l&apos;aide et l&apos;accessibilité</a>
          </p>
        </div>

        <hr style={{ margin: "1.5rem 0", border: "none", borderTop: "1px solid var(--syscad-border)" }} />

        <h2>Mode démonstration (sans backend)</h2>
        <p className="hint">
          Pour tester l&apos;interface sans Keycloak ni API, entrez en démonstration avec un rôle simulé. Les données sont fictives
          (étiquetées DEMO) et le rôle simulé n&apos;a aucune valeur d&apos;autorisation réelle.
        </p>
        <div className="filters" style={{ maxWidth: 420 }}>
          <label>
            Rôle simulé
            <select value={demoRole} onChange={(e) => setDemoRole(e.target.value as Role)} aria-label="Rôle simulé pour la démonstration">
              {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]} ({r})
                </option>
              ))}
            </select>
          </label>
          {demoError ? (
            <p className="field-error" role="alert">
              {demoError}
            </p>
          ) : null}
          <calcite-button kind="neutral" loading={demoBusy} onClick={enterDemo}>
            Entrer en démonstration
          </calcite-button>
        </div>
      </div>
    </main>
  );
}

export default function ConnexionPage() {
  return (
    <Suspense fallback={<p>Chargement…</p>}>
      <ConnexionInner />
    </Suspense>
  );
}
