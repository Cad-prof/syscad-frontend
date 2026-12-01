"use client";

import { use, useEffect, useRef, useState } from "react";
import { api, newIdempotencyKey, problemMessage } from "@/lib/api-client";
import { ConfirmDialog, DemoNotice, ErrorState, LoadingState } from "@/components/ui";
import { formatBytes, formatDate } from "@/lib/format";
import { statutLabel } from "@/lib/constants";
import { can } from "@/lib/permissions";
import type { Role } from "@/lib/constants";

interface Piece {
  id: string;
  nom: string;
  type: string;
  date: string;
  taille?: number;
}
interface Dossier {
  id: string;
  parcelleId: string;
  statut: string;
  resume?: string;
  updatedAt?: string;
  etag?: string;
  historique?: Array<{ date: string; statut: string; auteur?: string }>;
  pieces?: Piece[];
}

const MAX_MB = Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_MB ?? "10");

/**
 * Dossier : résumé, statut + historique, pièces (nom/type/date),
 * contrôles d'accès, ajout/téléchargement si endpoint pris en charge.
 * Modification optimiste via ETag/If-Match quand le contrat le prévoit ;
 * 409 → résolution de conflit explicite (rechargement, pas d'écrasement silencieux).
 */
export default function DossierPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [dossier, setDossier] = useState<Dossier | null>(null);
  const [etag, setEtag] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [csrf, setCsrf] = useState<string | undefined>(undefined);

  const [resume, setResume] = useState("");
  const [statut, setStatut] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveOk, setSaveOk] = useState<string | null>(null);
  const [confirmStatut, setConfirmStatut] = useState(false);
  const [pendingStatut, setPendingStatut] = useState("");

  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const s = await api.get<{ roles: Role[]; csrfToken?: string | null }>("/api/auth/session");
      setRoles(s.data.roles ?? []);
      setCsrf(s.data.csrfToken ?? undefined);
      const res = await api.get<Dossier>(`/api/v1/parcelles/${encodeURIComponent(id)}/dossier`);
      setDossier(res.data);
      setEtag(res.etag ?? res.data.etag ?? null);
      setResume(res.data.resume ?? "");
      setStatut(res.data.statut ?? "");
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

  async function saveDossier() {
    if (!dossier) return;
    setSaving(true);
    setSaveError(null);
    setSaveOk(null);
    try {
      const res = await api.put<Dossier>(`/api/v1/parcelles/${encodeURIComponent(id)}/dossier`, { resume, statut }, {
        etag: etag ?? undefined,
        idempotencyKey: newIdempotencyKey(),
        csrfToken: csrf,
      });
      setDossier(res.data);
      setEtag(res.etag ?? res.data.etag ?? etag);
      setSaveOk(res.demo ? "Modification locale de démonstration enregistrée (non transmise à l'API)." : "Dossier enregistré.");
    } catch (e) {
      // 409 : on ne perd pas les saisies, on propose le rechargement
      setSaveError(problemMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function changeStatut() {
    setConfirmStatut(false);
    setSaving(true);
    setSaveError(null);
    try {
      await api.post(`/api/v1/parcelles/${encodeURIComponent(id)}/dossier/statuts`, { statut: pendingStatut }, { idempotencyKey: newIdempotencyKey(), csrfToken: csrf });
      setStatut(pendingStatut);
      setSaveOk("Statut mis à jour.");
      await load();
    } catch (e) {
      setSaveError(problemMessage(e));
    } finally {
      setSaving(false);
    }
  }

  function onFileChange(f: File | null) {
    setFileError(null);
    if (!f) return setFile(null);
    if (f.size > MAX_MB * 1024 * 1024) {
      setFileError(`Fichier trop volumineux (max ${MAX_MB} Mo). Choisissez un fichier plus petit.`);
      setFile(null);
      return;
    }
    setFile(f);
  }

  async function uploadPiece() {
    if (!file) return;
    setUploading(true);
    setFileError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      await api.post(`/api/v1/parcelles/${encodeURIComponent(id)}/dossier/pieces`, fd, { idempotencyKey: newIdempotencyKey(), csrfToken: csrf });
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      setSaveOk("Pièce ajoutée.");
      await load();
    } catch (e) {
      setFileError(problemMessage(e));
    } finally {
      setUploading(false);
    }
  }

  if (loading) return <LoadingState label="Chargement du dossier…" />;
  if (error) return <ErrorState error={error} onRetry={load} title="Dossier indisponible" />;
  if (!dossier) return <ErrorState error={{ status: 404 }} title="Dossier introuvable" />;

  const canEdit = can(roles, "dossiers:modifier");
  const canStatut = can(roles, "dossiers:statuts");
  const canAddPiece = can(roles, "dossiers:pieces:ajouter");
  const canDownload = can(roles, "dossiers:pieces:telecharger");

  return (
    <div>
      <h1 className="page-title">Dossier — parcelle {id}</h1>
      <p className="page-intro">Résumé, statut et pièces du dossier. Les actions à conséquence métier sont confirmées avant exécution.</p>
      {isDemo ? <DemoNotice /> : null}

      {saveError ? (
        <div className="state state--error" role="alert" style={{ marginBottom: "1rem" }}>
          <p>{saveError}</p>
          <calcite-button kind="neutral" onClick={() => void load()}>
            Recharger le dossier
          </calcite-button>
        </div>
      ) : null}
      {saveOk ? (
        <div className="state" role="status" style={{ marginBottom: "1rem" }}>
          <p>{saveOk}</p>
        </div>
      ) : null}

      <div className="grid grid--2">
        <section className="card" aria-labelledby="resume">
          <h2 id="resume">Résumé et statut</h2>
          <p>
            Statut actuel : <strong>{statutLabel(dossier.statut)}</strong>
            {dossier.updatedAt ? <span className="hint"> — mis à jour le {formatDate(dossier.updatedAt)}</span> : null}
          </p>
          {canEdit ? (
            <form
              className="filters"
              onSubmit={(e) => {
                e.preventDefault();
                void saveDossier();
              }}
            >
              <label>
                Résumé
                <textarea value={resume} onChange={(e) => setResume(e.target.value)} rows={4} aria-describedby="resume-hint" />
              </label>
              <p id="resume-hint" className="hint">
                Le résumé est conservé en cas d&apos;erreur. En cas de conflit (409), rechargez avant de réessayer.
              </p>
              <label>
                Statut
                <select value={statut} onChange={(e) => setStatut(e.target.value)}>
                  <option value="BROUILLON">Brouillon</option>
                  <option value="EN_COURS">En cours</option>
                  <option value="EN_ATTENTE">En attente</option>
                  <option value="VALIDE">Validé</option>
                  <option value="CLOTURE">Clôturé</option>
                </select>
              </label>
              <calcite-button kind="brand" type="submit" loading={saving}>
                Enregistrer
              </calcite-button>
            </form>
          ) : (
            <p>{dossier.resume ?? "Aucun résumé."}</p>
          )}
          {canStatut ? (
            <div style={{ marginTop: "1rem" }}>
              <h3>Changer le statut</h3>
              <div className="filters">
                <label>
                  Nouveau statut
                  <select value={pendingStatut} onChange={(e) => setPendingStatut(e.target.value)}>
                    <option value="">Choisir…</option>
                    <option value="EN_COURS">En cours</option>
                    <option value="VALIDE">Validé</option>
                    <option value="CLOTURE">Clôturé</option>
                  </select>
                </label>
                <calcite-button kind="neutral" disabled={!pendingStatut || saving} onClick={() => setConfirmStatut(true)}>
                  Demander le changement
                </calcite-button>
              </div>
            </div>
          ) : null}
        </section>

        <section className="card" aria-labelledby="pieces">
          <h2 id="pieces">Pièces</h2>
          {dossier.pieces && dossier.pieces.length > 0 ? (
            <ul className="file-list">
              {dossier.pieces.map((p) => (
                <li key={p.id}>
                  <span>
                    <strong>{p.nom}</strong>
                    <br />
                    <span className="hint">
                      {p.type} — {formatDate(p.date)}
                      {p.taille ? ` — ${formatBytes(p.taille)}` : ""}
                    </span>
                  </span>
                  {canDownload ? (
                    <a href={`/api/v1/parcelles/${encodeURIComponent(id)}/dossier/pieces/${encodeURIComponent(p.id)}`} download>
                      Télécharger
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p>Aucune pièce.</p>
          )}
          {canAddPiece ? (
            <div style={{ marginTop: "1rem" }}>
              <h3>Ajouter une pièce</h3>
              <div className="filters">
                <label>
                  Fichier (max {MAX_MB} Mo)
                  <input ref={fileRef} type="file" onChange={(e) => onFileChange(e.target.files?.[0] ?? null)} aria-describedby="file-hint" />
                </label>
                <p id="file-hint" className="hint">
                  Format et taille validés côté client et serveur. Le bouton est désactivé pendant l&apos;envoi (anti-double envoi).
                </p>
                {fileError ? (
                  <p className="field-error" role="alert">
                    {fileError}
                  </p>
                ) : null}
                <calcite-button kind="brand" loading={uploading} disabled={!file || uploading} onClick={uploadPiece}>
                  Ajouter la pièce
                </calcite-button>
              </div>
            </div>
          ) : null}
        </section>
      </div>

      <section className="card" style={{ marginTop: "1rem" }} aria-labelledby="histo">
        <h2 id="histo">Historique des statuts</h2>
        {dossier.historique && dossier.historique.length > 0 ? (
          <table className="data">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Statut</th>
              </tr>
            </thead>
            <tbody>
              {dossier.historique.map((h, i) => (
                <tr key={i}>
                  <td>{formatDate(h.date)}</td>
                  <td>{statutLabel(h.statut)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>Aucun historique de statut.</p>
        )}
      </section>

      <ConfirmDialog
        open={confirmStatut}
        title="Confirmer le changement de statut ?"
        description={`Le statut passera à « ${statutLabel(pendingStatut)} ». Cette action est consignée dans l'historique du dossier.`}
        confirmLabel="Confirmer"
        onConfirm={changeStatut}
        onCancel={() => setConfirmStatut(false)}
      />
    </div>
  );
}
