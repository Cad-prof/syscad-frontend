"use client";

import { use, useEffect, useState } from "react";
import { api, newIdempotencyKey, problemMessage } from "@/lib/api-client";
import { ConfirmDialog, DemoNotice, ErrorState, LoadingState } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { statutLabel } from "@/lib/constants";
import { can } from "@/lib/permissions";
import type { Role } from "@/lib/constants";

interface ImportDetail {
  id: string;
  nom: string;
  statut: string;
  createdAt: string;
  nbTotal?: number;
  nbOk?: number;
  nbErreurs?: number;
  erreurs?: string[];
}

/**
 * Détail d'un import : résultats de contrôles, décision de validation/rejet
 * seulement pour les rôles habilités (AUTORITE_VALIDATION, et ADMIN si le
 * contrat le confirme — voir Q9). Confirmation descriptive avant décision.
 */
export default function ImportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [imp, setImp] = useState<ImportDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [csrf, setCsrf] = useState<string | undefined>(undefined);
  const [decision, setDecision] = useState<"VALIDE" | "REJETE" | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [msgError, setMsgError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const s = await api.get<{ roles: Role[]; csrfToken?: string | null }>("/api/auth/session");
      setRoles(s.data.roles ?? []);
      setCsrf(s.data.csrfToken ?? undefined);
      const res = await api.get<ImportDetail>(`/api/v1/imports/${encodeURIComponent(id)}`);
      setImp(res.data);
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

  async function decide() {
    if (!decision) return;
    setDecision(null);
    setBusy(true);
    setMsg(null);
    setMsgError(null);
    try {
      await api.post(`/api/v1/imports/${encodeURIComponent(id)}/validation`, { decision }, { idempotencyKey: newIdempotencyKey(), csrfToken: csrf });
      setMsg(isDemo ? `Décision locale de démonstration : ${decision === "VALIDE" ? "validé" : "rejeté"} (non transmise à l'API).` : `Import ${decision === "VALIDE" ? "validé" : "rejeté"}.`);
      await load();
    } catch (e) {
      setMsgError(problemMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <LoadingState label="Chargement de l'import…" />;
  if (error) return <ErrorState error={error} onRetry={load} />;
  if (!imp) return <ErrorState error={{ status: 404 }} />;

  const canValidate = can(roles, "imports:valider");

  return (
    <div>
      <h1 className="page-title">Import {imp.nom}</h1>
      <p className="page-intro">Résultats des contrôles et décision de validation.</p>
      {isDemo ? <DemoNotice /> : null}
      {msg ? <p role="status">{msg}</p> : null}
      {msgError ? (
        <p className="field-error" role="alert">
          {msgError}
        </p>
      ) : null}

      <section className="card" aria-labelledby="resultats">
        <h2 id="resultats">Résultats des contrôles</h2>
        <dl className="kv">
          <dt>Statut</dt>
          <dd>{statutLabel(imp.statut)}</dd>
          <dt>Créé le</dt>
          <dd>{formatDate(imp.createdAt)}</dd>
          <dt>Total</dt>
          <dd>{imp.nbTotal ?? "—"}</dd>
          <dt>OK</dt>
          <dd>{imp.nbOk ?? "—"}</dd>
          <dt>Erreurs</dt>
          <dd>{imp.nbErreurs ?? "—"}</dd>
        </dl>
        {imp.erreurs && imp.erreurs.length > 0 ? (
          <div style={{ marginTop: "1rem" }}>
            <h3>Anomalies documentées</h3>
            <ul>
              {imp.erreurs.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {canValidate ? (
        <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="decision">
          <h2 id="decision">Décision de validation</h2>
          <p className="hint">La validation ou le rejet est une action à conséquence métier : elle est confirmée avant exécution et protégée contre les doubles envois.</p>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <calcite-button kind="brand" loading={busy} disabled={busy} onClick={() => setDecision("VALIDE")}>
              Valider le lot
            </calcite-button>
            <calcite-button kind="danger" loading={busy} disabled={busy} onClick={() => setDecision("REJETE")}>
              Rejeter le lot
            </calcite-button>
          </div>
        </section>
      ) : (
        <p className="hint" style={{ marginTop: "1rem" }}>
          La décision de validation n&apos;est pas autorisée pour votre rôle.
        </p>
      )}

      <ConfirmDialog
        open={decision !== null}
        title={decision === "VALIDE" ? "Valider ce lot ?" : "Rejeter ce lot ?"}
        description={
          decision === "VALIDE"
            ? "Le lot sera marqué validé. Cette décision est consignée et ne peut pas être annulée depuis cette interface."
            : "Le lot sera marqué rejeté. Les anomalies restent documentées pour correction."
        }
        confirmLabel={decision === "VALIDE" ? "Valider" : "Rejeter"}
        onConfirm={decide}
        onCancel={() => setDecision(null)}
      />
    </div>
  );
}
