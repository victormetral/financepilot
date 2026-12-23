/* ==========================================================
 *  users.repository.ts : le port de la table des utilisateurs
 *  Le service ne connaît que ce contrat, jamais Prisma (SOLID D)
 * ========================================================== */

import type { RegisterDto } from '../register.schema.js';

// Ce que le service donne pour créer un compte : déjà vérifié, haché et préparé
export type NewUser = {
  readonly email: string;
  readonly passwordHash: string;
  readonly language: RegisterDto['language'];
  // Le jeton de confirmation de l'e-mail : son empreinte SHA-256 et sa fin de validité (ADR-004)
  readonly verificationToken: {
    readonly hash: string;
    readonly expiresAt: Date;
  };
};

// Ce qui remonte au service : l'identifiant seul, jamais l'empreinte du mot de passe
export type CreatedUser = {
  readonly id: string;
};

// Le contrat : créer l'utilisateur et son jeton en une fois ; e-mail déjà pris → null
export abstract class UsersRepository {
  abstract create(user: NewUser): Promise<CreatedUser | null>;
}
