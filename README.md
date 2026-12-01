# SysCad Frontend — Prototype

Prototype frontend web pour **SysCad**, système de consultation cadastrale et de gestion administrative des dossiers de parcelles au Sénégal.

> Interface en français. Données de **démonstration** fictives (étiquetées DEMO) : ne constituent ni un titre, ni une décision, ni une preuve de propriété. Aucune donnée foncière réelle n'est inventée.

## Démarrage rapide

```bash
cp .env.example .env.local
# Éditer .env.local : SESSION_PASSWORD (32 caractères minimum, aléatoire)
# Générer : openssl rand -base64 32
npm install
npm run dev        # http://localhost:3000
```

Par défaut `SYSCAD_DEMO_MODE=true` : l'application fonctionne sans backend (données fictives étiquetées + simulateur de rôle sur la page Connexion / Profil). Pour le mode réel, démarrez Keycloak (`http://localhost:8082/realms/syscad`, client public `syscad-frontend`) et la gateway SysCad (`http://localhost:8000`), puis définissez `SYSCAD_DEMO_MODE=false`.

## Vérifications

```bash
npm test           # tests ciblés (Vitest)
npm run typecheck  # TypeScript strict
npm run build      # build de production
```

## État d'exécution observé

Les logs du 2026-12-01 montrent Next.js 15.5.29 prêt et plusieurs pages/routes compilées et servies, notamment recherche, parcelles, historique, imports et profil. Le parcours observé a utilisé `POST /api/auth/demo` (200) : il s'agit d'une session de démonstration, pas d'une authentification Keycloak réelle. Les réponses 200 de `/api/v1/*` ne prouvent donc pas que les microservices réels ont traité les requêtes.

Point à suivre : `/api/docs/traitement.json` a répondu 401 tandis que `/api/docs/dossiers.json` a répondu 200. Le flux OIDC réel, le mode strict et l'origine des réponses API doivent être vérifiés séparément.

## Documentation
- `docs/DESIGN_THINKING.md` — empathie (5 proto-personas), définition (« Comment pourrions-nous… »), idéation (2 concepts comparés), test.
- `docs/PERMISSIONS.md` — matrice rôle × action (5 rôles Keycloak) et questions ouvertes Q2–Q9.
- `docs/ARCHITECTURE.md` — BFF, OIDC PKCE, Calcite, Leaflet, erreurs, accessibilité.
- `docs/API_CONTRACTS.md` — chemins `/api/v1` et contrats `/docs/*.json`.
- `docs/TEST_PLAN.md` — plan d'utilisabilité léger (à exécuter avec de vrais utilisateurs).
- `docs/LIMITES.md` — limites connues et étapes suivantes.

## Principes non négociables
- Le navigateur ne voit jamais les tokens (cookie HttpOnly chiffré, BFF serveur).
- Le masquage UI ne remplace jamais l'autorisation backend.
- Aucune fonction non garantie (tuiles, production d'export/extrait, notifications, admin utilisateurs) n'est simulée comme opérationnelle.
- Une erreur n'est jamais transformée en succès vide silencieux.
