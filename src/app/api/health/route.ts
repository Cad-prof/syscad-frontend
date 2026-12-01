import { NextResponse } from "next/server";
import { getServerEnv, isDemoMode } from "@/lib/env";

/**
 * GET /api/health — état du service pour l'accueil.
 * Ne révèle ni URL interne ni secret. Indique si la gateway répond.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const env = getServerEnv();
  let apiReachable = false;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch(`${env.syscadApiUrl}/`, { signal: ctrl.signal, redirect: "manual" });
    clearTimeout(t);
    apiReachable = res.status < 600; // toute réponse HTTP = gateway joignable
  } catch {
    apiReachable = false;
  }
  return NextResponse.json({
    status: "ok",
    demoMode: isDemoMode(),
    apiReachable,
    checkedAt: new Date().toISOString(),
  });
}
