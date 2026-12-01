import { NextResponse } from "next/server";
import { getSession, saveSession } from "@/lib/session";
import { isDemoMode } from "@/lib/env";
import { randomBytes } from "node:crypto";
import type { Role } from "@/lib/constants";

/**
 * POST /api/auth/demo { role?: Role }
 * Entrée en mode démonstration : session locale étiquetée, sans token,
 * sans valeur d'autorisation réelle. Le simulateur de rôle sert uniquement
 * aux tests d'utilisabilité sans backend. Désactivé si SYSCAD_DEMO_MODE=false.
 */
export async function POST(req: Request) {
  if (!isDemoMode()) {
    return NextResponse.json({ title: "Mode démonstration désactivé", status: 403, detail: "SYSCAD_DEMO_MODE=false : la démonstration locale est désactivée." }, { status: 403 });
  }
  let role: Role = "AGENT_CONTROLE";
  try {
    const body = (await req.json()) as { role?: string };
    const allowed: Role[] = ["ADMIN", "AGENT_CONTROLE", "AUTORITE_VALIDATION", "UTILISATEUR_AUTORISE", "GESTIONNAIRE_DOSSIERS"];
    if (body.role && (allowed as string[]).includes(body.role)) role = body.role as Role;
  } catch {
    /* rôle par défaut */
  }
  const session = await getSession();
  await saveSession({
    authenticated: true,
    demo: true,
    sub: "demo-user",
    name: "Utilisateur de démonstration",
    email: undefined,
    roles: [role],
    issuer: "démonstration locale (non Keycloak)",
    audience: "syscad-api (non vérifiée en démo)",
    expiresAt: undefined,
    accessToken: undefined,
    refreshToken: undefined,
    idToken: undefined,
    csrfToken: session.csrfToken ?? randomBytes(24).toString("hex"),
    pending: undefined,
  });
  return NextResponse.json({ ok: true, demo: true, role });
}
