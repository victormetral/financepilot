/* ==========================================================
 *  problem-details.filter.spec.ts : tests unitaires du filtre
 *  Vérifie le format des erreurs envoyées au front (ADR-013)
 * ========================================================== */

import {
  BadRequestException,
  Logger,
  NotFoundException,
  type ArgumentsHost,
} from '@nestjs/common';
import { ProblemDetailsFilter } from './problem-details.filter.js';

// Une fausse réponse d'Express : chaque méthode est espionnée et renvoie la réponse
function createResponse() {
  return {
    status: vi.fn().mockReturnThis(),
    type: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
}

// Lance le filtre sur une erreur, puis renvoie la réponse espionnée
function catchError(exception: unknown) {
  const response = createResponse();
  const host = {
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;

  new ProblemDetailsFilter().catch(exception, host);
  return response;
}

// Le corps tel que le navigateur le reçoit (JSON.stringify retire les champs vides)
function sentBody(response: ReturnType<typeof createResponse>): unknown {
  return JSON.parse(JSON.stringify(response.json.mock.calls[0]?.[0]));
}

describe('ProblemDetailsFilter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('answers a known HTTP error with its status, title and code', () => {
    const response = catchError(new NotFoundException('Account not found'));

    expect(response.status).toHaveBeenCalledWith(404);
    expect(response.type).toHaveBeenCalledWith('application/problem+json');
    expect(sentBody(response)).toEqual({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      code: 'NOT_FOUND',
      detail: 'Account not found',
    });
  });

  it('keeps the code and the detail given by the error', () => {
    const response = catchError(
      new BadRequestException({
        code: 'PASSWORD_PWNED',
        detail: 'Password found in a data breach',
      }),
    );

    expect(sentBody(response)).toEqual({
      type: 'about:blank',
      title: 'Bad Request',
      status: 400,
      code: 'PASSWORD_PWNED',
      detail: 'Password found in a data breach',
    });
  });

  it('lists the refused fields of a validation error', () => {
    const response = catchError(
      new BadRequestException({
        code: 'VALIDATION_FAILED',
        errors: [{ pointer: '#/password', code: 'TOO_SMALL' }],
      }),
    );

    expect(sentBody(response)).toEqual({
      type: 'about:blank',
      title: 'Bad Request',
      status: 400,
      code: 'VALIDATION_FAILED',
      errors: [{ pointer: '#/password', code: 'TOO_SMALL' }],
    });
  });

  it('hides the details of an unexpected error and logs them', () => {
    const logError = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    const response = catchError(new Error('database password is wrong'));

    expect(response.status).toHaveBeenCalledWith(500);
    expect(sentBody(response)).toEqual({
      type: 'about:blank',
      title: 'Internal Server Error',
      status: 500,
      code: 'INTERNAL_SERVER_ERROR',
    });
    expect(logError).toHaveBeenCalledOnce();
  });
});
