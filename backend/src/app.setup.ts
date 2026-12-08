/* ==========================================================
 *  app.setup.ts : les réglages communs de l'appli
 *  Utilisé par main.ts et par les tests de bout en bout :
 *  les tests voient la même appli que la production
 * ========================================================== */

import { StandardSchemaValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ProblemDetailsFilter } from './shared/http/problem-details.filter.js';
import { createValidationException } from './shared/http/validation-exception.factory.js';

// Les 4 réglages communs : proxy, préfixe, validation, format des erreurs
export function configureApp(app: NestExpressApplication): void {
  // Derrière le Nginx d'orchestra : lire la vraie adresse IP du visiteur (ADR-002)
  const proxyHops = Number(process.env.TRUST_PROXY ?? 0);
  if (proxyHops > 0) {
    app.set('trust proxy', proxyHops);
  }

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
