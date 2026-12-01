"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ROLE_LABELS, type Role } from "@/lib/constants";
import { can } from "@/lib/permissions";

export interface SessionInfo {
  authenticated: boolean;
  demo: boolean;
  name?: string;
  email?: string;
  roles: Role[];
  expiresAt?: number;
  csrfToken?: string;
}

/**
 * Coquille applicative : navigation latérale persistante (grand écran),
 * navigation compacte (tablette/mobile), barre supérieure avec fil d'Ariane,
 * rôle/compte et déconnexion. Concept retenu après comparaison (voir
 * docs/DESIGN_THINKING.md § Idéation).
 */
export function AppShell({ session, children }: { session: SessionInfo | null; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [navOpen, setNavOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const roles = session?.roles ?? [];
  const isPublic = pathname === "/connexion" || pathname === "/aide";

  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    } finally {
      router.push("/connexion");
      router.refresh();
    }
  }

  const crumbs = breadcrumb(pathname);

  if (isPublic || !session?.authenticated) {
    return (
      <div className="public-shell">
        <a className="skip-link" href="#contenu">
          Aller au contenu principal
        </a>
        {children}
      </div>
    );
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#contenu">
        Aller au contenu principal
      </a>

      <header className="topbar">
        <button className="nav-toggle" aria-expanded={navOpen} aria-controls="nav-principale" onClick={() => setNavOpen((v) => !v)}>
          ☰ Menu
        </button>
        <nav aria-label="Fil d'Ariane" className="breadcrumb">
          <ol>
            {crumbs.map((c, i) => (
              <li key={i}>
                {i > 0 ? <span aria-hidden="true"> / </span> : null}
                {c.href && i < crumbs.length - 1 ? <Link href={c.href}>{c.label}</Link> : <span aria-current={i === crumbs.length - 1 ? "page" : undefined}>{c.label}</span>}
              </li>
            ))}
          </ol>
        </nav>
        <div className="topbar-actions">
          <span className="role-badge" title="Rôle(s) issu(s) des claims Keycloak — l'API reste l'autorité pour l'autorisation">
            {session.demo ? "Démo : " : ""}
            {roles.length ? roles.map((r) => ROLE_LABELS[r]).join(", ") : "Aucun rôle"}
          </span>
          <span className="user-name">{session.name ?? session.email ?? "Session"}</span>
          <calcite-button kind="neutral" scale="s" loading={loggingOut} onClick={logout}>
            Se déconnecter
          </calcite-button>
        </div>
      </header>

      <div className="shell-body">
        <aside id="nav-principale" className={`sidenav ${navOpen ? "sidenav--open" : ""}`} aria-label="Navigation principale">
          <nav>
            <ul>
              <NavItem href="/" label="Accueil" active={pathname === "/"} />
              <NavItem href="/recherche" label="Recherche / carte" active={pathname.startsWith("/recherche")} />
              {can(roles, "imports:lire") ? <NavItem href="/imports" label="Imports" active={pathname.startsWith("/imports")} /> : null}
              <NavItem href="/profil" label="Profil / session" active={pathname.startsWith("/profil")} />
              <NavItem href="/contrats" label="Contrats API" active={pathname.startsWith("/contrats")} />
              <NavItem href="/conception" label="Conception" active={pathname.startsWith("/conception")} />
              <NavItem href="/aide" label="Aide" active={pathname.startsWith("/aide")} />
            </ul>
          </nav>
          <p className="sidenav-note">
            Les actions non autorisées pour votre rôle sont masquées. Le contrôle définitif est effectué par l&apos;API.
          </p>
        </aside>
        <main id="contenu" className="main" tabIndex={-1}>
          {session.demo ? (
            <div className="demo-banner" role="note">
              <strong>Mode démonstration.</strong> Données fictives étiquetées DEMO. Le simulateur de rôle (Profil) n&apos;a aucune valeur
              d&apos;autorisation réelle.
            </div>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}

function NavItem({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <li>
      <Link href={href} aria-current={active ? "page" : undefined} className={active ? "nav-link nav-link--active" : "nav-link"}>
        {label}
      </Link>
    </li>
  );
}

function breadcrumb(pathname: string): Array<{ label: string; href?: string }> {
  const map: Record<string, string> = {
    "/": "Accueil",
    "/recherche": "Recherche / carte",
    "/imports": "Imports",
    "/profil": "Profil / session",
    "/contrats": "Contrats API",
    "/conception": "Conception",
    "/aide": "Aide",
    "/connexion": "Connexion",
  };
  if (map[pathname]) return [{ label: map[pathname] }];
  if (pathname.startsWith("/parcelles/")) {
    const parts = pathname.split("/").filter(Boolean);
    const id = parts[1] ?? "";
    const sub = parts[2];
    const base = [{ label: "Accueil", href: "/" }, { label: "Recherche / carte", href: "/recherche" }, { label: `Parcelle ${id}` }];
    if (sub === "historique") base.push({ label: "Historique" });
    if (sub === "dossier") base.push({ label: "Dossier" });
    if (sub === "demandes") base.push({ label: "Demandes" });
    return base;
  }
  if (pathname.startsWith("/imports/")) return [{ label: "Accueil", href: "/" }, { label: "Imports", href: "/imports" }, { label: "Détail import" }];
  return [{ label: "SysCad" }];
}
