"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api, newIdempotencyKey, problemMessage } from "@/lib/api-client";
import { DemoNotice, EmptyState, ErrorState, LoadingState } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { statutLabel } from "@/lib/constants";
import { can } from "@/lib/permissions";
import type { Role } from "@/lib/constants";

interface ImportItem {
  id: string;
  nom: string;
  statut: string;
  createdAt: string;
  nbTotal?: number;
  nbOk?: number;
  nbErreurs?: number;
}

const MAX_MB = Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_MB ?? "10");

/**
 * Imports : sélection de fichier, progression, résultats de contrôles,
 * décisions de validation/rejet seulement pour les rôles habilités.
 * Limites de traitement signalées fidèlement ; protection anti-double
 * soumission (bouton désactivé + clé d'idempotence).
 *
 * Note contrat : le format exact d'upload est à confirmer via
 * GET /docs/traitement.json (page Contrats API). Le formulaire ci-dessous
 * envoie un multipart `file` vers POST /api/v1/imports ; si le contrat
 * diffère, l'erreur API est affichée telle quelle (jamais masquée).
 */
export default function ImportsPage() {
  const [items, setItems] = useState<ImportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [csrf, setCsrf] = useState<string | undefined>(undefined);

  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [uploadOk, setUploadOk] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const s = await api.get<{ roles: Role[]; csrfToken?: string | null }>("/api/auth/session");
      setRoles(s.data.roles ?? []);
      setCsrf(s.data.csrfToken ?? undefined);
      const res = await api.get<{ items: ImportItem[] }>("/api/v1/imports");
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
  }, []);

  function onFile(f: File | null) {
    setFileError(null);
    setUploadOk(null);
    if (!f) return setFile(null);
    if (f.size > MAX_MB * 1024 * 1024) {
      setFileError(`Fichier trop volumineux (max ${MAX_MB} Mo).`);
      setFile(null);
      return;
    }
    setFile(f);
  }

  async function upload() {
    if (!file || uploading) return;
    setUploading(true);
    setProgress(10);
    setFileError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      // Progression simulée côté UI uniquement pour l'envoi (le traitement
      // serveur est suivi via le détail de l'import, pas inventé ici).
      setProgress(60);
      const res = await api.post<{ id?: string }>(`/api/v1/imports`, fd, { idempotencyKey: newIdempotencyKey(), csrfToken: csrf });
      setProgress(100);
      setUploadOk(res.demo ? "Import local de démonstration enregistré (non transmis à l'API)." : "Import déposé. Suivez sa progression dans la liste.");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      await load();
    } catch (e) {
      setFileError(problemMessage(e));
      setProgress(null);
    } finally {
      setUploading(false);
    }
  }

  const canCreate = can(roles, "imports:creer");

  return (
    <div>
      <h1 className="page-title">Imports</h1>
      <p className="page-intro">Suivez les imports de parcelles, leurs contrôles et les décisions de validation. Les limites de traitement sont affichées telles quelles.</p>
      {isDemo ? <DemoNotice /> : null}

      {canCreate ? (
        <section className="card" style={{ marginBottom: "1rem" }} aria-labelledby="depot">
          <h2 id="depot">Déposer un import</h2>
          <div className="filters">
            <label>
              Fichier (max {MAX_MB} Mo)
              <input ref={fileRef} type="file" accept=".geojson,.json,.zip" onChange={(e) => onFile(e.target.files?.[0] ?? null)} aria-describedby="import-hint" />
            </label>
            <p id="import-hint" className="hint">
              Format exact à confirmer via le contrat OpenAPI (page Contrats API). Le dépôt est protégé contre les doubles envois.
            </p>
            {fileError ? (
              <p className="field-error" role="alert">
                {fileError}
              </p>
            ) : null}
            {uploadOk ? <p role="status">{uploadOk}</p> : null}
            {progress !== null ? (
              <div>
                <div className="progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progression de l'envoi">
                  <div style={{ width: `${progress}%` }} />
                </div>
                <p className="hint">Envoi en cours… {progress} %</p>
              </div>
            ) : null}
            <calcite-button kind="brand" loading={uploading} disabled={!file || uploading} onClick={upload}>
              Déposer l&apos;import
            </calcite-button>
          </div>
        </section>
      ) : (
        <p className="hint">Le dépôt d&apos;import n&apos;est pas autorisé pour votre rôle (ou le droit est à confirmer).</p>
      )}

      {loading ? (
        <LoadingState label="Chargement des imports…" />
      ) : error ? (
        <ErrorState error={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState title="Aucun import" description="Aucun import n'est visible pour votre rôle." />
      ) : (
        <section className="card" aria-labelledby="liste">
          <h2 id="liste">Imports visibles</h2>
          <table className="data">
            <thead>
              <tr>
                <th scope="col">Fichier</th>
                <th scope="col">Statut</th>
                <th scope="col">Créé le</th>
                <th scope="col">Contrôles</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((imp) => (
                <tr key={imp.id}>
                  <td>{imp.nom}</td>
                  <td>{statutLabel(imp.statut)}</td>
                  <td>{formatDate(imp.createdAt)}</td>
                  <td>
                    {imp.nbTotal !== undefined ? `${imp.nbOk ?? 0} OK / ${imp.nbErreurs ?? 0} erreurs sur ${imp.nbTotal}` : "—"}
                  </td>
                  <td>
                    <Link href={`/imports/${encodeURIComponent(imp.id)}`}>Ouvrir</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
