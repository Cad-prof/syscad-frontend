"use client";

import { useEffect, useState } from "react";
import { ErrorState, LoadingState } from "@/components/ui";

/**
 * Contrats API : lecture à l'exécution de GET /docs/traitement.json et
 * GET /docs/dossiers.json via le BFF. Les payloads ne sont jamais déduits
 * des seuls noms de routes. Si la gateway est injoignable, état explicite.
 */
export default function ContratsPage() {
  const [traitement, setTraitement] = useState<unknown>(null);
  const [dossiers, setDossiers] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [t, d] = await Promise.all([
        fetch("/api/docs/traitement.json", { credentials: "same-origin" }).then(async (r) => {
          if (!r.ok) throw new Error(`traitement.json : ${r.status}`);
          return r.json();
        }),
        fetch("/api/docs/dossiers.json", { credentials: "same-origin" }).then(async (r) => {
          if (!r.ok) throw new Error(`dossiers.json : ${r.status}`);
          return r.json();
        }),
      ]);
      setTraitement(t);
      setDossiers(d);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div>
      <h1 className="page-title">Contrats API</h1>
      <p className="page-intro">
        Contrats OpenAPI lus à l&apos;exécution depuis la gateway (<code>GET /docs/traitement.json</code> et{" "}
        <code>GET /docs/dossiers.json</code>). Les chemins <code>/api/v1</code> sont préservés par le BFF. Si un contrat est indisponible,
        l&apos;interface l&apos;indique au lieu d&apos;inventer une réponse.
      </p>
      {loading ? (
        <LoadingState label="Chargement des contrats…" />
      ) : error ? (
        <ErrorState error={error} onRetry={load} title="Contrats indisponibles" />
      ) : (
        <div className="grid grid--2">
          <section className="card" aria-labelledby="t">
            <h2 id="t">Traitement (parcelles, couches, imports, exports)</h2>
            <pre aria-label="Contrat traitement">{JSON.stringify(traitement, null, 2).slice(0, 12000)}</pre>
          </section>
          <section className="card" aria-labelledby="d">
            <h2 id="d">Dossiers (dossier, pièces, demandes)</h2>
            <pre aria-label="Contrat dossiers">{JSON.stringify(dossiers, null, 2).slice(0, 12000)}</pre>
          </section>
        </div>
      )}
      <p className="hint" style={{ marginTop: "1rem" }}>
        Chemins attendus (à confirmer dans les contrats ci-dessus) : <code>/api/v1/parcelles</code>, <code>/api/v1/couches/parcelles/geojson</code>,{" "}
        <code>/api/v1/imports</code>, <code>/api/v1/exports/parcelles</code>, <code>/api/v1/parcelles/{"{id}"}/dossier</code>,{" "}
        <code>/api/v1/parcelles/{"{id}"}/demandes</code>, etc.
      </p>
    </div>
  );
}
