"use client";

import { use, useEffect, useState } from "react";
import { api, newIdempotencyKey, problemMessage } from "@/lib/api-client";
import { ConfirmDialog, DemoNotice, EmptyState, ErrorState, LoadingState } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { statutLabel } from "@/lib/constants";
import { can } from "@/lib/permissions";
import type { Role } from "@/lib/constants";

interface Demande {
  id: string;
  parcelleId?: string;
  type: string;
  statut: string;
  createdAt: string;
  description?: string;
}

/**
 * Demandes d'une parcelle : liste + formulaires extrait / réattribution
 * uniquement pour les rôles habilités. Validation, suivi, erreurs métier.
 * Les transitions sont masquées si le droit est incertain (Q6).
 */
export default function DemandesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [items, setItems] = useState<Demande[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [csrf, setCsrf] = useState<string | undefined>(undefined);

  const [type, setType] = useState<"EXTRAIT_PLAN" | "REATTRIBUTION">("EXTRAIT_PLAN");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [formOk, setFormOk] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [confirmReattribution, setConfirmReattribution] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const s = await api.get<{ roles: Role[]; csrfToken?: string | null }>("/api/auth/session");
      setRoles(s.data.roles ?? []);
      setCsrf(s.data.csrfToken ?? undefined);
      const res = await api.get<{ items: Demande[] }>(`/api/v1/parcelles/${encodeURIComponent(id)}/demandes`);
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

  async function create() {
    setFormError(null);
    setFormOk(null);
    if (!description.trim()) {
      setFormError("La description est requise.");
      return;
    }
    if (type === "REATTRIBUTION") {
      setConfirmReattribution(true);
      return;
    }
    await doCreate();
  }

  async function doCreate() {
    setConfirmReattribution(false);
    setCreating(true);
    try {
      const path = type === "EXTRAIT_PLAN" ? "extrait-plan" : "reattribution";
      await api.post(`/api/v1/parcelles/${encodeURIComponent(id)}/demandes/${path}`, { description: description.trim() }, { idempotencyKey: newIdempotencyKey(), csrfToken: csrf });
      setDescription("");
      setFormOk(isDemo ? "Demande locale de démonstration créée (non transmise à l'API)." : "Demande créée.");
      await load();
    } catch (e) {
      setFormError(problemMessage(e));
    } finally {
      setCreating(false);
    }
  }

  const canExtrait = can(roles, "demandes:extrait");
  const canReattribution = can(roles, "demandes:reattribution");

  return (
    <div>
      <h1 className="page-title">Demandes — parcelle {id}</h1>
      <p className="page-intro">Suivez vos demandes visibles pour cette parcelle. Les formulaires sont affichés uniquement pour les rôles habilités.</p>
      {isDemo ? <DemoNotice /> : null}

      {loading ? (
        <LoadingState label="Chargement des demandes…" />
      ) : error ? (
        <ErrorState error={error} onRetry={load} />
      ) : (
        <>
          <section className="card" aria-labelledby="liste">
            <h2 id="liste">Demandes visibles</h2>
            {items.length === 0 ? (
              <EmptyState title="Aucune demande" description="Aucune demande n'est visible pour cette parcelle." />
            ) : (
              <table className="data">
                <thead>
                  <tr>
                    <th scope="col">Type</th>
                    <th scope="col">Statut</th>
                    <th scope="col">Créée le</th>
                    <th scope="col">Description</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((d) => (
                    <tr key={d.id}>
                      <td>{d.type === "EXTRAIT_PLAN" ? "Extrait de plan" : d.type === "REATTRIBUTION" ? "Réattribution" : d.type}</td>
                      <td>{statutLabel(d.statut)}</td>
                      <td>{formatDate(d.createdAt)}</td>
                      <td>{d.description ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="hint">En tant qu&apos;utilisateur autorisé, seules vos propres demandes sont renvoyées par l&apos;API. Vos données de contact restent privées et ne sont jamais affichées ici.</p>
          </section>

          {canExtrait || canReattribution ? (
            <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="nouvelle">
              <h2 id="nouvelle">Nouvelle demande</h2>
              {formError ? (
                <p className="field-error" role="alert">
                  {formError}
                </p>
              ) : null}
              {formOk ? (
                <p role="status">{formOk}</p>
              ) : null}
              <form
                className="filters"
                onSubmit={(e) => {
                  e.preventDefault();
                  void create();
                }}
              >
                <label>
                  Type de demande
                  <select value={type} onChange={(e) => setType(e.target.value as "EXTRAIT_PLAN" | "REATTRIBUTION")}>
                    {canExtrait ? <option value="EXTRAIT_PLAN">Extrait de plan</option> : null}
                    {canReattribution ? <option value="REATTRIBUTION">Réattribution</option> : null}
                  </select>
                </label>
                <label>
                  Description
                  <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} aria-describedby="desc-hint" />
                </label>
                <p id="desc-hint" className="hint">
                  La description est conservée en cas d&apos;erreur. Le bouton est désactivé pendant l&apos;envoi (anti-double envoi).
                </p>
                <calcite-button kind="brand" type="submit" loading={creating}>
                  Créer la demande
                </calcite-button>
              </form>
            </section>
          ) : (
            <p className="hint" style={{ marginTop: "1rem" }}>
              La création de demande n&apos;est pas autorisée pour votre rôle (ou le droit est à confirmer — voir matrice des permissions).
            </p>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmReattribution}
        title="Confirmer la demande de réattribution ?"
        description="Une réattribution a des conséquences métier. Confirmez-vous la création de cette demande ?"
        confirmLabel="Confirmer"
        onConfirm={doCreate}
        onCancel={() => setConfirmReattribution(false)}
      />
    </div>
  );
}
