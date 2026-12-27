/* ==========================================================
 *  global-setup.ts : prépare la base de test (ADR-017)
 *  Lancé une seule fois par Vitest, avant le premier test e2e
 * ========================================================== */

import { execFileSync } from 'node:child_process';

// L'adresse de la base de test (docker-compose.test.yml) : jamais celle de dev
export const TEST_DATABASE_URL =
  'postgresql://financepilot_test:test_password@127.0.0.1:5434/financepilot_test'; // gitleaks:allow (base de test jetable, ADR-017)

// Applique les migrations sur la base de test, comme en production ; un échec arrête les tests
export default function setup(): void {
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: 'inherit',
  });
}
