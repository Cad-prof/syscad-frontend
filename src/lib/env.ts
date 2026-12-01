import "server-only";

/**
 * Configuration serveur uniquement. Aucune de ces valeurs n'est exposée
 * au navigateur (pas de préfixe NEXT_PUBLIC_), sauf le fond de carte
 * explicitement configuré (voir .env.example).
 */

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Variable d'environnement manquante : ${name} (voir .env.example)`);
  return v;
}

export function getServerEnv() {
  const demoMode = (process.env.SYSCAD_DEMO_MODE ?? "true").toLowerCase() === "true";
  return {
    appBaseUrl: process.env.APP_BASE_URL ?? "http://localhost:3000",
    keycloakIssuer: process.env.KEYCLOAK_ISSUER ?? "http://localhost:8082/realms/syscad",
    keycloakClientId: process.env.KEYCLOAK_CLIENT_ID ?? "syscad-frontend",
    keycloakAudience: process.env.KEYCLOAK_AUDIENCE ?? "syscad-api",
    syscadApiUrl: (process.env.SYSCAD_API_URL ?? "http://localhost:8000").replace(/\/$/, ""),
    sessionPassword: required("SESSION_PASSWORD"),
    demoMode,
  };
}

export function isDemoMode(): boolean {
  return (process.env.SYSCAD_DEMO_MODE ?? "true").toLowerCase() === "true";
}
