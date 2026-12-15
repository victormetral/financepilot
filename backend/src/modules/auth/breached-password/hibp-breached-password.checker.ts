/* ==========================================================
 *  hibp-breached-password.checker.ts : l'adaptateur HIBP du port
 *  Demande à Have I Been Pwned si un mot de passe a déjà fuité (k-anonymat)
 * ========================================================== */

import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  BreachCheckUnavailableError,
  BreachedPasswordChecker,
} from './breached-password.checker.js';

// L'API Pwned Passwords : gratuite, sans clé, sans limite de débit
const HIBP_RANGE_URL = 'https://api.pwnedpasswords.com/range/';

// Seuls les 5 premiers caractères de l'empreinte quittent l'API
const PREFIX_LENGTH = 5;

// Au-delà de 3 secondes, HIBP est considéré comme en panne (décision 1 → 503)
const TIMEOUT_MS = 3000;

@Injectable()
export class HibpBreachedPasswordChecker extends BreachedPasswordChecker {
  async isBreached(password: string): Promise<boolean> {
    // SHA-1 est imposé par l'API de HIBP ; le stockage reste en Argon2id (ADR-002)
    const hash = createHash('sha1')
      .update(password, 'utf8')
      .digest('hex')
      .toUpperCase();
    const prefix = hash.slice(0, PREFIX_LENGTH);
    const suffix = hash.slice(PREFIX_LENGTH);

    const range = await this.fetchRange(prefix);
    return this.isListed(range, suffix);
  }

  // Demande les empreintes qui commencent par ce préfixe ; panne ou délai → erreur
  private async fetchRange(prefix: string): Promise<string> {
    try {
      const response = await fetch(HIBP_RANGE_URL + prefix, {
        headers: { 'Add-Padding': 'true', 'User-Agent': 'FinancePilot' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`HIBP answered ${response.status}`);
      }
      return await response.text();
    } catch (error) {
      throw new BreachCheckUnavailableError({ cause: error });
    }
  }

  // Cherche le suffixe dans les lignes "SUFFIXE:NOMBRE" ; le bourrage a le nombre 0
  private isListed(range: string, suffix: string): boolean {
    return range.split('\n').some((line) => {
      const [lineSuffix, count] = line.trim().split(':');
      return lineSuffix === suffix && Number(count) > 0;
    });
  }
}
