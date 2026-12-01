# SysCad Frontend — Design Thinking

> Prototype frontend SysCad (consultation cadastrale et gestion administrative des dossiers de parcelles au Sénégal).
> Interface en français. Données de démonstration fictives (étiquetées DEMO) : ne constituent ni un titre, ni une décision, ni une preuve de propriété.
> Aucune donnée foncière réelle n'est inventée. Aucune promesse juridique.

## 1. Empathie — proto-personas (provisoires, à valider sur le terrain)

Ces personas sont des hypothèses de travail. Ils ne remplacent pas une recherche de terrain et leurs réponses ne sont pas inventées.

### P1 — Agent de contrôle
- **Objectifs** : rechercher une parcelle, contrôler ses attributs et sa géométrie, suivre un import, documenter les anomalies.
- **Contexte** : bureau ou terrain, ordinateur/tablette, réseau parfois lent.
- **Irritants (hypothèses)** : vocabulaire métier incertain, erreurs API peu explicites, carte difficile à utiliser au clavier.
- **Aisance numérique** : moyenne à élevée.
- **Accessibilité** : besoin de contraste, focus visible, alternative à la carte.
- **Conséquence d'une erreur** : anomalie mal documentée, contrôle incomplet.

### P2 — Autorité de validation
- **Objectifs** : consulter l'historique, comparer les versions, valider ou rejeter un lot selon ses droits.
- **Contexte** : bureau, décisions tracées.
- **Irritants** : comparaison de versions peu lisible, confirmation insuffisante avant décision irréversible.
- **Conséquence d'une erreur** : validation abusive ou rejet injustifié.

### P3 — Gestionnaire de dossiers
- **Objectifs** : ouvrir un dossier, vérifier les pièces, mettre à jour un statut, traiter extrait / réattribution.
- **Contexte** : bureau, pièces volumineuses, conflits d'édition possibles (ETag).
- **Irritants** : perte de saisies en cas d'erreur, upload sans progression, double envoi.
- **Conséquence d'une erreur** : pièce manquante, statut incorrect, double demande.

### P4 — Utilisateur autorisé
- **Objectifs** : consulter les parcelles, suivre uniquement ses propres demandes.
- **Contexte** : accès limité, données de contact privées.
- **Irritants** : crainte d'exposer ses données, messages d'erreur techniques.
- **Conséquence d'une erreur** : exposition de données d'autrui, perte de confiance.

### P5 — Administrateur
- **Objectifs** : accès transversal contrôlé, opérations d'administration prévues par les services.
- **Contexte** : accès privilégié, traçabilité.
- **Irritants** : périmètre exact des droits incertain (Q9).
- **Conséquence d'une erreur** : accès excessif.

### Questions de recherche à valider avec de vrais utilisateurs (sans inventer les réponses)
- Q-R1 : Quels termes métier utilisez-vous pour « parcelle », « dossier », « extrait », « réattribution » ? Les libellés de statuts de l'interface correspondent-ils ?
- Q-R2 : Quelles sont vos 3 tâches les plus fréquentes ? Leur ordre de priorité ?
- Q-R3 : Quelles informations considérez-vous sensibles ? Qui ne doit jamais les voir ?
- Q-R4 : Comment travaillez-vous en réseau lent ou intermittent ? Quelles erreurs rencontrez-vous ?
- Q-R5 : Utilisez-vous la carte ou la liste en priorité ? Sur quel appareil ?
- Q-R6 : Quelles pièces joignez-vous aux dossiers ? Quels formats et tailles ?
- Q-R7 : Comment comprenez-vous les messages 403/404/409/413/429 ? Sont-ils actionnables ?

## 2. Définition — « Comment pourrions-nous… »

| Persona | « Comment pourrions-nous… » |
|---|---|
| P1 | …rechercher et contrôler une parcelle (attributs + géométrie) sans dépendre uniquement de la carte ? |
| P2 | …comparer l'historique et décider de valider/rejeter en connaissance de cause, sans erreur irréversible ? |
| P3 | …mettre à jour un dossier, ses statuts et ses pièces sans perdre les saisies ni créer de doublons ? |
| P4 | …consulter les parcelles et suivre ses propres demandes sans exposer ses données de contact ? |
| P5 | …exercer un accès transversal contrôlé sans recevoir automatiquement tous les droits ? |
| Tous | …ouvrir une session et savoir immédiatement quel rôle est actif ? |
| Tous | …comprendre les états chargement/vide/réussite/validation requise/accès refusé/session expirée/panne réseau sans perdre les saisies ? |

