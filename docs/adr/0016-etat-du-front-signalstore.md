# ADR-016 — État du front : NgRx SignalStore

- **Date** : 07/12/2026
- **Statut** : acceptée ; à présenter à Dimitri
- **Remplace** : l'ADR-005 (TanStack Query, lié à React)

## Contexte

- Le front passe à Angular (ADR-009) → TanStack Query et les hooks de l'ADR-005 ne s'appliquent plus.
- ADR-001 → le front suit 3 couches : vue → store → service.
- Sprint 1 → 2 états partagés : qui est connecté (`GET /api/auth/me`) ; la liste des comptes, que la vue globale relit (US 8 → US 9).
- Projet repris un jour par d'autres → un outil que les équipes Angular connaissent déjà.

## Options envisagées

- Angular seul → `httpResource` (stable depuis Angular 22) dans un service avec des signaux ; aucun paquet ; le rechargement après une écriture reste à coder.
- TanStack Query → cache et rechargement automatiques ; adaptateur Angular stable depuis septembre 2026 ; peu répandu en Angular.
- NgRx SignalStore → la bibliothèque d'état la plus utilisée en Angular ; construite sur les signaux ; son lien avec `httpResource` est encore expérimental (NgRx 22).
- NgRx Store classique (actions, reducers) → très verbeux pour 2 états.

## Décision

NgRx SignalStore, un store par domaine (`AuthStore`, `AccountsStore`), avec seulement les parties stables de NgRx 22. Le store charge les données par son service (`HttpClient`), avec `rxMethod`.

```mermaid
flowchart LR
  V["Vue<br/>Mes comptes + vue globale"] -->|"1. store.declare(…)"| S["AccountsStore<br/>(SignalStore)"]
  S -->|"2. service.create(…)"| A["AccountsService<br/>(HttpClient)"]
  A -->|"3. POST /api/accounts"| API["API"]
  S -->|"4. patchState → accounts()"| V
```

- Parties utilisées → `signalStore`, `withState`, `withComputed`, `withMethods`, `patchState`, `rxMethod`.
- Parties écartées → le plugin Events et les extensions de resources, encore expérimentaux.
- Chaque store garde un `status` → `idle`, `loading`, `loaded` ou `error` ; une erreur garde le `code` de l'API (ADR-013).
- Ce que l'utilisateur tape → reste dans le composant (Signal Forms + Zod, ADR-015).
- Fichiers → `accounts.store.ts` à côté de `accounts.service.ts`, dans le dossier du domaine.

## Conséquences

- **Ce que j'y gagne** → un outil connu des équipes Angular ; des données partagées entre écrans sans code de synchronisation ; une structure qui tiendra quand l'appli grandira.
- **Ce que ça coûte** → 1 paquet (`@ngrx/signals`) ; 5 notions à apprendre ; un peu grand pour les 2 stores du Sprint 1.
- **Garde-fou** → un test par store : chargement, erreur, ajout ; `patchState` est la seule façon de changer l'état.
- **Plus tard** → les extensions de resources de NgRx, quand elles seront stables ; `withEntities` si les listes grandissent (comptes, mouvements).

## Sources

- [NgRx v20 — un SignalStore mûr](https://dev.to/ngrx/announcing-ngrx-v20-the-power-of-events-enhanced-dx-and-a-mature-signalstore-2fdm)
- [InfoQ — NgRx 22](https://infoq.com/news/2026/10/ngrx-22-angular)
- [Nx — la gestion de l'état en Angular](https://nx.dev/blog/angular-state-management-2025)
- [Angular — httpResource](https://angular.dev/guide/http/http-resource)
