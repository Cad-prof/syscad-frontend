import { NextResponse } from "next/server";
import { getSession, saveSession, isSessionExpired } from "@/lib/session";
import { getServerEnv, isDemoMode } from "@/lib/env";
import { refreshAccessToken, sessionFromTokenResult } from "@/lib/auth";
import { DEMO_PARCELLES, demoParcelleById, demoGeoJson, DEMO_HISTORIQUE } from "@/lib/demo-data";
import { demoStore } from "@/lib/demo-store";

/**
 * BFF — proxy serveur vers la gateway SysCad (Nginx).
 * Le navigateur appelle /api/v1/... (même origine) ; ce handler relaie
 * vers SYSCAD_API_URL/api/v1/... avec `Authorization: Bearer <access_token>`
 * prélevé dans le cookie HttpOnly. Les chemins /api/v1 sont préservés.
 *
 * - 401 → tentative de renouvellement (refresh token) puis nouvel essai ;
 *   si échec, 401 renvoyé (le client redirige vers la connexion).
 * - ETag / If-Match, Idempotency-Key, Retry-After transmis tels quels.
 * - Erreurs réseau → 502 Problem Details (jamais de succès vide silencieux).
 * - Mode démo sans token : données fictives étiquetées (X-SysCad-Demo: true)
 *   pour les lectures ; mutations locales étiquetées, jamais transmises.
 * - CSRF : les méthodes mutantes exigent x-csrf-token == session.csrfToken
 *   (double-submit) + contrôle d'origine quand l'en-tête est présent.
 */

export const dynamic = "force-dynamic";

function problem(status: number, title: string, detail: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ type: "about:blank", title, status, detail, ...extra }, { status });
}

function demoHeaders() {
  return { "x-syscad-demo": "true", "cache-control": "no-store" };
}

async function tryRefresh(session: Awaited<ReturnType<typeof getSession>>): Promise<boolean> {
  if (!session.refreshToken || session.demo) return false;
  try {
    const result = await refreshAccessToken(session.refreshToken);
    const next = sessionFromTokenResult(result, session);
    await saveSession(next);
    return true;
  } catch {
    return false;
  }
}

async function handle(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const session = await getSession();
  const env = getServerEnv();
  const method = req.method.toUpperCase();
  const url = new URL(req.url);
  const query = url.searchParams.toString();
  const joined = path.join("/");

  // ── CSRF (mutantes uniquement) ──────────────────────────────────────────
  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const origin = req.headers.get("origin");
    if (origin) {
      try {
        const o = new URL(origin);
        const expected = new URL(env.appBaseUrl);
        if (o.host !== expected.host && process.env.NODE_ENV === "production") {
          return problem(403, "Origine refusée", "L'origine de la requête ne correspond pas à l'application.");
        }
      } catch {
        return problem(403, "Origine refusée", "En-tête Origin invalide.");
      }
    }
    const csrf = req.headers.get("x-csrf-token");
    if (session.csrfToken && csrf !== session.csrfToken) {
      return problem(403, "CSRF", "Jeton CSRF manquant ou invalide. Rechargez la page puis réessayez.");
    }
  }

  // ── Mode démonstration : lectures fictives étiquetées ──────────────────
  if (isDemoMode() && (!session.authenticated || session.demo)) {
    const demoRes = handleDemo(method, joined, url.searchParams, req);
    if (demoRes) return demoRes;
    // Si le chemin n'est pas couvert par la démo, on tente quand même l'API
    // réelle s'il y a un token ; sinon 503 explicite (pas de simulation).
    if (!session.accessToken) {
      return problem(503, "Service non disponible en démonstration", `Aucune donnée de démonstration pour ${method} /api/v1/${joined}. Configurez l'API ou utilisez les écrans couverts par la démo.`);
    }
  }

  // ── Auth requise pour l'API réelle ──────────────────────────────────────
  if (!session.authenticated || (!session.demo && !session.accessToken)) {
    return problem(401, "Non authentifié", "Session absente ou expirée. Veuillez vous reconnecter.");
  }
  if (!session.demo && isSessionExpired(session)) {
    const ok = await tryRefresh(session);
    if (!ok) return problem(401, "Session expirée", "Le renouvellement a échoué. Veuillez vous reconnecter.");
  }

  // ── Relais vers la gateway ──────────────────────────────────────────────
  const target = `${env.syscadApiUrl}/api/v1/${joined}${query ? `?${query}` : ""}`;
  const headers = new Headers();
  headers.set("Accept", req.headers.get("accept") ?? "application/json");
  const ct = req.headers.get("content-type");
  if (ct) headers.set("Content-Type", ct);
  const ifMatch = req.headers.get("if-match");
  if (ifMatch) headers.set("If-Match", ifMatch);
  const idem = req.headers.get("idempotency-key");
  if (idem) headers.set("Idempotency-Key", idem);
  if (session.accessToken) headers.set("Authorization", `Bearer ${session.accessToken}`);

  let body: ArrayBuffer | undefined;
  if (!["GET", "HEAD"].includes(method)) {
    try {
      body = await req.arrayBuffer();
    } catch {
      return problem(400, "Corps illisible", "Le corps de la requête n'a pas pu être lu.");
    }
  }

  async function doFetch(): Promise<Response> {
    return fetch(target, { method, headers, body, redirect: "manual" });
  }

  let upstream: Response;
  try {
    upstream = await doFetch();
  } catch {
    return problem(502, "Service injoignable", "La gateway SysCad n'a pas répondu. Vérifiez que l'API est démarrée puis réessayez. Vos saisies sont conservées.");
  }

  // 401 → un renouvellement puis un nouvel essai
  if (upstream.status === 401 && session.refreshToken) {
    const ok = await tryRefresh(session);
    if (ok) {
      const fresh = await getSession();
      if (fresh.accessToken) headers.set("Authorization", `Bearer ${fresh.accessToken}`);
      try {
        upstream = await doFetch();
      } catch {
        return problem(502, "Service injoignable", "La gateway SysCad n'a pas répondu après renouvellement.");
      }
    }
  }

  const respHeaders = new Headers();
  const passthrough = ["content-type", "etag", "retry-after", "x-request-id", "content-disposition", "content-length"];
  for (const h of passthrough) {
    const v = upstream.headers.get(h);
    if (v) respHeaders.set(h, v);
  }
  respHeaders.set("cache-control", "no-store");
  const buf = await upstream.arrayBuffer();
  return new Response(buf, { status: upstream.status, headers: respHeaders });
}