**Priorisation** : (1) session + rôle visible, (2) recherche + carte/liste synchronisées, (3) détail + historique, (4) dossier + pièces, (5) demandes, (6) imports + validation, (7) états d'erreur fiables.

### Disponible dans les API actuelles vs non garanti/absent

**Disponible (contrats à lire à l'exécution via `/docs/traitement.json` et `/docs/dossiers.json`)** : parcelles, détail, couches/GeoJSON, historique, imports/suivi/validation, exports, dossiers, demandes et pièces selon routes et rôles (voir `docs/API_CONTRACTS.md`).

**Non garanti ou absent — jamais simulé comme opérationnel** :
- Tuiles cartographiques / service de fond de carte : fond neutre par défaut, aucune source externe sans configuration explicite et autorisée.
- Données cadastrales de production : absentes (démonstration uniquement).
- Production réelle de fichiers d'export/extrait : non garantie ; l'interface ne prétend pas la produire.
- Notifications : absentes.
- Administration des utilisateurs : absente (gérée côté Keycloak/services, pas dans ce frontend).

## 3. Idéation — concepts de navigation et de carte

### Concept A — Application administrative classique (retenu)
Navigation latérale persistante (grand écran) / compacte (tablette), barre supérieure (fil d'Ariane, recherche, rôle/compte, déconnexion), liste et carte synchronisées, panneau de détails séparé, filtres visibles et réinitialisables, confirmations pour actions destructives/métier, aucun bouton désactivé sans raison intelligible.

| Critère | Évaluation |
|---|---|
| Facilité d'apprentissage | Élevée (patrons connus) |
| Efficacité | Élevée (tâches administratives répétitives) |
| Accessibilité | Élevée (landmarks, clavier, table alternative) |
| Risque d'erreur | Faible (actions explicites, confirmations) |

### Concept B — Carte plein écran immersive (écarté)
Carte plein écran, panneaux flottants, menu radial, actions contextuelles sur la carte.

| Critère | Évaluation |
|---|---|
| Facilité d'apprentissage | Faible (réservé aux experts SIG) |
| Efficacité | Moyenne (rapide pour experts, lente pour novices) |
| Accessibilité | Faible (cibles, contraste, clavier, dépendance à la carte) |
| Risque d'erreur | Élevé (actions masquées, erreurs de sélection) |

**Recommandation** : Concept A. Il sert des agents administratifs non experts SIG, reste utilisable sans carte et limite les erreurs.

### Système visuel
Calcite Design System (`@esri/calcite-components`) avant tout composant maison : `calcite-button`, `calcite-input`, `calcite-select`, `calcite-alert`, `calcite-chip`, `calcite-card`, `calcite-panel`, `calcite-block`, `calcite-navigation`, `calcite-tabs`, `calcite-modal`, `calcite-loader`, `calcite-pagination`, `calcite-notice`. Hiérarchie typographique claire, densité administrative, contrastes WCAG 2.2 AA, focus visible, clavier complet, messages non dépendants de la couleur (icône + texte + rôle ARIA).

Carte : Leaflet (`react-leaflet` compatible React 19 / Next 15 ; implémentation via `leaflet` + `dynamic(..., { ssr: false })` pour réduire les risques d'hydratation — voir `docs/ARCHITECTURE.md`). Données GeoJSON des API. Liste/table accessible exposant les mêmes résultats. Fond neutre sans tuiles tant qu'aucune source n'est choisie.

## 4. Prototype — écrans

Voir `docs/ARCHITECTURE.md` pour l'architecture et `src/app/` pour l'implémentation :
Connexion (Keycloak, aucune collecte locale de mot de passe) → Accueil (tâches par rôle, état du service, bannière démo, aucun KPI inventé) → Recherche/carte (filtres, pagination, synchronisation, sélection clavier/pointeur) → Détail parcelle → Historique → Dossier (statut, pièces, ETag/If-Match, 409) → Demandes (extrait/réattribution selon droits) → Imports (progression, contrôles, validation/rejet selon droits, anti-double envoi) → Profil/session (claims, expiration, déconnexion).

## 5. Test — plan d'utilisabilité léger (à exécuter avec de vrais utilisateurs)

Voir `docs/TEST_PLAN.md`. Aucun utilisateur n'a encore été consulté : les critères ci-dessous sont des objectifs à mesurer, pas des résultats.

## Hypothèses et questions ouvertes (permissions)
Voir `docs/PERMISSIONS.md` (Q2–Q9) : tout droit non spécifié est masqué dans l'UI et consigné. Le masquage UI ne remplace jamais l'autorisation backend.
