/* ==========================================================
 *  register.schema.ts : le corps de POST /api/auth/register
 *  Les règles de l'inscription (US 1) et le type qui en découle (ADR-015)
 * ========================================================== */

import { z } from 'zod';

// Mot de passe : 15 caractères au moins (ASVS 6.2.1), 128 au plus (ASVS 6.2.9 : 64 au moins)
const PASSWORD_MIN_LENGTH = 15;
const PASSWORD_MAX_LENGTH = 128;

// E-mail : 254 caractères au plus, comme la colonne users.email
const EMAIL_MAX_LENGTH = 254;

// Le corps de l'inscription : ces 3 champs, et aucun autre (ASVS 15.3.3)
export const registerSchema = z.strictObject({
  // Format vérifié, puis mis en minuscules : une seule écriture par adresse en base
  email: z.email().max(EMAIL_MAX_LENGTH).toLowerCase(),

  // Mis en NFC puis compté (NIST 800-63B-4) ; sinon gardé tel quel : ni trim, ni règle de composition (ASVS 6.2.5, 6.2.8)
  password: z
    .string()
    .normalize('NFC')
    .min(PASSWORD_MIN_LENGTH)
    .max(PASSWORD_MAX_LENGTH),

  // La langue de l'interface au moment de l'inscription (colonne users.language)
  language: z.enum(['fr', 'en']),
});

// Le type du corps validé, tiré du schéma : une seule source pour les règles et le type
export type RegisterDto = z.infer<typeof registerSchema>;
