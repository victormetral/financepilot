# ADR-013 — Conventions de l'API

- **Date** : 07/12/2026
- **Statut** : acceptée ; à présenter à Dimitri

## Contexte

- Sprint 1 → les premières routes : créer un compte, confirmer l'e-mail, se connecter, se déconnecter (US 1, 2, 4).
- Un seul client → le front Angular ; front et API construits depuis le même commit (ADR-011).
- Front traduit (ADR-010) → une erreur s'affiche dans la langue du compte, jamais telle que l'API l'écrit.
- Swagger déjà en place → `/api/docs`, en local seulement.

## Options envisagées

- Format des erreurs → celui de NestJS par défaut (`statusCode` + `message`, propre à NestJS), ou Problem Details (RFC 9457, norme de l'IETF, reconnue aussi par Spring).
- Version dans l'adresse → `/api/v1` dès maintenant, ou `/api` sans version tant qu'il n'y a qu'un client.
- Contrat de l'API → un `openapi.yaml` écrit d'abord à la main (2 sources à garder d'accord), ou Swagger généré depuis le code.
- Noms des routes → des noms partout (`POST /api/sessions`), ou des noms pour les données et `/api/auth/...` pour la connexion (le modèle de la doc NestJS).

## Décision

Les erreurs suivent Problem Details (RFC 9457), avec un `code` stable que le front traduit. Pas de version dans l'adresse. Le contrat est généré depuis le code. Des noms au pluriel pour les données, `/api/auth/...` pour la connexion.

```mermaid
flowchart LR
  N["Front Angular"] -->|"1. POST /api/auth/register"| C["Contrôleur"]
  C -->|"2. erreur levée"| F["Filtre d'exceptions global"]
  F -->|"3. application/problem+json<br/>status + code"| T["ngx-translate"]
  T -->|"4. message dans la langue du compte"| U["Utilisateur"]
```

```json
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "Password found in a data breach",
  "code": "PASSWORD_PWNED"
}
```

- Erreurs → `detail` pour le développeur, jamais affiché ; une erreur de validation liste les champs dans `errors` (`pointer` + `code`, comme l'exemple de la RFC) ; une erreur 500 ne montre jamais la pile.
- Connexion ratée → la même erreur (`INVALID_CREDENTIALS`), que l'e-mail existe ou non.
- Statuts → 201 compte créé ; 200 lecture et connexion ; 204 rien à renvoyer ; 400 données invalides ; 401 pas connecté ; 403 refusé (`Origin`) ; 429 trop de tentatives.
- Routes du Sprint 1 :
  - `POST /api/auth/register` → créer un compte (US 1)
  - `POST /api/auth/verify-email` → confirmer l'e-mail (US 1, ADR-004)
  - `POST /api/auth/resend-verification` → renvoyer le lien (US 1)
  - `POST /api/auth/login` → se connecter (US 2)
  - `GET /api/auth/me` → savoir qui est connecté (le front ne lit pas le cookie `HttpOnly`)
  - `POST /api/auth/logout` → se déconnecter (US 4)
- JSON → champs en camelCase ; dates en ISO 8601, en UTC ; montants → ADR-014.
- Contrat → les schémas Zod décrivent les corps des requêtes (ADR-015) ; le plugin CLI de `@nestjs/swagger` lit les commentaires des contrôleurs (`introspectComments`).

## Conséquences

- **Ce que j'y gagne** → un format d'erreur standard, connu d'autres langages ; des erreurs traduites côté front ; une doc toujours d'accord avec le code.
- **Ce que ça coûte** → un filtre d'exceptions à écrire et à tester ; une liste de codes à tenir à jour avec les fichiers de traduction.
- **Garde-fou** → un test par cas : validation, 401, 500 sans pile ; chaque `code` a sa traduction en français et en anglais.
- **Plus tard** → `/api/v2` avec `enableVersioning` de NestJS si un 2e client arrive (appli mobile, API publique) ; les types du front générés depuis le contrat (avec l'ADR-005).

## Sources

- [RFC 9457 — Problem Details for HTTP APIs](https://rfc-editor.org/rfc/rfc9457.html)
- [NestJS — Exception filters](https://docs.nestjs.com/exception-filters)
- [Spring — Error Responses (RFC 9457)](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-rest-exceptions.html)
- [NestJS — Versioning](https://docs.nestjs.com/techniques/versioning)
- [Microsoft — Web API design best practices](https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design)
- [NestJS — OpenAPI CLI plugin](https://docs.nestjs.com/openapi/cli-plugin)
- [NestJS — Authentication](https://docs.nestjs.com/security/authentication)
- [OWASP — Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
