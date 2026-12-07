# ADR-004 — Envoi des e-mails

- **Date** : 07/12/2026
- **Statut** : acceptée ; à présenter à Dimitri

## Contexte

- US 1 → un e-mail de confirmation, reçu en moins de 2 min ; un lien expiré peut être renvoyé, une fois par minute au plus.
- US 2, plus tard → un e-mail d'alerte pour un nouvel appareil.
- Domaine → `victormetral.dev` chez OVHcloud ; l'appli sur `financepilot.victormetral.dev` (orchestra).
- RGPD → une adresse e-mail est une donnée personnelle : un fournisseur en Europe.
- Règle R3 → jamais de montant dans un e-mail.

## Options envisagées

- Bibliothèque → Nodemailer (le standard en SMTP), le SDK d'un fournisseur, ou un module NestJS communautaire.
- En local → Mailpit, MailHog (abandonné), ou un vrai fournisseur (risque d'envoyer de vrais e-mails).
- En production → Brevo (France, 300 e-mails par jour gratuits), Scaleway TEM (Paris, 300 par mois gratuits), Resend ou Postmark (États-Unis), ou un serveur mail sur le VPS (spam, maintenance).
- Moment de l'envoi → tout de suite, dans la requête, ou par une file d'attente (BullMQ + Redis).

## Décision

Nodemailer en SMTP : Mailpit en local, Brevo en production, depuis `no-reply@financepilot.victormetral.dev`. L'e-mail part tout de suite, juste après l'enregistrement en base.

```mermaid
flowchart LR
  A["1. POST /api/auth/register"] --> B["2. compte + jeton<br/>enregistrés en base"]
  B --> C["3. Nodemailer (SMTP)"]
  C -->|"en local"| D["Mailpit<br/>127.0.0.1:8025"]
  C -->|"en production"| E["Brevo"]
  E --> F["4. boîte de l'utilisateur"]
  F -->|"5. clic sur le lien"| G["GET /api/auth/verify-email"]
```

- Lien de confirmation → un jeton au hasard de 256 bits ; la table `EmailToken` garde son empreinte SHA-256 ; valable 24 h ; utilisable une seule fois.
- Contenu → du texte + un HTML simple, dans la langue du compte ; jamais de montant (R3), jamais d'information sensible.
- Domaine → SPF, DKIM et DMARC dans la zone de `victormetral.dev`, ajoutés par orchestra.
- Configuration → l'hôte, le port, l'utilisateur et le mot de passe SMTP dans des variables d'environnement, jamais dans le code.

## Conséquences

- **Ce que j'y gagne** → le même code en local et en production ; changer de fournisseur = changer 4 variables ; aucun vrai e-mail envoyé pendant le développement.
- **Ce que ça coûte** → une table de plus (`EmailToken`) ; un conteneur de plus dans le compose ; un compte Brevo et ses enregistrements DNS avant la mise en ligne.
- **Garde-fou** → un envoi qui échoue ne supprime pas le compte : l'utilisateur renvoie le lien ; aucun montant dans les e-mails.
- **Plus tard** → une file d'attente si les envois augmentent ; l'e-mail d'alerte pour un nouvel appareil (US 2) ; le mot de passe oublié, avec la même table.

## Sources

- [Brevo — API e-mail](https://www.brevo.com/features/email-api/)
- [Scaleway — tarifs de Transactional Email](https://www.scaleway.com/en/pricing/managed-services)
- [Mailpit](https://www.github.com/axllent/mailpit/releases)
