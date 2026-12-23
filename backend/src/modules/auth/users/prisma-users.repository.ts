/* ==========================================================
 *  prisma-users.repository.ts : l'adaptateur Prisma du port
 *  Écrit l'utilisateur et son jeton en une fois ; e-mail déjà pris → null
 * ========================================================== */

import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import {
  UsersRepository,
  type CreatedUser,
  type NewUser,
} from './users.repository.js';

// E-mail déjà pris : P2002 (contrainte UNIQUE refusée) sur la table users, où seul l'e-mail est UNIQUE
function isEmailAlreadyTaken(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002' &&
    error.meta?.modelName === 'User'
  );
}

@Injectable()
export class PrismaUsersRepository extends UsersRepository {
  // Nest fournit PrismaService (la connexion à la base) par le constructeur
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  // Une seule écriture imbriquée : Prisma l'enveloppe dans une transaction (décision 12)
  async create(user: NewUser): Promise<CreatedUser | null> {
    try {
      // await ici : sans lui, une erreur de la base passerait à côté du catch
      return await this.prisma.user.create({
        data: {
          email: user.email,
          passwordHash: user.passwordHash,
          language: user.language,
          emailTokens: {
            create: {
              purpose: 'EMAIL_VERIFICATION',
              tokenHash: user.verificationToken.hash,
              expiresAt: user.verificationToken.expiresAt,
            },
          },
        },
        // Seul l'id revient : l'empreinte du mot de passe reste en base (décision 13)
        select: { id: true },
      });
    } catch (error) {
      // E-mail déjà pris → null (décision 14) ; toute autre erreur remonte
      if (isEmailAlreadyTaken(error)) {
        return null;
      }
      throw error;
    }
  }
}
