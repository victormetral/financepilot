/* ==========================================================
 *  validation-exception.factory.ts : les refus de validation
 *  Transforme les erreurs d'un schéma (Zod) en une erreur 400
 *  VALIDATION_FAILED, que le filtre envoie au front (ADR-015)
 * ========================================================== */

import { BadRequestException } from '@nestjs/common';
import type { StandardSchemaV1 } from '@standard-schema/spec';
import type { ProblemFieldError } from './problem-details.filter.js';

// Toutes les erreurs du schéma → une seule erreur 400, avec la liste des champs refusés
export function createValidationException(
  issues: readonly StandardSchemaV1.Issue[],
): BadRequestException {
  return new BadRequestException({
    code: 'VALIDATION_FAILED',
    errors: issues.map(toFieldError),
  });
}

// Une erreur du schéma → où (pointer) et pourquoi (code) ; ['password'] → '#/password'
function toFieldError(issue: StandardSchemaV1.Issue): ProblemFieldError {
  const keys = (issue.path ?? []).map((segment) =>
    String(typeof segment === 'object' ? segment.key : segment),
  );

  return {
    pointer: ['#', ...keys].join('/'),
    code: readCode(issue),
  };
}

// Le code de Zod en majuscules (too_small → TOO_SMALL) ; sans code → INVALID
function readCode(issue: StandardSchemaV1.Issue): string {
  return 'code' in issue && typeof issue.code === 'string'
    ? issue.code.toUpperCase()
    : 'INVALID';
}
