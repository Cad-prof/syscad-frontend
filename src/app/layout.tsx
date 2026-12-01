import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CalciteProvider } from "@/components/CalciteProvider";
import { AppShell, type SessionInfo } from "@/components/AppShell";
import { getSession } from "@/lib/session";
import "./globals.css";

export const metadata: Metadata = {
  title: "SysCad — Consultation cadastrale",
  description: "Prototype SysCad : consultation cadastrale et gestion administrative des dossiers de parcelles au Sénégal. Données de démonstration.",
};

export const dynamic = "force-dynamic";

async function loadSession(): Promise<SessionInfo | null> {
  try {
    const s = await getSession();
    if (!s.authenticated) return { authenticated: false, demo: false, roles: [] };
    return {
      authenticated: true,
      demo: Boolean(s.demo),
      name: s.name,
      email: s.email,
      roles: s.roles ?? [],
      expiresAt: s.expiresAt,
      csrfToken: s.csrfToken,
    };
  } catch {
    return { authenticated: false, demo: false, roles: [] };
  }
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const session = await loadSession();
  return (
    <html lang="fr">
      <body>
        <CalciteProvider />
        <AppShell session={session}>{children}</AppShell>
      </body>
    </html>
  );
}
