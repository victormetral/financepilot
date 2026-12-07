# ADR-003 — Chiffrement des données

- **Date** : 07/12/2026
- **Statut** : acceptée ; à présenter à Dimitri

## Contexte

- Appli de finances → les soldes et les adresses e-mail sont des données personnelles (RGPD).
- Un seul VPS (orchestra) → pas de coffre à clés séparé (KMS).
- Modèle de données → montants en `numeric(14,2)`, contrainte `CHECK` : borne basse ≤ borne haute.
- Les secrets sont déjà hachés → mots de passe (ADR-002), jetons de session et d'e-mail (ADR-002, ADR-004).

## Options envisagées

- Chiffrer des colonnes dans l'appli (AES-256-GCM) → les montants deviennent du binaire : plus de contrainte ni de tri en SQL ; sans coffre à clés, la clé vit sur le même serveur que la base.
- Chiffrement intégré à PostgreSQL (TDE) → absent de la version communautaire.
- Disque chiffré sur le VPS (LUKS) → protège un disque volé, pas un serveur piraté pendant qu'il tourne.
- Protéger autour des données → HTTPS, accès filtré par propriétaire, base fermée à Internet, sauvegardes chiffrées.

## Décision

Pas de chiffrement par colonne au Sprint 1. Les données sont protégées pendant leurs trajets, à chaque accès et dans leurs copies.

```mermaid
flowchart LR
  N["Navigateur"] -->|"1. HTTPS (le .dev l'impose)"| X["Nginx (orchestra)"]
  X -->|"2. réseau Docker interne"| A["API"]
  A -->|"3. lecture filtrée par propriétaire"| B[("PostgreSQL<br/>fermée à Internet")]
  B -->|"4. copie chiffrée"| S["Sauvegarde<br/>hors du serveur"]
```

- Trajets → HTTPS partout ; la base n'est jamais ouverte sur Internet.
- Secrets → hachés, jamais chiffrés : une base volée ne donne ni mot de passe ni jeton.
- Accès → chaque requête filtrée par propriétaire ; peu de données demandées (aucun chiffre obligatoire, ni nom ni téléphone, règle R3).
- Copies → sauvegardes chiffrées avant de quitter le serveur (ex. : `age`), la clé gardée hors du serveur ; détails dans l'ADR-008.

## Conséquences

- **Ce que j'y gagne** → les contraintes et les calculs de la base restent possibles ; aucune clé à protéger au Sprint 1.
- **Ce que ça coûte** → une base copiée en direct montrerait les soldes déclarés : la protection repose sur l'accès au serveur et sur les sauvegardes chiffrées.
- **Garde-fou** → un test par ressource : l'utilisateur A ne lit jamais les données de B.
- **Plus tard** → l'import des relevés PDF : fichiers chiffrés en AES-256-GCM, avec une vraie gestion des clés ; le disque chiffré, à voir avec orchestra.

## Sources

- [OWASP — Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
- [pgEdge — Why Postgres lacks transparent data encryption](https://pgedge.com/blog/why-postgres-lacks-transparent-data-encryption)
- [CNIL — Guide de la sécurité des données personnelles](https://www.cnil.fr/principes-cles/guide-de-la-securite-des-donnees-personnelles)
