# ADR-002 — Session de connexion et mots de passe

- **Date** : 07/12/2026
- **Statut** : acceptée ; à présenter à Dimitri

## Contexte

- Sprint 1 → créer un compte (US 1), se connecter (US 2), se déconnecter (US 4).
- US 2 → 30 min sans activité = déconnexion ; 5 échecs = blocage, avec un délai croissant.
- US 4 → la déconnexion ferme vraiment la session, côté serveur.
- US 1 → mot de passe de 15 caractères au moins, refusé s'il a fuité, haché avec un algorithme lent.
- Appli de finances → un cookie ou une base volés ne doivent rien donner d'utilisable.

## Options envisagées

- JWT seul → impossible de fermer une session avant sa fin ; l'inactivité de 30 min est difficile à suivre.
- JWT + session en base → la base est lue à chaque requête de toute façon ; le JWT n'apporte plus rien et ajoute une clé secrète à protéger.
- Jeton opaque + session en base → un numéro au hasard dans le cookie ; la vérité est dans la table `Session`.
- Jeton dans le navigateur (`localStorage`) + en-tête `Authorization` → lisible par un script injecté (XSS).
- Hachage → Argon2id intégré à Node 26, paquet npm `argon2` (binaire natif et script d'installation), ou bcrypt (réservé aux anciens systèmes, limité à 72 octets).

## Décision

Un jeton opaque de 256 bits, dans un cookie `HttpOnly`, `Secure` et `SameSite=Strict`. La table `Session` garde seulement l'empreinte SHA-256 du jeton, jamais le jeton. Les mots de passe sont hachés avec Argon2id, intégré à Node 26 (`node:crypto`).

```mermaid
sequenceDiagram
  participant N as Navigateur
  participant A as API
  participant B as Base
  N->>A: 1. POST /api/auth/login (e-mail + mot de passe)
  A->>A: 2. Argon2id compare à l'empreinte
  A->>B: 3. crée la session (empreinte du jeton)
  A-->>N: 4. Set-Cookie HttpOnly, Secure, SameSite=Strict
  N->>A: 5. requête suivante, avec le cookie
  A->>B: 6. session trouvée et encore active ?
  N->>A: 7. POST /api/auth/logout
  A->>B: 8. révoque la session (revoked_at)
```

- Durées → 30 min sans activité, 8 h au plus (OWASP).
- Requêtes qui modifient des données → l'en-tête `Origin` doit être celui du front (contre le CSRF).
- Argon2id → 19 Mio de mémoire, 2 passes, 1 fil (OWASP) ; sel de 16 octets ; comparaison en temps constant.
- Force brute → 5 échecs sur un compte = blocage, avec un délai croissant ; limite par adresse IP sur l'inscription, la connexion et le renvoi d'e-mail (`@nestjs/throttler`).
- Mots de passe fuités → API Pwned Passwords : seuls les 5 premiers caractères de l'empreinte SHA-1 partent ; si elle ne répond pas → mot de passe accepté, et noté dans les journaux.

## Conséquences

- **Ce que j'y gagne** → une vraie déconnexion ; l'inactivité suivie en base ; aucune clé de signature à protéger ; aucune dépendance pour hacher les mots de passe.
- **Ce que ça coûte** → une lecture de la table `Session` à chaque requête ; un petit service à écrire pour le format de l'empreinte Argon2id.
- **Garde-fou** → une base volée ne donne ni les jetons (seulement leurs empreintes) ni les mots de passe ; un test par règle : inactivité, blocage, déconnexion.
- **Plus tard** → l'e-mail d'alerte pour un nouvel appareil (US 2, avec l'ADR-004) ; un JWT seulement si une appli mobile ou une API publique arrive.

## Sources

- [OWASP — Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [OWASP — Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [Node.js 26 — crypto.argon2](https://nodejs.org/download/release/v26.14.0/docs/api/crypto.html)
- [Have I Been Pwned — API Pwned Passwords](https://haveibeenpwned.com/API/v3)
