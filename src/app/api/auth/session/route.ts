import { NextResponse } from "next/server";
import { getSession, isSessionExpired } from "@/lib/session";

/**
 * GET /api/auth/session — état de session pour le navigateur.
 * Ne renvoie JAMAIS les tokens. Expose uniquement l'identité affichable,
 * les rôles issus des claims, l'expiration et le jeton CSRF.
 */
export async function GET() {
  const session = await getSession();
  if (!session.authenticated) {
    return NextResponse.json({ authenticated: false, demo: false, roles: [] });
  }
  const expired = isSessionExpired(session);
  return NextResponse.json({
    authenticated: !expired,
    expired,
    demo: Boolean(session.demo),
    name: session.name ?? null,
    email: session.email ?? null,
    sub: session.sub ?? null,
    roles: session.roles ?? [],
    issuer: session.issuer ?? null,
    audience: session.audience ?? null,
    expiresAt: session.expiresAt ?? null,
    csrfToken: session.csrfToken ?? null,
  });
}
