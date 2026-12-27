# Décisions d'architecture (ADR)

Un ADR note une décision technique, les options écartées et pourquoi.
Un numéro réservé est écrit dans la PR du code qu'il décide.

| N° | Décision | Domaine | Statut |
|---|---|---|---|
| [001](0001-architecture-de-base.md) | Architecture de base | Architecture | proposée ; front remplacé par 009 |
| [002](0002-session-de-connexion.md) | Session de connexion et mots de passe | Sécurité | acceptée |
| [003](0003-chiffrement-des-donnees.md) | Chiffrement des données | Sécurité | acceptée |
| [004](0004-envoi-des-e-mails.md) | Envoi des e-mails | Back | acceptée |
| [005](0005-etat-du-front.md) | État du front | Front | remplacée par 016 |
| [006](0006-methode-de-style.md) | Méthode de style : Tailwind CSS | Front | proposée ; adaptée à Angular |
| [007](0007-internationalisation.md) | Traduction : i18next | Front | remplacée par 010 |
| 008 | Serveur et mise en ligne | Infra | à écrire (bloc 7) |
| [009](0009-framework-du-front.md) | Framework du front : Angular | Front | acceptée |
| [010](0010-traduction-du-front.md) | Traduction : ngx-translate | Front | acceptée |
| [011](0011-livraison-continue.md) | Livraison continue et sécurité de la chaîne | CI/CD | acceptée |
| 012 | Images de production | Infra | à écrire (avant le 1er déploiement) |
| [013](0013-conventions-de-l-api.md) | Conventions de l'API | Back | acceptée |
| 014 | Montants dans le code | Back | à écrire (avant l'US 8) |
| [015](0015-validation-des-donnees.md) | Validation des données : Zod | Back | acceptée |
| [016](0016-etat-du-front-signalstore.md) | État du front : NgRx SignalStore | Front | acceptée |
| [017](0017-tests-sur-une-vraie-base.md) | Tests sur une vraie base | Tests | acceptée |
