/* ==========================================================
 *  prisma-users.repository.e2e-spec.ts : l'adaptateur sur une vraie base
 *  Base de test PostgreSQL (ADR-017) : créé, e-mail déjà pris, autre erreur
 * ========================================================== */

import { randomBytes, randomUUID } from 'node:crypto';
import { PrismaUsersRepository } from '../src/modules/auth/users/prisma-users.repository.js';
import type { NewUser } from '../src/modules/auth/users/users.repository.js';
import { PrismaService } from '../src/shared/prisma/prisma.service.js';

// Un utilisateur au hasard : jamais deux tests sur le même e-mail ni sur le même jeton
function aNewUser(overrides: Partial<NewUser> = {}): NewUser {
  return {
    email: `user-${randomUUID()}@example.com`,
    passwordHash: '$argon2id$v=19$m=19456,t=2,p=1$c2FsdA$aGFzaA',
    language: 'en',
    verificationToken: {
      hash: randomBytes(32).toString('hex'),
      expiresAt: new Date('2030-01-01T00:00:00.000Z'),
    },
    ...overrides,
  };
}

describe('PrismaUsersRepository (e2e)', () => {
  const prisma = new PrismaService();
  const repository = new PrismaUsersRepository(prisma);
  const createdEmails: string[] = [];

  // Chaque test efface ce qu'il a créé ; les jetons partent avec l'utilisateur (onDelete: Cascade)
  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    createdEmails.length = 0;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('creates the user and their verification token, and returns only the id', async () => {
    const newUser = aNewUser();
    createdEmails.push(newUser.email);

    const created = await repository.create(newUser);

    expect(Object.keys(created ?? {})).toEqual(['id']);
    const saved = await prisma.user.findUniqueOrThrow({
      where: { email: newUser.email },
      include: { emailTokens: true },
    });
    expect(saved.id).toBe(created?.id);
    expect(saved.passwordHash).toBe(newUser.passwordHash);
    expect(saved.emailTokens).toHaveLength(1);
    expect(saved.emailTokens[0]).toMatchObject({
      purpose: 'EMAIL_VERIFICATION',
      tokenHash: newUser.verificationToken.hash,
      expiresAt: newUser.verificationToken.expiresAt,
    });
  });

  it('returns null when the email is already taken, and writes nothing', async () => {
    const first = aNewUser();
    createdEmails.push(first.email);
    await repository.create(first);
    const second = aNewUser({ email: first.email });

    const result = await repository.create(second);

    expect(result).toBeNull();
    expect(await prisma.user.count({ where: { email: first.email } })).toBe(1);
    expect(
      await prisma.emailToken.count({
        where: { tokenHash: second.verificationToken.hash },
      }),
    ).toBe(0);
  });

  it('rethrows any other error, and creates no user', async () => {
    const first = aNewUser();
    const second = aNewUser({ verificationToken: first.verificationToken });
    createdEmails.push(first.email, second.email);
    await repository.create(first);

    await expect(repository.create(second)).rejects.toMatchObject({
      code: 'P2002',
    });
    expect(await prisma.user.count({ where: { email: second.email } })).toBe(0);
  });
});
