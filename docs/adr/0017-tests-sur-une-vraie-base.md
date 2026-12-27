# ADR-017 — Tests sur une vraie base

- **Date** : 23/12/2026
- **Statut** : acceptée ; à présenter à Dimitri

## Contexte

- US 1 → le premier code qui écrit en base : `PrismaUsersRepository` (l'utilisateur et son jeton en une transaction ; e-mail déjà pris → `null`).
- À prouver → le vrai refus de PostgreSQL (erreur P2002 de Prisma) et l'annulation de la transaction ; un faux Prisma ne le prouve pas.
- Aujourd'hui → les tests avec une base (`backend/test/*.e2e-spec.ts`) visent la base de dev sur le Mac (`backend/.env`) ; dans la CI, une base sans tables (bloc `services:` de `ci.yml`, aucune migration lancée).
- Dimitri (16/12) → "Testcontainers ou un compose de test" ; l'essentiel : tester sans toucher la production.

## Options envisagées

- Faux `PrismaService` (tests unitaires) → rapide, sans base ; mais il rejoue ce qu'on suppose de Prisma (ex. `meta.target`, absent avec l'adaptateur PostgreSQL).
- Base de dev → rien à installer ; mais les tests écrivent dans les données de dev.
- Testcontainers → une base créée par le code des tests à chaque lancement ; surtout utilisé en Java ; les conteneurs sont cachés derrière le code.
- `docker-compose.test.yml` → une base à part, la même sur le Mac et dans la CI ; visible avec les commandes Docker habituelles.

## Décision

Un `docker-compose.test.yml` : une base PostgreSQL 18 à part, pour tous les tests qui touchent une base.

```mermaid
flowchart TD
  M["Mac ou CI"] -->|"1. docker compose -f docker-compose.test.yml up -d --wait"| D[("Base de test<br/>port 5434, en mémoire")]
  M -->|"2. npm run test:e2e"| V["Vitest<br/>vitest.config.e2e.ts"]
  V -->|"3. prisma migrate deploy<br/>test/global-setup.ts"| D
  V -->|"4. tests de l'API et des repositories"| D
  X[("Base de dev<br/>port 5433")] -.-x|"jamais touchée"| V
```

- 3 niveaux → unitaires (`*.spec.ts` : sans base, fausses versions des ports) ; avec une base (`*.e2e-spec.ts` : l'API entière et les repositories) ; navigateur (Playwright, plus tard).
- Base de test → `postgres:18-alpine`, port 5434 sur 127.0.0.1, données en mémoire (`tmpfs`) : vidée à chaque arrêt.
- Adresse → écrite une seule fois, dans `backend/vitest.config.e2e.ts` ; elle passe devant `backend/.env` → la base de dev est hors d'atteinte.
- Tables → `backend/test/global-setup.ts` lance `prisma migrate deploy` avant le premier test → les migrations sont testées comme en production.
- CI → le même fichier remplace le bloc `services:` de `ci.yml`.
- Mot de passe de test → en clair dans le dépôt : la base est jetable, vide, joignable seulement depuis la machine ; il ne sert nulle part ailleurs.
- Repository → un test par issue : créé, e-mail déjà pris, autre erreur.

## Conséquences

- **Ce que j'y gagne** → les vrais comportements de PostgreSQL et de Prisma testés ; la base de dev protégée ; la même commande partout ; une mise à jour de Prisma qui casse l'adaptateur → vue tout de suite.
- **Ce que ça coûte** → Docker doit tourner pour `npm run test:e2e` ; environ 5 s pour démarrer la base ; un fichier compose de plus.
- **Garde-fou** → chaque test crée ses données avec des valeurs au hasard (e-mails en `@example.com`) et les efface.
- **Plus tard** → Playwright pour le front ; plusieurs fichiers compose (dev, test, production) → une marche vers Kubernetes, pas Kubernetes.

## Sources

- [Vitest — globalSetup](https://vitest.dev/config/globalsetup)
- [Docker — tmpfs mounts](https://docs.docker.com/engine/storage/tmpfs/)
- [Docker Compose — healthcheck et ordre de démarrage](https://docs.docker.com/compose/how-tos/startup-order)
- [Prisma 7.10.0 — meta.modelName dans les erreurs P2002 des écritures imbriquées](https://newreleases.io/project/github/prisma/orm/release/7.10.0)
- [Testcontainers pour Node — global setup avec Vitest](https://node.testcontainers.org/quickstart/global-setup/)
