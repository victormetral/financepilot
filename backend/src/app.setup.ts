/* ==========================================================
 *  app.setup.ts : les réglages communs de l'appli
 *  Utilisé par main.ts et par les tests de bout en bout :
 *  les tests voient la même appli que la production
 * ========================================================== */

import { StandardSchemaValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { ProblemDetailsFilter } from './shared/http/problem-details.filter.js';
import { createValidationException } from './shared/http/validation-exception.factory.js';

// Les 5 réglages communs : proxy, en-têtes de sécurité, préfixe, validation, format des erreurs
export function configureApp(app: NestExpressApplication): void {
  // Derrière le Nginx d'orchestra : lire la vraie adresse IP du visiteur (ADR-002)
  const proxyHops = Number(process.env.TRUST_PROXY ?? 0);
  if (proxyHops > 0) {
    app.set('trust proxy', proxyHops);
  }

  // En-têtes de sécurité (ASVS 3.4) : l'API ne renvoie que du JSON → rien à charger, rien à encadrer ; HSTS et nosniff → Nginx d'orchestra
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'none'"],
          baseUri: ["'none'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
      xFrameOptions: { action: 'deny' },
      strictTransportSecurity: false,
      xContentTypeOptions: false,
    }),
  );

  // Toutes les routes commencent par /api (orchestra envoie /api/... à l'API)
  app.setGlobalPrefix('api');

  // Chaque entrée est vérifiée par son schéma Zod ; un refus → VALIDATION_FAILED
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: createValidationException,
    }),
  );

  // Chaque erreur repart au format Problem Details (ADR-013)
  app.useGlobalFilters(new ProblemDetailsFilter());
}
