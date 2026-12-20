/* ==========================================================
 *  argon2-password-hasher.ts : l'adaptateur Argon2id du port
 *  Hache un mot de passe avec node:crypto et renvoie une chaîne PHC
 * ========================================================== */

import { argon2, randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import { Injectable } from '@nestjs/common';
import { PasswordHasher } from './password-hasher.js';

// argon2() rend son résultat par un rappel ; promisify en fait une promesse, pour await
const argon2Async = promisify(argon2);

// Les réglages de l'OWASP (ADR-002) : 19 Mio de mémoire, 2 passes, 1 fil
const MEMORY_KIB = 19_456;
const PASSES = 2;
const PARALLELISM = 1;

// Un sel aléatoire de 16 octets (128 bits), une empreinte de 32 octets
const SALT_BYTES = 16;
const HASH_BYTES = 32;

// La version 1.3 d'Argon2 (0x13), écrite 19 dans le format PHC
const ARGON2_VERSION = 19;

// Le format PHC veut du base64 standard, sans le remplissage "="
function toPhcBase64(bytes: Buffer): string {
  return bytes.toString('base64').replaceAll('=', '');
}

@Injectable()
export class Argon2PasswordHasher extends PasswordHasher {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(SALT_BYTES);
    const hash = await argon2Async('argon2id', {
      message: password,
      nonce: salt,
      memory: MEMORY_KIB,
      passes: PASSES,
      parallelism: PARALLELISM,
      tagLength: HASH_BYTES,
    });

    // Une seule chaîne : l'algorithme, sa version, les réglages, le sel, l'empreinte
    const params = `m=${MEMORY_KIB},t=${PASSES},p=${PARALLELISM}`;
    return `$argon2id$v=${ARGON2_VERSION}$${params}$${toPhcBase64(salt)}$${toPhcBase64(hash)}`;
  }
}
