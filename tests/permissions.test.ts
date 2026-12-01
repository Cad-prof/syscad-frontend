import { describe, it, expect } from "vitest";
import { can, isUncertain, PERMISSION_MATRIX } from "@/lib/permissions";
import { extractRoles } from "@/lib/constants";

describe("matrice des permissions", () => {
  it("l'agent de contrôle peut rechercher et lire, mais pas valider", () => {
    expect(can(["AGENT_CONTROLE"], "parcelles:rechercher")).toBe(true);
    expect(can(["AGENT_CONTROLE"], "parcelles:lire")).toBe(true);
    expect(can(["AGENT_CONTROLE"], "imports:valider")).toBe(false);
  });

  it("l'autorité de validation peut valider les imports", () => {
    expect(can(["AUTORITE_VALIDATION"], "imports:valider")).toBe(true);
    expect(can(["AUTORITE_VALIDATION"], "parcelles:historique")).toBe(true);
  });

  it("le gestionnaire peut modifier les dossiers et créer les demandes", () => {
    expect(can(["GESTIONNAIRE_DOSSIERS"], "dossiers:modifier")).toBe(true);
    expect(can(["GESTIONNAIRE_DOSSIERS"], "demandes:extrait")).toBe(true);
    expect(can(["GESTIONNAIRE_DOSSIERS"], "demandes:reattribution")).toBe(true);
  });

  it("l'utilisateur autorisé ne peut pas modifier les dossiers", () => {
    expect(can(["UTILISATEUR_AUTORISE"], "dossiers:modifier")).toBe(false);
    expect(can(["UTILISATEUR_AUTORISE"], "demandes:lire")).toBe(true);
  });

  it("les droits incertains sont masqués (can=false) et signalés", () => {
    // Q2 : création d'import incertaine pour l'agent
    expect(can(["AGENT_CONTROLE"], "imports:creer")).toBe(false);
    expect(isUncertain(["AGENT_CONTROLE"], "imports:creer")).toBe(true);
  });

  it("aucun rôle → aucun droit", () => {
    expect(can([], "parcelles:lire")).toBe(false);
  });

  it("la matrice couvre les 5 rôles et toutes les permissions", () => {
    const roles = Object.keys(PERMISSION_MATRIX);
    expect(roles).toHaveLength(5);
    for (const r of roles) {
      expect(Object.keys(PERMISSION_MATRIX[r as keyof typeof PERMISSION_MATRIX])).toHaveLength(18);
    }
  });
});

describe("extractRoles (claims Keycloak)", () => {
  it("extrait realm_access.roles", () => {
    expect(extractRoles({ realm_access: { roles: ["AGENT_CONTROLE", "offline_access"] } })).toEqual(["AGENT_CONTROLE"]);
  });

  it("extrait resource_access.<client>.roles", () => {
    expect(extractRoles({ resource_access: { "syscad-api": { roles: ["GESTIONNAIRE_DOSSIERS"] } } })).toEqual(["GESTIONNAIRE_DOSSIERS"]);
  });

  it("ignore les rôles inconnus et les valeurs non-chaînes", () => {
    expect(extractRoles({ roles: ["UNKNOWN", 42, null] })).toEqual([]);
  });

  it("claims null → aucun rôle", () => {
    expect(extractRoles(null)).toEqual([]);
    expect(extractRoles(undefined)).toEqual([]);
  });
});
