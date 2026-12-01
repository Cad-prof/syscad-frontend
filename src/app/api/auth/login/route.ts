import { NextResponse } from "next/server";
import { buildLoginUrl } from "@/lib/auth";
import { getSession, saveSession } from "@/lib/session";
import { isDemoMode } from "@/lib/env";
import { randomBytes } from "node:crypto";

/**
 * GET /api/auth/login?next=/recherche
 * Redirige vers Keycloak (Authorization Code + PKCE S256).
 * Aucune page de collecte de mot de passe locale.
 * En mode démo sans Keycloak joignable, on renvoie une erreur explicite
 * (jamais un faux succès) et l'utilisateur peut entrer en démo via /api/auth/demo.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const next = url.searchParams.get("next") ?? "/";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  try {
    const { url: loginUrl, verifier, state, nonce } = await buildLoginUrl(safeNext);
    const session = await getSession();
    const csrfToken = session.csrfToken ?? randomBytes(24).toString("hex");
    await saveSession({ ...session, csrfToken, pending: { codeVerifier: verifier, state, nonce, returnTo: safeNext } });
    return NextResponse.redirect(loginUrl);
  } catch {
    if (isDemoMode()) {
      return NextResponse.redirect(`/connexion?error=keycloak_injoignable&next=${encodeURIComponent(safeNext)}`);
    }
    return NextResponse.redirect(`/connexion?error=keycloak_injoignable&next=${encodeURIComponent(safeNext)}`);
  }
}
