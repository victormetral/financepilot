# ADR-015 — Validation des données : Zod

- **Date** : 07/12/2026
- **Statut** : acceptée ; à présenter à Dimitri

## Contexte

- US 1 → la première route qui reçoit des données : un e-mail et un mot de passe de 15 caractères au moins.
- NestJS 12 → valide avec class-validator, ou avec tout schéma au format Standard Schema (Zod, Valibot, ArkType).
- ADR-013 → une donnée fausse = une erreur 400, au format Problem Details.
- Front Angular 22 → ses formulaires (Signal Forms) acceptent aussi un schéma au format Standard Schema.

## Options envisagées

- class-validator + class-transformer → le choix historique de NestJS ; 2 paquets ; class-transformer sans nouvelle version depuis décembre 2022.
- Zod 4 + le pipe intégré à NestJS 12 → un seul schéma donne les règles et le type TypeScript.
- nestjs-zod → un paquet communautaire, inutile depuis NestJS 12.
- Valibot → plus léger, surtout utile dans le navigateur ; 12 fois moins téléchargé que Zod.

## Décision

Zod 4, avec le pipe intégré à NestJS 12 (`StandardSchemaValidationPipe`). Chaque route décrit son corps par un schéma ; le type TypeScript en est tiré (`z.infer`).

```mermaid
flowchart LR
  N["Front Angular"] -->|"1. POST /api/auth/register"| P["Pipe<br/>StandardSchemaValidationPipe"]
  P -->|"2a. schéma respecté"| C["Contrôleur"]
  P -->|"2b. schéma refusé"| F["Filtre d'exceptions<br/>(ADR-013)"]
  F -->|"3. 400 + errors (pointer + code)"| N
```

- Un fichier par schéma → `register.schema.ts`, à côté du contrôleur, avec son type.
- Champs inconnus → refusés (`z.strictObject`) : personne n'envoie `emailVerified: true` à la place de l'API.
- Erreurs → le filtre de l'ADR-013 transforme chaque erreur de Zod en `pointer` (le champ) + `code` (celui de Zod, en majuscules : `TOO_SMALL`).
- Swagger → les schémas sont convertis en OpenAPI (option `standardSchemaConverter`) ; le convertisseur est choisi et testé avec le premier code.
- Front → les mêmes règles avec Zod dans les Signal Forms (`validateStandardSchema`) ; le back reste le seul juge.

## Conséquences

- **Ce que j'y gagne** → une seule source pour les règles et le type ; une seule bibliothèque pour le front et le back ; aucun paquet NestJS en plus.
- **Ce que ça coûte** → une intégration récente dans NestJS (août 2026), avec peu d'exemples ; un convertisseur pour Swagger ; pas de `PartialType` → `.partial()` de Zod.
- **Garde-fou** → un test par règle de l'US 1 : e-mail invalide, mot de passe trop court, champ inconnu.
- **Plus tard** → un dossier de schémas partagé entre le front et le back, si les mêmes règles se répètent.

## Sources

- [NestJS — Validation (schema-based validation)](https://docs.nestjs.com/techniques/validation)
- [@nestjs/swagger 12.0.0 — standardSchemaConverter](https://newreleases.io/project/github/nestjs/swagger/release/12.0.0)
- [Stackmaven — NestJS 12 et Standard Schema](https://stackmaven.io/news/nestjs-12-esm-standard-schema/)
- [Angular — validateStandardSchema](https://angular.dev/api/forms/signals/validateStandardSchema)