function handleDemo(method: string, joined: string, params: URLSearchParams, _req: Request): Response | null {
  // GET parcelles (liste paginée simple)
  if (method === "GET" && joined === "parcelles") {
    const ref = (params.get("reference") ?? params.get("q") ?? "").toLowerCase();
    const commune = (params.get("commune") ?? "").toLowerCase();
    const statut = (params.get("statut") ?? "").toUpperCase();
    const page = Math.max(1, Number(params.get("page") ?? "1") || 1);
    const size = Math.min(100, Math.max(1, Number(params.get("size") ?? "20") || 20));
    let list = DEMO_PARCELLES;
    if (ref) list = list.filter((p) => p.reference.toLowerCase().includes(ref) || p.id.includes(ref));
    if (commune) list = list.filter((p) => p.commune.toLowerCase().includes(commune));
    if (statut) list = list.filter((p) => p.statut === statut);
    const total = list.length;
    const items = list.slice((page - 1) * size, page * size);
    return NextResponse.json({ items, total, page, size, demo: true }, { headers: demoHeaders() });
  }
  // GET parcelle détail
  if (method === "GET" && joined.startsWith("parcelles/") && joined.endsWith("/historique") === false && joined.split("/").length === 2) {
    const id = decodeURIComponent(joined.split("/")[1]);
    const p = demoParcelleById(id);
    if (!p) return problem(404, "Introuvable", "Parcelle de démonstration introuvable.");
    return NextResponse.json({ ...p, demo: true }, { headers: demoHeaders() });
  }
  // GET historique
  if (method === "GET" && joined.endsWith("/historique") && joined.startsWith("parcelles/")) {
    return NextResponse.json({ items: DEMO_HISTORIQUE, demo: true }, { headers: demoHeaders() });
  }
  // GET couches geojson
  if (method === "GET" && (joined === "couches/parcelles/geojson" || joined === "couches/parcelles")) {
    return NextResponse.json({ ...demoGeoJson(), demo: true }, { headers: demoHeaders() });
  }
  // GET dossier
  if (method === "GET" && joined.endsWith("/dossier") && joined.split("/").length === 3) {
    return NextResponse.json({ ...demoStore.dossier, demo: true }, { headers: { ...demoHeaders(), etag: demoStore.dossier.etag } });
  }
  // GET dossier historique
  if (method === "GET" && joined.endsWith("/dossier/historique")) {
    return NextResponse.json({ items: demoStore.dossier.historique, demo: true }, { headers: demoHeaders() });
  }
  // GET demandes d'une parcelle
  if (method === "GET" && joined.endsWith("/demandes") && joined.split("/").length === 3) {
    return NextResponse.json({ items: demoStore.demandes, demo: true }, { headers: demoHeaders() });
  }
  // GET imports
  if (method === "GET" && joined === "imports") {
    return NextResponse.json({ items: demoStore.imports, demo: true }, { headers: demoHeaders() });
  }
  if (method === "GET" && joined.startsWith("imports/") && joined.split("/").length === 2) {
    const id = decodeURIComponent(joined.split("/")[1]);
    const imp = demoStore.imports.find((i) => i.id === id);
    if (!imp) return problem(404, "Introuvable", "Import de démonstration introuvable.");
    return NextResponse.json({ ...imp, demo: true }, { headers: demoHeaders() });
  }
  // Mutations démo : locales, étiquetées, jamais transmises à l'API.
  if (["POST", "PUT"].includes(method)) {
    return NextResponse.json(
      { demo: true, note: "Modification locale de démonstration — non transmise à l'API SysCad.", path: joined },
      { status: 202, headers: demoHeaders() }
    );
  }
  return null;
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
