# SysCad — Limites connues et étapes suivantes

## Limites connues
1. **Fond de carte neutre** : aucune tuile externe tant qu'aucune source n'est choisie et autorisée (`NEXT_PUBLIC_MAP_TILE_URL` vide par défaut). La carte affiche les géométries GeoJSON sur fond neutre avec attribution explicite.
2. **Données de démonstration uniquement** : aucune donnée cadastrale de production. Toutes les références sont étiquetées `DEMO`, bannière constante, aucune valeur juridique.
3. **Production réelle de fichiers d'export/extrait** : non garantie par les services actuels — l'interface ne simule pas cette production.
4. **Notifications** : absentes (aucun service de notification branché).
5. **Administration des utilisateurs** : absente du frontend (gérée côté Keycloak/services).
6. **Format d'upload d'import** : multipart `file` vers `POST /api/v1/imports` en attente de confirmation via `/docs/traitement.json` (page Contrats API). Si le contrat diffère, l'erreur API est affichée telle quelle.
7. **Droits incertains (Q2–Q9)** : actions masquées dans l'UI en attendant la confirmation OpenAPI + tests d'autorisation API. Voir `docs/PERMISSIONS.md`.
8. **Mode démonstration** : mutations locales au serveur Next.js (mémoire, réinitialisées au redémarrage), jamais transmises à l'API. Simulateur de rôle sans valeur d'autorisation réelle.
9. **Libellés de statuts** : libellés d'affichage provisoires, à valider avec les utilisateurs (Q-R1) et aligner sur les valeurs API.
10. **Calcite hors-ligne** : si les web components ne chargent pas (hors-ligne), un repli CSS maintient la lisibilité, mais l'expérience complète requiert le bundle local.

## Étapes suivantes (priorisées)
1. Brancher un backend réel (Keycloak + gateway) et valider les contrats `/docs/*.json` ; corriger les payloads et le format d'upload.
2. Trancher Q2–Q9 via OpenAPI + tests d'autorisation par rôle (appels directs, pas seulement UI) ; mettre à jour `src/lib/permissions.ts`.
3. Choisir et autoriser une source de fond de carte (ou conserver le fond neutre) ; documenter l'attribution.
4. Exécuter le plan de test d'utilisabilité (`docs/TEST_PLAN.md`) avec de vrais utilisateurs ; itérer sur le vocabulaire, les messages d'erreur et les parcours.
5. Ajouter les tests d'intégration BFF (proxy, CSRF, renouvellement 401, ETag/409, 413/429) et les tests e2e clavier/lecteur d'écran.
6. Durcir la production : `SESSION_PASSWORD` fort, `Secure`/`SameSite` vérifiés, TLS, rate-limiting, journalisation sans données personnelles, sauvegarde des secrets hors dépôt.

## Observation d'exécution (2026-12-01)
Le serveur de développement Next.js a répondu aux routes de l'interface et du BFF dans les logs fournis. Le parcours utilise `/api/auth/demo` : cela ne valide pas OIDC réel ni les appels aux services métier. Les logs montrent aussi `/api/docs/traitement.json` en 401 et `/api/docs/dossiers.json` en 200; diagnostiquer cet écart avant de considérer les contrats API intégrés.
