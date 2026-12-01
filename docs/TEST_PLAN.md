# SysCad — Plan de test d'utilisabilité léger

> Aucun utilisateur n'a encore été consulté. Les critères ci-dessous sont des objectifs à mesurer, pas des résultats. Ne pas prétendre que les utilisateurs ont déjà été consultés.

## Participants
5 participants (un par persona : agent de contrôle, autorité de validation, gestionnaire de dossiers, utilisateur autorisé, administrateur), en mode démonstration (simulateur de rôle) si le backend n'est pas disponible, sinon avec de vrais comptes Keycloak.

## Tâches observables (par persona)
- **P1 Agent** : rechercher une parcelle par référence, ouvrir son détail, vérifier attributs + géométrie, suivre un import, documenter une anomalie.
- **P2 Autorité** : ouvrir l'historique d'une parcelle, comparer deux versions, valider puis (autre lot) rejeter un import.
- **P3 Gestionnaire** : ouvrir un dossier, vérifier les pièces, changer un statut, créer une demande d'extrait puis une réattribution.
- **P4 Utilisateur** : rechercher une parcelle, ouvrir son détail, suivre ses propres demandes, vérifier que ses données de contact ne sont pas exposées.
- **P5 Admin** : vérifier son périmètre d'accès transversal, identifier les actions masquées.

## Questions neutres (sans orienter la réponse)
- « Que venez-vous de faire ? » / « Qu'attendiez-vous à voir ? »
- « Qu'avez-vous compris de ce message ? » / « Que feriez-vous ensuite ? »
- « Qu'est-ce qui vous a semblé clair / confus ? »

## Critères de réussite (à mesurer)
- **Compréhension** : l'utilisateur explique correctement le résultat de sa tâche (oui/non).
- **Erreurs** : nombre d'erreurs critiques (action irréversible erronée, perte de saisies, accès à une donnée interdite).
- **Temps** : temps par tâche (comparaison entre participants, pas de seuil absolu inventé).
- **Confiance** : note 1–5 « Je suis confiant dans le résultat » après chaque tâche.

## Scénarios techniques obligatoires
- Navigation clavier complète et lecteur d'écran (NVDA/VoiceOver) : aucune action impossible au clavier, focus visible, annonces de progression.
- Écrans 320 px, tablette (768–1024 px) et bureau : liste utilisable sans carte sur petite largeur.
- Connexion, expiration de session, déconnexion, accès interdit (403) : messages compris, saisies conservées.
- Recherche sans résultat, erreur API, réseau lent (throttling), 429 avec délai, conflit ETag (409) : reprise sans double création.
- Lecture GeoJSON, sélection carte/liste synchronisée, alternative sans carte : mêmes résultats, même sélection.
- Droits vérifiés par API (appels directs avec chaque rôle), pas seulement par l'affichage : 403 attendus là où l'UI masque.
- Upload interrompu, fichier trop volumineux (413), reprise sans double création (clé d'idempotence).

## Tests automatisés ciblés (ce dépôt)
- `npm test` (Vitest) : matrice des permissions, extraction des rôles Keycloak, mapping des erreurs Problem Details, formatage fr-FR, étiquetage DEMO des données fictives, intégrité GeoJSON. Voir `tests/`.
- Vérifications manuelles avant release : `npm run typecheck`, `npm run build`, parcours clavier complet, test 320 px / tablette / bureau, test avec et sans backend (mode démo vs réel).

## Itération
Consigner chaque échec (tâche, écran, message) dans un journal, prioriser par gravité (perte de données > blocage > confusion > cosmétique), corriger, puis re-tester avec de nouveaux participants. Mettre à jour `docs/DESIGN_THINKING.md` (hypothèses) et `docs/PERMISSIONS.md` (questions Q2–Q9) à chaque apprentissage.
