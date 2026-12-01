# SysCad Frontend — Architecture et décisions

## Stack
- Next.js App Router (15), TypeScript strict, React 19.
- Calcite Design System (`@esri/calcite-components` 3.x) — composants Calcite avant composants maison.
- Leaflet 1.9 + `react-leaflet` 5 (compatible React 19). Implémentation : chargement dynamique côté client (`dynamic(..., { ssr: false })` + `import("leaflet")` dans `useEffect`) pour éviter les erreurs d'hydratation SSR. Les géométries viennent des API GeoJSON.
- `openid-client` 6 + `iron-session` 8 (voir Authentification).
- `zod` pour la validation des formulaires côté client (la validation serveur reste l'autorité).
- Vitest pour les tests ciblés (`npm test`).

## Architecture BFF
```
Navigateur ──(cookies HttpOnly, même origine)──▶ Next.js (BFF)
                                                    │  Authorization: Bearer <access_token>
                                                    ▼
                                              Nginx / Gateway SysCad (http://localhost:8000)
                                                    │
                                                    ▼
                                              Microservices SysCad
```
- Le navigateur ne communique qu'avec le serveur Next.js. Les appels API passent par des handlers serveur dédiés (`src/app/api/v1/[...path]/route.ts`) vers Nginx.
- Les chemins `/api/v1` sont préservés : le navigateur appelle `/api/v1/parcelles`, le BFF relaie vers `SYSCAD_API_URL/api/v1/parcelles`.
- Contrats OpenAPI : `GET /docs/traitement.json` et `GET /docs/dossiers.json` relaisés par `src/app/api/docs/[...path]/route.ts`. Les payloads ne sont jamais déduits des seuls noms de routes.
- Santé : `GET /api/health` (état du service pour l'accueil, sans révéler d'URL interne).

## Authentification Keycloak (OIDC Authorization Code + PKCE S256)
- Client public `syscad-frontend` : **aucun secret client** côté frontend, aucun identifiant Keycloak stocké dans l'application.
- Choix de bibliothèque : `openid-client` v6 (maintenu par panva, implémentation de référence OAuth 2.0 / OIDC) + `iron-session` (cookie HttpOnly chiffré). Alternatives écartées : next-auth/Auth.js (abstraction masquant PKCE/audience/renouvellement, moins adapté à un BFF qui relaie `Bearer`) ; `@react-keycloak/web` (token côté navigateur, contraire à l'exigence).
- Flux : `GET /api/auth/login` → découverte OIDC (`KEYCLOAK_ISSUER`), génération `code_verifier`/`code_challenge` S256 + `state`/`nonce`, redirection vers Keycloak avec `audience=syscad-api` → `GET /api/auth/callback` (vérification `state`/`nonce`, échange du code) → session chiffrée → redirection vers la page demandée.
- Tokens : stockés **uniquement** dans le cookie `syscad_session` (HttpOnly, Secure en production, SameSite=Lax, chiffré par `SESSION_PASSWORD`). Jamais dans `localStorage`, `sessionStorage`, URL, logs ou code navigateur. `GET /api/auth/session` ne renvoie jamais les tokens.
- Renouvellement : si l'access token est expiré ou si l'API répond 401, le BFF tente **un** renouvellement via le refresh token puis réessaie ; sinon 401 → retour à la connexion (`?error=session_expiree`).
- Déconnexion : `POST /api/auth/logout` tente le RP-initiated logout Keycloak (`id_token_hint` + `post_logout_redirect_uri`) si `end_session_endpoint` est disponible, sinon déconnexion locale. Le cookie est toujours détruit.
- CSRF : les routes mutantes du BFF exigent `x-csrf-token` == jeton de session (double-submit) + contrôle d'origine en production. Les mutations utilisent aussi `Idempotency-Key` (anti-double envoi) et `If-Match`/`ETag` quand le contrat le prévoit.
- Rôles : extraits des claims signées (`realm_access.roles`, `resource_access.<client>.roles`, `roles`). Jamais depuis un formulaire ou un en-tête navigateur. L'API reste l'autorité finale (signature, issuer, expiration, audience `syscad-api`).

## Configuration (variables d'environnement uniquement)
Voir `.env.example` (sans secrets). Valeurs locales par défaut :
- `KEYCLOAK_ISSUER=http://localhost:8082/realms/syscad`, `KEYCLOAK_CLIENT_ID=syscad-frontend`, `KEYCLOAK_AUDIENCE=syscad-api`
- `SYSCAD_API_URL=http://localhost:8000`, `APP_BASE_URL=http://localhost:3000`
- `SESSION_PASSWORD` (32 caractères minimum, aléatoire)
- `SYSCAD_DEMO_MODE=true` (données fictives étiquetées + simulateur de rôle ; `false` = mode réel strict)
- `NEXT_PUBLIC_MAP_TILE_URL=` (vide = fond neutre, **aucun appel externe** ; renseigner uniquement une source explicitement autorisée)

## Gestion des erreurs (BFF + client)
Problem Details (RFC 9457) transmis tels quels. Mapping client (`src/lib/api-client.ts`) :
- 401 → renouvellement BFF puis retour connexion · 403 → accès refusé · 404 → introuvable · 409 → conflit/ETag (rechargement, pas d'écrasement) · 413 → taille · 429 → délai `Retry-After` · 5xx/réseau → erreur réessayable, saisies conservées.
- Une erreur n'est jamais transformée en succès vide silencieux. Aucune donnée personnelle, corps de dossier, fichier ou token n'est journalisé.

## Mode démonstration
Si `SYSCAD_DEMO_MODE=true` et aucune session OIDC (ou session démo), le BFF sert des données fictives étiquetées `DEMO` (`src/lib/demo-data.ts`) avec l'en-tête `X-SysCad-Demo: true` et la bannière constante dans l'UI. Les mutations démo restent **locales** au serveur Next.js (`src/lib/demo-store.ts`, mémoire, réinitialisé au redémarrage) et sont étiquetées « non transmises à l'API ». Le simulateur de rôle (`POST /api/auth/demo`) n'a aucune valeur d'autorisation réelle. Si `SYSCAD_DEMO_MODE=false`, la démo est désactivée (403) et les erreurs backend sont affichées telles quelles.

## Observation locale (2026-12-01)
Les logs de développement montrent le serveur Next.js 15.5.29 prêt et des pages/routes servies, dont recherche, parcelles, historique, imports, profil et contrats. Le log contient `POST /api/auth/demo` (200) : le parcours observé est en mode démo. Les réponses HTTP 200 des routes `/api/v1/*` ne prouvent donc pas que la gateway et les microservices ont fourni ces données.

Dans ces mêmes logs, `/api/docs/traitement.json` renvoie 401 et `/api/docs/dossiers.json` renvoie 200. Cette différence est un point de suivi; ne pas en supposer la cause. Les logs ne démontrent ni le parcours OIDC Keycloak réel, ni un build production, ni des tests d'utilisabilité.

## Accessibilité et qualité
WCAG 2.2 AA : skip-link, landmarks, focus visible, clavier sans piège, focus restauré après dialogue, lecteur d'écran (labels, descriptions, `aria-live`, `role=status/alert`), formulaires avec format/taille max, validation client + serveur, valeurs conservées en cas d'erreur, erreurs exposées au champ, liste utilisable sans carte sur petite largeur, aucune action dépendant uniquement de la carte, aucune donnée personnelle dans notifications/titres/URL/logs, actions métier idempotentes/anti-double-clic, confirmations descriptives pour validation/rejet/changement de statut/réattribution.

## Décisions notables
- Leaflet via `import("leaflet")` dynamique plutôt que `react-leaflet` en SSR : même bibliothèque, moins de risques d'hydratation ; `react-leaflet` reste installé et compatible si une migration déclarative est souhaitée.
- Calcite chargé dynamiquement côté client (`defineCustomElements`) avec repli CSS lisible hors-ligne.
- Middleware d'aiguillage (`src/middleware.ts`) : sans cookie de session → redirection connexion (sauf routes publiques). Le contrôle fin reste côté BFF/API.
