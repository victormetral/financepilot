/* ==========================================================
 *  breached-password.checker.ts : le port du contrôle des fuites
 *  Le service ne connaît que ce contrat, jamais HIBP (SOLID D)
 * ========================================================== */

// Le contrat : dire si un mot de passe est déjà apparu dans une fuite (ASVS 6.2.4, 6.2.12)
export abstract class BreachedPasswordChecker {
  abstract isBreached(password: string): Promise<boolean>;
}

// Le contrôle est impossible (panne, délai dépassé) → l'inscription sera refusée (503)
export class BreachCheckUnavailableError extends Error {
  override readonly name = 'BreachCheckUnavailableError';

  constructor(options?: ErrorOptions) {
    super('The breached password check is unavailable', options);
  }
}
