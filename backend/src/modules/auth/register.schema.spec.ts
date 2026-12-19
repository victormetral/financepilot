/* ==========================================================
 *  register.schema.spec.ts : tests unitaires
 *  Un test par règle de l'inscription (US 1, ADR-015)
 * ========================================================== */

import { registerSchema } from './register.schema.js';

// Un corps valide : chaque test n'en change qu'un champ
const validBody = {
  email: 'victor@example.com',
  password: 'a long enough password',
  language: 'fr',
};

// Le corps valide, avec un mot de passe de la longueur demandée
function withPassword(length: number) {
  return { ...validBody, password: 'a'.repeat(length) };
}

// Le corps valide, avec un e-mail de la longueur demandée ('@example.com' = 12 caractères)
function withEmail(length: number) {
  return { ...validBody, email: 'a'.repeat(length - 12) + '@example.com' };
}

// Valide un corps et renvoie ses erreurs (champ + code) ; aucune erreur → undefined
function errorsFor(body: unknown) {
  const result = registerSchema.safeParse(body);
  return result.error?.issues.map((issue) => ({
    path: issue.path.join('.'),
    code: issue.code,
  }));
}

describe('registerSchema', () => {
  it('accepts a valid body and stores the email in lowercase', () => {
    const result = registerSchema.parse({
      ...validBody,
      email: 'Victor@Example.COM',
    });

    expect(result).toEqual({ ...validBody, email: 'victor@example.com' });
  });

  it('refuses a malformed email', () => {
    expect(errorsFor({ ...validBody, email: 'victor' })).toEqual([
      { path: 'email', code: 'invalid_format' },
    ]);
  });

  // ASVS 1.3.3 : 254 caractères au plus, comme la colonne users.email
  it('refuses an email longer than 254 characters', () => {
    expect(errorsFor(withEmail(254))).toBeUndefined();
    expect(errorsFor(withEmail(255))).toEqual([
      { path: 'email', code: 'too_big' },
    ]);
  });

  // ASVS 6.2.1 : 15 caractères au moins
  it('refuses a password shorter than 15 characters', () => {
    expect(errorsFor(withPassword(14))).toEqual([
      { path: 'password', code: 'too_small' },
    ]);
    expect(errorsFor(withPassword(15))).toBeUndefined();
  });

  // ASVS 6.2.9 : 64 caractères au moins acceptés ; ici 128 au plus
  it('accepts up to 128 characters and refuses more', () => {
    expect(errorsFor(withPassword(64))).toBeUndefined();
    expect(errorsFor(withPassword(128))).toBeUndefined();
    expect(errorsFor(withPassword(129))).toEqual([
      { path: 'password', code: 'too_big' },
    ]);
  });

  // ASVS 6.2.5, 6.2.8 : n'importe quel caractère, espaces compris, rien n'est enlevé
  it('keeps spaces and every character', () => {
    const password = '  Crème brûlée & déjà vu 🔑  ';

    const result = registerSchema.parse({ ...validBody, password });

    expect(result.password).toBe(password);
  });

  // NIST 800-63B-4 : un même "é", en 1 ou 2 points de code, donne la même forme, comptée ensuite
  it('normalizes the password to NFC before counting its length', () => {
    const composedE = '\u00e9';
    const decomposedE = 'e\u0301';

    const result = registerSchema.parse({
      ...validBody,
      password: decomposedE.repeat(15),
    });

    expect(result.password).toBe(composedE.repeat(15));
    expect(
      errorsFor({ ...validBody, password: decomposedE.repeat(8) }),
    ).toEqual([{ path: 'password', code: 'too_small' }]);
  });

  it('refuses a language the app does not offer', () => {
    expect(errorsFor({ ...validBody, language: 'de' })).toEqual([
      { path: 'language', code: 'invalid_value' },
    ]);
  });

  // ASVS 15.3.3 : personne n'ajoute un champ à la place de l'API
  it('refuses an unknown field', () => {
    expect(errorsFor({ ...validBody, emailVerifiedAt: '2026-12-11' })).toEqual([
      { path: '', code: 'unrecognized_keys' },
    ]);
  });

  // ASVS 15.3.6 : une clé __proto__ ne pollue pas les objets de l'appli
  it('refuses a __proto__ key', () => {
    const body: unknown = {
      ...validBody,
      ...JSON.parse('{"__proto__": {"isAdmin": true}}'),
    };

    expect(errorsFor(body)).toEqual([{ path: '', code: 'unrecognized_keys' }]);
  });

  it('refuses a missing field', () => {
    expect(errorsFor({ email: validBody.email, language: 'fr' })).toEqual([
      { path: 'password', code: 'invalid_type' },
    ]);
  });
});
