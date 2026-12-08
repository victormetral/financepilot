/* ==========================================================
 *  validation-exception.factory.spec.ts : tests unitaires
 *  Vérifie qu'un refus de Zod devient VALIDATION_FAILED (ADR-015)
 * ========================================================== */

import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { createValidationException } from './validation-exception.factory.js';

// Un petit schéma, comme celui de l'inscription (15 caractères au moins, ADR-002)
const schema = z.strictObject({
  email: z.email(),
  password: z.string().min(15),
});

// Valide un corps avec le vrai Zod, puis renvoie ses erreurs
async function issuesFor(body: unknown) {
  const result = await schema['~standard'].validate(body);
  return result.issues ?? [];
}

describe('createValidationException', () => {
  it('turns a refused field into a pointer and an uppercase code', async () => {
    const issues = await issuesFor({
      email: 'victor@example.com',
      password: 'short',
    });

    const exception = createValidationException(issues);

    expect(exception).toBeInstanceOf(BadRequestException);
    expect(exception.getResponse()).toEqual({
      code: 'VALIDATION_FAILED',
      errors: [{ pointer: '#/password', code: 'TOO_SMALL' }],
    });
  });

  it('points to the whole body when a field is unknown', async () => {
    const issues = await issuesFor({
      email: 'victor@example.com',
      password: 'a-long-enough-password',
      role: 'admin',
    });

    const exception = createValidationException(issues);

    expect(exception.getResponse()).toEqual({
      code: 'VALIDATION_FAILED',
      errors: [{ pointer: '#', code: 'UNRECOGNIZED_KEYS' }],
    });
  });

  it('uses INVALID when the schema gives no code', () => {
    const exception = createValidationException([
      { message: 'Required', path: [{ key: 'email' }] },
    ]);

    expect(exception.getResponse()).toEqual({
      code: 'VALIDATION_FAILED',
      errors: [{ pointer: '#/email', code: 'INVALID' }],
    });
  });
});
