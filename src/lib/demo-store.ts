import "server-only";
import { DEMO_DOSSIER, DEMO_DEMANDES, DEMO_IMPORTS } from "./demo-data";

/**
 * Magasin mémoire de démonstration (BFF uniquement).
 * Les mutations en mode démo restent LOCALES au serveur Next.js et ne sont
 * jamais transmises à l'API : l'interface l'indique explicitement.
 * Réinitialisé à chaque redémarrage — comportement attendu en démo.
 */

export const demoStore = {
  dossier: structuredClone(DEMO_DOSSIER),
  demandes: structuredClone(DEMO_DEMANDES),
  imports: structuredClone(DEMO_IMPORTS),
};
