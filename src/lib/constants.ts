/**
 * Constantes métier SysCad.
 * Les libellés de statuts sont des libellés d'affichage provisoires :
 * ils doivent être validés avec les utilisateurs et alignés sur les
 * valeurs renvoyées par l'API (voir docs/DESIGN_THINKING.md, question Q1).
 */

export const ROLES = [
  "ADMIN",
  "AGENT_CONTROLE",
  "AUTORITE_VALIDATION",
  "UTILISATEUR_AUTORISE",
  "GESTIONNAIRE_DOSSIERS",
] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrateur",
  AGENT_CONTROLE: "Agent de contrôle",
  AUTORITE_VALIDATION: "Autorité de validation",
  UTILISATEUR_AUTORISE: "Utilisateur autorisé",
  GESTIONNAIRE_DOSSIERS: "Gestionnaire de dossiers",
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/**
 * Extraction des rôles depuis les claims Keycloak.
 * Keycloak expose classiquement les rôles dans :
 *  - realm_access.roles (rôles du realm)
 *  - resource_access.<client>.roles (rôles du client)
 *  - roles (claim personnalisé éventuel)
 * On ne fait JAMAIS confiance à un rôle venant d'un formulaire ou d'un
 * en-tête navigateur : seules les claims signées du token comptent.
 * L'API reste l'autorité finale pour l'autorisation.
 */
export function extractRoles(claims: Record<string, unknown> | null | undefined): Role[] {
  if (!claims) return [];
  const found = new Set<Role>();
  const push = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(push);
    else if (typeof v === "string" && isRole(v)) found.add(v);
  };
  const realmAccess = claims.realm_access as { roles?: unknown } | undefined;
  push(realmAccess?.roles);
  const resourceAccess = claims.resource_access as Record<string, { roles?: unknown }> | undefined;
  if (resourceAccess) {
    for (const client of Object.values(resourceAccess)) push(client?.roles);
  }
  push(claims.roles);
  push(claims.role);
  return [...found];
}

/** Libellé d'affichage d'un statut parcelle/dossier/demande (provisoire, à valider). */
export function statutLabel(statut: string | null | undefined): string {
  if (!statut) return "Non renseigné";
  const map: Record<string, string> = {
    ACTIF: "Actif",
    EN_COURS: "En cours",
    EN_ATTENTE: "En attente",
    VALIDE: "Validé",
    REJETE: "Rejeté",
    CLOTURE: "Clôturé",
    BROUILLON: "Brouillon",
    SOUMIS: "Soumis",
    ARCHIVE: "Archivé",
  };
  return map[statut.toUpperCase()] ?? statut;
}

export const DEMO_BANNER_TEXT =
  "Données de démonstration — fictives, étiquetées DEMO. Ne constituent ni un titre, ni une décision, ni une preuve de propriété.";

export const API_BASE = "/api/v1";
