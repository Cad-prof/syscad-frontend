import { NextResponse, type NextRequest } from "next/server";

/**
 * Protection des routes : sans cookie de session, redirection vers la
 * connexion (sauf routes publiques). Le contrôle fin (rôles, droits)
 * reste effectué par le BFF + l'API ; ce middleware ne fait que
 * l'aiguillage. Il ne lit jamais le contenu du cookie (chiffré).
 */

const PUBLIC = ["/connexion", "/aide", "/api/auth", "/api/health"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname === p || pathname.startsWith(`${p}/`) || pathname.startsWith(`${p}?`))) {
    return NextResponse.next();
  }
  if (pathname.startsWith("/api/")) return NextResponse.next();
  const hasSession = req.cookies.has("syscad_session");
  if (!hasSession) {
    const next = encodeURIComponent(pathname + req.nextUrl.search);
    return NextResponse.redirect(new URL(`/connexion?next=${next}`, req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
