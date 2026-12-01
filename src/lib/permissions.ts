import type { Role } from "./constants";

/**
 * Matrice rôle × action — voir docs/PERMISSIONS.md pour la justification.
 *
 * Principe de prudence (spec §2) : si un droit n'est pas spécifié par le
 * contrat OpenAPI / les services, l'action est MASQUÉE dans l'UI et la
 * question est consignée (voir QUESTIONS). Le masquage UI ne remplace
 * jamais l'autorisation backend : l'API reste l'autorité finale.
 *
 * Légende : true = autorisé (d'après le persona), false = refusé,
 * "unknown" = non spécifié → masqué + question ouverte.
 */

export type Permission =
  | "parcelles:rechercher"
  | "parcelles:lire"
  | "parcelles:historique"
  | "couches:lire"
  | "imports:lire"
  | "imports:creer"
  | "imports:valider"
  | "exports:creer"
  | "dossiers:lire"
  | "dossiers:modifier"
  | "dossiers:statuts"
  | "dossiers:pieces:lire"
  | "dossiers:pieces:ajouter"
  | "dossiers:pieces:telecharger"
  | "demandes:lire"
  | "demandes:extrait"
  | "demandes:reattribution"
  | "demandes:transitions";

export type PermissionDecision = boolean | "unknown";

export const PERMISSION_MATRIX: Record<Role, Record<Permission, PermissionDecision>> = {
  AGENT_CONTROLE: {
    "parcelles:rechercher": true,
    "parcelles:lire": true,
    "parcelles:historique": true,
    "couches:lire": true,
    "imports:lire": true,
    "imports:creer": "unknown", // Q2 : création d'import réservée à quel rôle ?
    "imports:valider": false, // validation = autorité (persona 2)
    "exports:creer": "unknown", // Q3 : export ouvert à qui ?
    "dossiers:lire": "unknown", // Q4 : l'agent voit-il le dossier ?
    "dossiers:modifier": false,
    "dossiers:statuts": false,
    "dossiers:pieces:lire": "unknown",
    "dossiers:pieces:ajouter": false,
    "dossiers:pieces:telecharger": "unknown",
    "demandes:lire": "unknown", // Q5
    "demandes:extrait": "unknown",
    "demandes:reattribution": "unknown",
    "demandes:transitions": false,
  },
  AUTORITE_VALIDATION: {
    "parcelles:rechercher": true,
    "parcelles:lire": true,
    "parcelles:historique": true,
    "couches:lire": true,
    "imports:lire": true,
    "imports:creer": "unknown",
    "imports:valider": true, // cœur du persona 2
    "exports:creer": "unknown",
    "dossiers:lire": "unknown", // Q4
    "dossiers:modifier": false,
    "dossiers:statuts": false,
    "dossiers:pieces:lire": "unknown",
    "dossiers:pieces:ajouter": false,
    "dossiers:pieces:telecharger": "unknown",
    "demandes:lire": "unknown",
    "demandes:extrait": false,
    "demandes:reattribution": false,
    "demandes:transitions": "unknown", // Q6 : transitions de demandes = autorité ou gestionnaire ?
  },
  GESTIONNAIRE_DOSSIERS: {
    "parcelles:rechercher": true,
    "parcelles:lire": true,
    "parcelles:historique": "unknown", // Q7
    "couches:lire": true,
    "imports:lire": "unknown",
    "imports:creer": false,
    "imports:valider": false,
    "exports:creer": "unknown",
    "dossiers:lire": true,
    "dossiers:modifier": true,
    "dossiers:statuts": true,
    "dossiers:pieces:lire": true,
    "dossiers:pieces:ajouter": true,
    "dossiers:pieces:telecharger": true,
    "demandes:lire": true,
    "demandes:extrait": true,
    "demandes:reattribution": true,
    "demandes:transitions": "unknown", // Q6
  },
  UTILISATEUR_AUTORISE: {
    "parcelles:rechercher": true,
    "parcelles:lire": true,
    "parcelles:historique": false,
    "couches:lire": true,
    "imports:lire": false,
    "imports:creer": false,
    "imports:valider": false,
    "exports:creer": "unknown", // Q3
    "dossiers:lire": false, // données sensibles : pas d'accès dossier par défaut
    "dossiers:modifier": false,
    "dossiers:statuts": false,
    "dossiers:pieces:lire": false,
    "dossiers:pieces:ajouter": false,
    "dossiers:pieces:telecharger": false,
    "demandes:lire": true, // uniquement ses propres demandes (filtrage API)
    "demandes:extrait": "unknown", // Q8 : l'utilisateur peut-il demander un extrait ?
    "demandes:reattribution": "unknown", // Q8
    "demandes:transitions": false,
  },
  ADMIN: {
    "parcelles:rechercher": true,
    "parcelles:lire": true,
    "parcelles:historique": true,
    "couches:lire": true,
    "imports:lire": true,
    "imports:creer": "unknown", // Q9 : l'admin hérite-t-il de tout, ou accès transversal contrôlé seulement ?
    "imports:valider": "unknown", // Q9
    "exports:creer": "unknown",
    "dossiers:lire": "unknown", // Q9 : accès transversal contrôlé ≠ lecture systématique des dossiers
    "dossiers:modifier": "unknown",
    "dossiers:statuts": "unknown",
    "dossiers:pieces:lire": "unknown",
    "dossiers:pieces:ajouter": "unknown",
    "dossiers:pieces:telecharger": "unknown",
    "demandes:lire": "unknown",
    "demandes:extrait": "unknown",
    "demandes:reattribution": "unknown",
    "demandes:transitions": "unknown",
  },
};

/** Questions ouvertes consignées (à trancher via OpenAPI / tests d'autorisation API). */
export const OPEN_QUESTIONS: Array<{ id: string; question: string; impact: string }> = [
  { id: "Q2", question: "Qui peut créer un import (POST /api/v1/imports) ?", impact: "Masque le bouton d'import si incertain." },
  { id: "Q3", question: "Qui peut créer un export (POST /api/v1/exports/parcelles) ?", impact: "Masque l'action d'export si incertaine." },
  { id: "Q4", question: "Quels rôles peuvent lire un dossier et ses pièces ?", impact: "Accès dossier masqué par défaut hors GESTIONNAIRE_DOSSIERS." },
  { id: "Q5", question: "L'agent de contrôle voit-il les demandes ?", impact: "Liste des demandes masquée si incertaine." },
  { id: "Q6", question: "Qui peut faire les transitions de demandes ?", impact: "Boutons de transition masqués si incertains." },
  { id: "Q7", question: "Le gestionnaire voit-il l'historique parcelle ?", impact: "Lien historique masqué si incertain." },
  { id: "Q8", question: "L'utilisateur autorisé peut-il créer extrait / réattribution ?", impact: "Formulaires masqués si incertains." },
  { id: "Q9", question: "ADMIN = tous les droits ou accès transversal contrôlé seulement ?", impact: "L'admin ne reçoit pas automatiquement tous les droits dans l'UI." },
];

/** Vrai uniquement si le droit est explicitement autorisé. "unknown" et false → masqué. */
export function can(roles: readonly Role[], permission: Permission): boolean {
  if (roles.length === 0) return false;
  return roles.some((r) => PERMISSION_MATRIX[r]?.[permission] === true);
}

/** Indique si l'action est masquée faute de spécification (pour l'aide contextuelle). */
export function isUncertain(roles: readonly Role[], permission: Permission): boolean {
  if (roles.length === 0) return false;
  return roles.some((r) => PERMISSION_MATRIX[r]?.[permission] === "unknown");
}
