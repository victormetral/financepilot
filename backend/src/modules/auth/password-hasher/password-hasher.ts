/* ==========================================================
 *  password-hasher.ts : le port du hachage des mots de passe
 *  Le service ne connaît que ce contrat, jamais Argon2id (SOLID D)
 * ========================================================== */

// Le contrat : transformer un mot de passe en empreinte à stocker (ASVS 11.4.2) ; verify() viendra avec l'US 2
export abstract class PasswordHasher {
  abstract hash(password: string): Promise<string>;
}
