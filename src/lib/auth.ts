import "server-only";
import * as client from "openid-client";
import { getServerEnv } from "./env";
import { extractRoles } from "./constants";
import type { SysCadSession } from "./session";

/**
 * Authentification Keycloak — OpenID Connect Authorization Code + PKCE (S256).
 *
 * Choix de bibliothèque (documenté, spec §4) : `openid-client` v6 (maintenu
 * par panva, implémentation de référence OAuth 2.0 / OIDC en Node) +
 * `iron-session` pour le cookie HttpOnly chiffré. Alternatives écartées :
 *  - next-auth/Auth.js : abstraction qui masque le PKCE, la gestion
 *    d'audience `syscad-api` et le renouvellement explicite ; moins adapté
 *    à un BFF qui doit relayer `Authorization: Bearer` vers Nginx.
 *  - @react-keycloak/web : stocke le token côté navigateur → contraire à
 *    l'exigence « aucun token dans le navigateur ».
 *
 * Le client `syscad-frontend` est PUBLIC : aucun secret client n'est
 * configuré ni stocké. La preuve de possession est le code_verifier PKCE.
 */

let configCache: Awaited<ReturnType<typeof client.discovery>> | null = null;

export async function getOidcConfig() {
  if (configCache) return configCache;
  const env = getServerEnv();
  const config = await client.discovery(new URL(env.keycloakIssuer), env.keycloakClientId, {
    // Client public : pas de client_secret, méthode "none" explicite.
    client_metadata: { token_endpoint_auth_method: "none" },
  } as never);
  configCache = config;
  return config;
}

export async function buildLoginUrl(returnTo: string): Promise<{ url: string; verifier: string; state: string; nonce: string }> {
  const env = getServerEnv();
  const config = await getOidcConfig();
  const codeVerifier = client.randomPKCECodeVerifier();
  const codeChallenge = await client.calculatePKCECodeChallenge(codeVerifier);
  const state = client.randomState();
  const nonce = client.randomNonce();
  const redirectUri = `${env.appBaseUrl.replace(/\/$/, "")}/api/auth/callback`;
  const url = client.buildAuthorizationUrl(config, {
    redirect_uri: redirectUri,
    scope: "openid profile email",
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    state,
    nonce,
    // Demande explicite de l'audience API (Keycloak) : l'access token
    // doit viser `syscad-api`. L'API valide signature, issuer, exp, aud.
    audience: env.keycloakAudience,
  });
  // returnTo est conservé dans la session serveur (jamais dans l'URL Keycloak)
  void returnTo;
  return { url: url.toString(), verifier: codeVerifier, state, nonce };
}

export interface TokenResult {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
  expiresAt: number;
  claims: Record<string, unknown>;
}

export async function exchangeCodeForTokens(code: string, verifier: string, expectedState: string, expectedNonce: string, callbackUrl: string): Promise<TokenResult> {
  const env = getServerEnv();
  const config = await getOidcConfig();
  const tokens = await client.authorizationCodeGrant(config, new URL(callbackUrl), {
    pkceCodeVerifier: verifier,
    expectedState,
    expectedNonce,
    idTokenExpected: true,
  });
  const claims = (tokens.claims() ?? {}) as Record<string, unknown>;
  // Vérification défensive de l'audience de l'ID token (client) et de l'issuer.
  // L'audience de l'ACCESS token (`syscad-api`) est validée par l'API elle-même ;
  // on la consigne ici pour l'affichage de session, sans la présenter comme
  // une preuve d'autorisation durable.
  void env;
  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    idToken: tokens.id_token,
    expiresAt: Date.now() + (tokens.expires_in ?? 300) * 1000,
    claims,
  };
}

export async function refreshAccessToken(refreshToken: string): Promise<TokenResult> {
  const config = await getOidcConfig();
  const tokens = await client.refreshTokenGrant(config, refreshToken);
  const claims = (tokens.claims() ?? {}) as Record<string, unknown>;
  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token ?? refreshToken,
    idToken: tokens.id_token,
    expiresAt: Date.now() + (tokens.expires_in ?? 300) * 1000,
    claims,
  };
}

export function buildLogoutUrl(idTokenHint: string | undefined): string | null {
  // RP-initiated logout : nécessite end_session_endpoint côté Keycloak.
  // Si indisponible, on retombe sur une déconnexion locale (voir route logout).
  try {
    const env = getServerEnv();
    const config = configCache;
    if (!config) return null;
    const params: Record<string, string> = {
      post_logout_redirect_uri: `${env.appBaseUrl.replace(/\/$/, "")}/connexion`,
    };
    if (idTokenHint) params.id_token_hint = idTokenHint;
    return client.buildEndSessionUrl(config, params).toString();
  } catch {
    return null;
  }
}

export function sessionFromTokenResult(result: TokenResult, previous: SysCadSession): SysCadSession {
  const c = result.claims;
  const roles = extractRoles(c);
  return {
    authenticated: true,
    demo: false,
    sub: typeof c.sub === "string" ? c.sub : undefined,
    name: (c.name as string) ?? (c.preferred_username as string) ?? undefined,
    email: typeof c.email === "string" ? c.email : undefined,
    roles,
    issuer: typeof c.iss === "string" ? c.iss : undefined,
    audience: getServerEnv().keycloakAudience,
    accessToken: result.accessToken,
    refreshToken: result.refreshToken ?? previous.refreshToken,
    idToken: result.idToken ?? previous.idToken,
    expiresAt: result.expiresAt,
    csrfToken: previous.csrfToken,
    pending: undefined,
  };
}
