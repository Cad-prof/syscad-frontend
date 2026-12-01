/**
 * Client API navigateur → BFF Next.js (même origine, cookies HttpOnly).
 * Le navigateur ne voit JAMAIS le token : le BFF l'ajoute côté serveur.
 *
 * Gestion des erreurs (spec §4) : Problem Details (RFC 9457) parsé sans
 * journaliser de données personnelles ; 401 → renouvellement côté BFF puis
 * retour connexion ; 403 accès refusé ; 404 introuvable ; 409 conflit/ETag ;
 * 413 taille ; 429 délai de reprise ; 5xx erreur réessayable.
 * Une erreur n'est JAMAIS transformée en succès vide silencieux.
 */

export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  [key: string]: unknown;
}

export class ApiError extends Error {
  status: number;
  problem: ProblemDetails | null;
  retryAfter?: string;
  etag?: string;
  constructor(status: number, message: string, problem: ProblemDetails | null, opts?: { retryAfter?: string; etag?: string }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.problem = problem;
    this.retryAfter = opts?.retryAfter;
    this.etag = opts?.etag;
  }
}

export function problemMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 401) return "Session expirée. Veuillez vous reconnecter.";
    if (err.status === 403) return "Accès refusé pour votre rôle. Cette action n'est pas autorisée.";
    if (err.status === 404) return "Élément introuvable.";
    if (err.status === 409) return "Conflit : l'élément a été modifié par un autre utilisateur. Rechargez puis réessayez.";
    if (err.status === 413) return "Fichier trop volumineux pour le service. Réduisez la taille puis réessayez.";
    if (err.status === 429) return `Trop de requêtes. Patientez${err.retryAfter ? ` ${err.retryAfter} s` : ""} puis réessayez.`;
    if (err.status >= 500) return "Le service est momentanément indisponible. Vos saisies sont conservées : réessayez.";
    if (err.problem?.detail) return String(err.problem.detail);
    if (err.problem?.title) return String(err.problem.title);
    return err.message;
  }
  if (err instanceof TypeError) return "Réseau indisponible ou service injoignable. Vos saisies sont conservées : réessayez.";
  return err instanceof Error ? err.message : "Erreur inattendue.";
}

export interface ApiOptions extends RequestInit {
  /** ETag courant pour If-Match (modifications optimistes, quand le contrat le prévoit). */
  etag?: string;
  /** Clé d'idempotence pour protéger contre les doubles soumissions. */
  idempotencyKey?: string;
  csrfToken?: string;
  timeoutMs?: number;
}

export function newIdempotencyKey(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function apiFetch<T = unknown>(path: string, options: ApiOptions = {}): Promise<{ data: T; etag: string | null; demo: boolean }> {
  const { etag, idempotencyKey, csrfToken, timeoutMs = 30000, headers, ...init } = options;
  const h = new Headers(headers);
  h.set("Accept", "application/json");
  if (init.body && !(init.body instanceof FormData) && !h.has("Content-Type")) h.set("Content-Type", "application/json");
  if (etag) h.set("If-Match", etag);
  if (idempotencyKey) h.set("Idempotency-Key", idempotencyKey);
  if (csrfToken) h.set("x-csrf-token", csrfToken);
  // Protection CSRF double-submit pour les méthodes mutantes
  const method = (init.method ?? "GET").toUpperCase();
  if (["POST", "PUT", "PATCH", "DELETE"].includes(method) && csrfToken) h.set("x-csrf-token", csrfToken);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(path, { ...init, headers: h, credentials: "same-origin", signal: controller.signal });
  } catch (e) {
    throw e;
  } finally {
    clearTimeout(timer);
  }

  const demo = res.headers.get("x-syscad-demo") === "true";
  const resEtag = res.headers.get("etag");
  const retryAfter = res.headers.get("retry-after") ?? undefined;

  if (res.status === 204) return { data: undefined as T, etag: resEtag, demo };

  const text = await res.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    const problem = (json && typeof json === "object" ? (json as ProblemDetails) : null) ?? {
      title: `Erreur ${res.status}`,
      status: res.status,
      detail: text || undefined,
    };
    // 401 : le BFF a déjà tenté un renouvellement ; on redirige vers la connexion
    if (res.status === 401 && typeof window !== "undefined") {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/connexion?error=session_expiree&next=${next}`;
    }
    throw new ApiError(res.status, problem.detail ?? problem.title ?? `Erreur ${res.status}`, problem, { retryAfter, etag: resEtag ?? undefined });
  }
  return { data: json as T, etag: resEtag, demo };
}

export const api = {
  get: <T>(path: string, opts?: ApiOptions) => apiFetch<T>(path, { ...opts, method: "GET" }),
  post: <T>(path: string, body?: unknown, opts?: ApiOptions) =>
    apiFetch<T>(path, { ...opts, method: "POST", body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body) }),
  put: <T>(path: string, body?: unknown, opts?: ApiOptions) =>
    apiFetch<T>(path, { ...opts, method: "PUT", body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body) }),
};
