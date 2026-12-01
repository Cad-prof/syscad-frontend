import "server-only";
import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import { getServerEnv } from "./env";
import type { Role } from "./constants";

export const SESSION_COOKIE = "syscad_session";

/**
 * Session chiffrée côté serveur (iron-session).
 * Les tokens OIDC vivent UNIQUEMENT dans ce cookie HttpOnly chiffré.
 * Jamais dans localStorage / sessionStorage / URL / logs / code navigateur.
 */
export interface SysCadSession {
  authenticated?: boolean;
  /** Mode démonstration : session locale étiquetée, sans valeur d'autorisation réelle. */
  demo?: boolean;
  sub?: string;
  name?: string;
  email?: string;
  roles?: Role[];
  issuer?: string;
  audience?: string;
  accessToken?: string;
  refreshToken?: string;
  idToken?: string;
  expiresAt?: number; // epoch ms
  csrfToken?: string;
  /** État OIDC transitoire (login en cours) */
  pending?: {
    codeVerifier?: string;
    state?: string;
    nonce?: string;
    returnTo?: string;
  };
}

export function sessionOptions(): SessionOptions {
  const env = getServerEnv();
  const isProd = process.env.NODE_ENV === "production";
  return {
    cookieName: SESSION_COOKIE,
    password: env.sessionPassword,
    cookieOptions: {
      httpOnly: true,
      // Secure hors local : en production derrière HTTPS on l'exige.
      secure: isProd,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 8, // 8 h max, aligné sur l'expiration du refresh token côté IdP
    },
  };
}

export async function getSession(): Promise<SysCadSession> {
  const store = await cookies();
  return getIronSession<SysCadSession>(store, sessionOptions());
}

export async function saveSession(session: SysCadSession): Promise<void> {
  const store = await cookies();
  const s = await getIronSession<SysCadSession>(store, sessionOptions());
  Object.assign(s, session);
  await s.save();
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  const s = await getIronSession<SysCadSession>(store, sessionOptions());
  s.destroy();
}

export function isSessionExpired(session: SysCadSession): boolean {
  if (!session.authenticated) return true;
  if (session.demo) return false; // session démo locale : pas d'expiration OIDC
  if (!session.expiresAt) return true;
  // Marge de 30 s pour renouveler avant expiration réelle
  return Date.now() > session.expiresAt - 30_000;
}
