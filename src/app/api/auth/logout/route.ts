import { NextResponse } from "next/server";
import { buildLogoutUrl } from "@/lib/auth";
import { clearSession, getSession } from "@/lib/session";

/**
 * POST /api/auth/logout — déconnexion.
 * Tente le RP-initiated logout Keycloak (id_token_hint) si disponible,
 * sinon déconnexion locale. Le cookie de session est toujours détruit.
 */
export async function POST() {
  const session = await getSession();
  const logoutUrl = buildLogoutUrl(session.idToken);
  await clearSession();
  if (logoutUrl && !session.demo) {
    return NextResponse.redirect(logoutUrl);
  }
  return NextResponse.json({ ok: true });
}

export async function GET() {
  // Permet aussi un GET simple depuis un lien, mais la déconnexion
  // mutante reste POST côté UI. On traite les deux pour robustesse.
  return POST();
}
