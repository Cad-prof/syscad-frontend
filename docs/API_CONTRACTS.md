# SysCad — Contrats API à intégrer

Les payloads ne sont **jamais** déduits des seuls noms de routes : ils sont lus à l'exécution via `GET /docs/traitement.json` et `GET /docs/dossiers.json` (relais BFF : `/api/docs/...`, page « Contrats API » de l'application). Les chemins `/api/v1` et les chemins exacts de la gateway sont préservés.

## Traitement
- `GET /api/v1/parcelles` — recherche (filtres : référence, commune, statut, bbox ; pagination)
- `GET /api/v1/parcelles/{id}` — détail
- `GET /api/v1/parcelles/{id}/historique` — historique
- `GET /api/v1/couches/parcelles` — couche
- `GET /api/v1/couches/parcelles/geojson` — GeoJSON
- `GET /api/v1/imports` — liste des imports
- `GET /api/v1/imports/{id}` — détail d'un import (contrôles)
- `POST /api/v1/imports/{id}/validation` — décision de validation/rejet (rôles habilités)
- `POST /api/v1/exports/parcelles` — export (rôles à confirmer, Q3)

## Dossiers
- `GET /api/v1/parcelles/{id}/dossier` — lecture du dossier
- `PUT /api/v1/parcelles/{id}/dossier` — modification (ETag/If-Match quand prévu)
- `GET /api/v1/parcelles/{id}/dossier/historique` — historique du dossier
- `POST /api/v1/parcelles/{id}/dossier/statuts` — changement de statut
- `POST /api/v1/parcelles/{id}/dossier/pieces` — ajout de pièce (multipart)
- `GET /api/v1/parcelles/{id}/dossier/pieces/{pieceId}` — téléchargement de pièce
- `GET /api/v1/parcelles/{id}/demandes` — liste des demandes
- `POST /api/v1/parcelles/{id}/demandes/extrait-plan` — demande d'extrait
- `POST /api/v1/parcelles/{id}/demandes/reattribution` — demande de réattribution
- `GET /api/v1/parcelles/{id}/demandes/{demandeId}` — détail d'une demande
- `POST /api/v1/parcelles/{id}/demandes/{demandeId}/transitions` — transitions (rôles à confirmer, Q6)

## Codes HTTP et Problem Details
Utiliser les codes et réponses Problem Details du serveur. Traiter `401` (renouvellement puis connexion), `403` (accès refusé), `404` (introuvable), `409` (conflit/ETag), `413` (taille), `429` (délai `Retry-After`), `5xx` (réessayable). Ne jamais transformer une erreur en succès vide silencieux. Utiliser `ETag`/`If-Match` pour les modifications optimistes quand le contrat le prévoit. Ne jamais journaliser de données personnelles, corps de dossier, fichiers ou tokens.

## Points bloquants / à confirmer dans les contrats
- Format exact du multipart d'upload d'import (`POST /api/v1/imports`) : champ, extensions acceptées, taille max côté gateway.
- Schémas JSON exacts (noms de champs, pagination, filtres acceptés, bbox format).
- Rôles autorisés par route (voir `docs/PERMISSIONS.md`, Q2–Q9).
- Production réelle de fichiers d'export/extrait : non garantie — ne pas simuler.
