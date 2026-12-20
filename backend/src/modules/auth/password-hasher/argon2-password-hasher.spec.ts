/* ==========================================================
 *  argon2-password-hasher.spec.ts : tests unitaires
 *  Le vrai calcul Argon2id (node:crypto) et la chaîne PHC qui en sort
 * ========================================================== */

import { argon2Sync } from 'node:crypto';
import { Argon2PasswordHasher } from './argon2-password-hasher.js';

// La chaîne attendue : 16 octets de sel → 22 caractères, 32 octets d'empreinte → 43
const PHC_FORMAT =
  /^\$argon2id\$v=19\$m=19456,t=2,p=1\$[A-Za-z0-9+/]{22}\$[A-Za-z0-9+/]{43}$/;

const password = 'a long enough password';

describe('Argon2PasswordHasher', () => {
  const hasher = new Argon2PasswordHasher();

  it('returns an Argon2id hash in the PHC format', async () => {
    expect(await hasher.hash(password)).toMatch(PHC_FORMAT);
  });

  // ASVS 11.5.1 : un sel aléatoire à chaque fois → jamais deux fois la même chaîne
  it('uses a new salt each time', async () => {
    const first = await hasher.hash(password);
    const second = await hasher.hash(password);

    expect(first).not.toBe(second);
  });

  // ASVS 11.4.2 : l'empreinte est bien Argon2id du mot de passe, avec ce sel et ces réglages
  it('stores the real Argon2id hash of the password', async () => {
    const [, , , , salt, hash] = (await hasher.hash(password)).split('$');

    const expected = argon2Sync('argon2id', {
      message: password,
      nonce: Buffer.from(salt, 'base64'),
      memory: 19_456,
      passes: 2,
      parallelism: 1,
      tagLength: 32,
    });

    expect(hash).toBe(expected.toString('base64').replaceAll('=', ''));
  });
});
