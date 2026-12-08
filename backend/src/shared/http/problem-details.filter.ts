/* ==========================================================
 *  problem-details.filter.ts : le format de toutes les erreurs
 *  Transforme chaque erreur en Problem Details (RFC 9457, ADR-013)
 * ========================================================== */

import { STATUS_CODES } from 'node:http';
import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';

// Un champ refusé : où il est (pointer) et pourquoi (code)
export interface ProblemFieldError {
  readonly pointer: string;
  readonly code: string;
}

// Ce qu'une erreur peut préciser : son code, une phrase, les champs refusés
interface ProblemExtra {
  readonly code?: string;
  readonly detail?: string;
  readonly errors?: readonly ProblemFieldError[];
}

// La réponse envoyée au front : les champs de la RFC 9457 + code et errors
export interface ProblemDetails extends ProblemExtra {
  readonly type: string;
  readonly title: string;
  readonly status: number;
  readonly code: string;
}

// Attrape toutes les erreurs, prévues (HttpException) ou non
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const problem = this.toProblem(exception);
    const response = host.switchToHttp().getResponse<Response>();

    response
      .status(problem.status)
      .type('application/problem+json')
      .json(problem);
  }

  // Erreur prévue → son statut et ses précisions ; imprévue → 500, rien de plus
  private toProblem(exception: unknown): ProblemDetails {
    if (exception instanceof HttpException) {
      return buildProblem(
        exception.getStatus(),
        readExtra(exception.getResponse()),
      );
    }

    // La pile part dans les journaux, jamais dans la réponse
    this.logger.error(
      exception instanceof Error ? exception.stack : String(exception),
    );
    return buildProblem(HttpStatus.INTERNAL_SERVER_ERROR, {});
  }
}

// Assemble la réponse ; sans code précis, le nom du statut sert de code (404 → NOT_FOUND)
function buildProblem(status: number, extra: ProblemExtra): ProblemDetails {
  return {
    type: 'about:blank',
    title: STATUS_CODES[status] ?? 'Unknown Error',
    status,
    code: extra.code ?? HttpStatus[status] ?? 'UNKNOWN_ERROR',
    detail: extra.detail,
    errors: extra.errors,
  };
}

// Lit le corps d'une HttpException : un texte, ou un objet { code, detail, errors, message }
function readExtra(body: string | object): ProblemExtra {
  if (typeof body === 'string') {
    return { detail: body };
  }

  const fields = body as Record<string, unknown>;
  const text = fields.detail ?? fields.message;

  return {
    code: typeof fields.code === 'string' ? fields.code : undefined,
    detail: typeof text === 'string' ? text : undefined,
    errors: Array.isArray(fields.errors)
      ? (fields.errors as ProblemFieldError[])
      : undefined,
  };
}
