# SysCad — Matrice rôle × action

Rôles Keycloak : `ADMIN`, `AGENT_CONTROLE`, `AUTORITE_VALIDATION`, `UTILISATEUR_AUTORISE`, `GESTIONNAIRE_DOSSIERS`.

Principe : si un droit n'est pas spécifié par le contrat OpenAPI / les services, l'action est **masquée** dans l'UI et la question est consignée ci-dessous. Le masquage UI améliore l'expérience mais **ne remplace jamais** l'autorisation backend : l'API valide signature, issuer, expiration, audience et rôle à chaque appel.

Légende : ✅ autorisé (d'après le persona) · ❌ refusé · ❓ non spécifié → masqué + question.

| Action | AGENT_CONTROLE | AUTORITE_VALIDATION | GESTIONNAIRE_DOSSIERS | UTILISATEUR_AUTORISE | ADMIN |
|---|---|---|---|---|---|
| parcelles:rechercher | ✅ | ✅ | ✅ | ✅ | ✅ |
| parcelles:lire | ✅ | ✅ | ✅ | ✅ | ✅ |
| parcelles:historique | ✅ | ✅ | ❓ Q7 | ❌ | ✅ |
| couches:lire | ✅ | ✅ | ✅ | ✅ | ✅ |
| imports:lire | ✅ | ✅ | ❓ | ❌ | ✅ |
| imports:creer | ❓ Q2 | ❓ | ❌ | ❌ | ❓ Q9 |
| imports:valider | ❌ | ✅ | ❌ | ❌ | ❓ Q9 |
| exports:creer | ❓ Q3 | ❓ | ❓ | ❓ Q3 | ❓ |
| dossiers:lire | ❓ Q4 | ❓ Q4 | ✅ | ❌ | ❓ Q9 |
| dossiers:modifier | ❌ | ❌ | ✅ | ❌ | ❓ Q9 |
| dossiers:statuts | ❌ | ❌ | ✅ | ❌ | ❓ Q9 |
| dossiers:pieces:lire | ❓ Q4 | ❓ Q4 | ✅ | ❌ | ❓ Q9 |
| dossiers:pieces:ajouter | ❌ | ❌ | ✅ | ❌ | ❓ Q9 |
| dossiers:pieces:telecharger | ❓ Q4 | ❓ Q4 | ✅ | ❌ | ❓ Q9 |
| demandes:lire | ❓ Q5 | ❓ | ✅ | ✅ (ses propres) | ❓ |
| demandes:extrait | ❓ | ❌ | ✅ | ❓ Q8 | ❓ |
| demandes:reattribution | ❓ | ❌ | ✅ | ❓ Q8 | ❓ |
| demandes:transitions | ❌ | ❓ Q6 | ❓ Q6 | ❌ | ❓ |

## Questions ouvertes (à trancher via OpenAPI + tests d'autorisation API)
- **Q2** : Qui peut créer un import (`POST /api/v1/imports`) ?
- **Q3** : Qui peut créer un export (`POST /api/v1/exports/parcelles`) ?
- **Q4** : Quels rôles peuvent lire un dossier et ses pièces ?
- **Q5** : L'agent de contrôle voit-il les demandes ?
- **Q6** : Qui peut faire les transitions de demandes (`POST .../transitions`) ?
- **Q7** : Le gestionnaire voit-il l'historique parcelle ?
- **Q8** : L'utilisateur autorisé peut-il créer extrait / réattribution ?
- **Q9** : `ADMIN` = tous les droits ou accès transversal contrôlé seulement ? (L'admin ne reçoit pas automatiquement tous les droits dans l'UI.)

## Implémentation
- Source de vérité UI : `src/lib/permissions.ts` (`PERMISSION_MATRIX`, `can()`, `isUncertain()`).
- Extraction des rôles depuis les claims signées uniquement : `src/lib/constants.ts` (`extractRoles`) — `realm_access.roles`, `resource_access.<client>.roles`, `roles`. Jamais depuis un formulaire ou un en-tête navigateur.
- Tests : `tests/permissions.test.ts`.
