import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";

/**
 * GET /api/docs/traitement.json et /api/docs/dossiers.json
 * Relais serveur vers SYSCAD_API_URL/docs/... (contrats OpenAPI).
 * Si la gateway est injoignable, on renvoie un 503 explicite :
 * on ne fabrique JAMAIS un contrat de remplacement.
 */
export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const env = getServerEnv();
  const target = `${env.syscadApiUrl}/docs/${path.join("/")}`;
  try {
    const upstream = await fetch(target, { headers: { Accept: "application/json" } });
    const buf = await upstream.arrayBuffer();
    const headers = new Headers();
    const ct = upstream.headers.get("content-type");
    if (ct) headers.set("content-type", ct);
    headers.set("cache-control", "no-store");
    return new Response(buf, { status: upstream.status, headers });
  } catch {
    return NextResponse.json(
      { type: "about:blank", title: "Contrats indisponibles", status: 503, detail: "La gateway SysCad n'a pas répondu pour /docs. Vérifiez que l'API est démarrée (SYSCAD_API_URL)." },
      { status: 503 }
    );
  }
}
