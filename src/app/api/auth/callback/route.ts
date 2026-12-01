import { NextResponse } from "next/server";
import { exchangeCodeForTokens, sessionFromTokenResult } from "@/lib/auth";
import { getSession, saveSession } from "@/lib/session";
import { getServerEnv } from "@/lib/env";

/**
 * GET /api/auth/callback?code=...&state=...
 * Vérifie state + nonce, échange le code contre les tokens (PKCE),
 * stocke les tokens dans le cookie HttpOnly chiffré. Jamais de token
 * dans l'URL, les logs ou le navigateur.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");
  const session = await getSession();
  const pending = session.pending;
  const env = getServerEnv();

  if (error) {
    return NextResponse.redirect(`/connexion?error=${encodeURIComponent("connexion_refusee")}`);
  }
  if (!code || !state || !pending?.codeVerifier || !pending?.state || state !== pending.state) {
    return NextResponse.redirect(`/connexion?error=${encodeURIComponent("etat_invalide")}`);
  }

  try {
    const callbackUrl = `${env.appBaseUrl.replace(/\/$/, "")}/api/auth/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`;
    const result = await exchangeCodeForTokens(code, pending.codeVerifier, pending.state, pending.nonce ?? "", callbackUrl);
    const next = sessionFromTokenResult(result, session);
    await saveSession(next);
    const returnTo = pending.returnTo && pending.returnTo.startsWith("/") ? pending.returnTo : "/";
    return NextResponse.redirect(`${env.appBaseUrl.replace(/\/$/, "")}${returnTo}`);
  } catch {
    return NextResponse.redirect(`/connexion?error=${encodeURIComponent("echange_token_echec")}`);
  }
}
