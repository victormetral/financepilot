/* ==========================================================
 *  vitest.config.e2e.ts : les tests qui touchent une base (ADR-017)
 *  Toujours la base de test (5434), jamais celle de dev
 * ========================================================== */

import { defineConfig } from 'vitest/config';
import { TEST_DATABASE_URL } from './test/global-setup.js';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Migrations sur la base de test, une seule fois, avant le premier test
    globalSetup: ['./test/global-setup.ts'],
    // L'adresse de la base de test passe devant backend/.env et devant toute variable déjà posée
    env: { DATABASE_URL: TEST_DATABASE_URL },
    // Charge les autres réglages de backend/.env (il n'existe pas dans la CI)
    setupFiles: ['dotenv/config'],
  },
});
