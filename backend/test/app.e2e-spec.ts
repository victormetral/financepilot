/* ==========================================================
 *  app.e2e-spec.ts : tests de bout en bout de l'API
 *  Lance l'appli entière avec une vraie base et ses réglages
 *  communs (configureApp), puis l'appelle comme un navigateur
 * ========================================================== */

import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

describe('API (e2e)', () => {
  let app: NestExpressApplication;

  // Avant chaque test : l'appli entière, avec les mêmes réglages que main.ts
  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  // Après chaque test : ferme l'appli et la connexion à la base
  afterEach(async () => {
    await app.close();
  });

  // La base répond → 200 et "database" est "up" (la sonde d'orchestra appelle cette route)
  it('GET /api/health returns 200 when the database is up', async () => {
    const response = await request(app.getHttpServer()).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.body.info.database.status).toBe('up');
  });

  // Une route qui n'existe pas → 404 au format Problem Details (le filtre est bien branché)
  it('GET /api/nothing answers a Problem Details 404', async () => {
    const response = await request(app.getHttpServer()).get('/api/nothing');

    expect(response.status).toBe(404);
    expect(response.type).toBe('application/problem+json');
    expect(response.body.code).toBe('NOT_FOUND');
  });

  // Les en-têtes de sécurité de l'API (ASVS 3.4) ; HSTS reste au Nginx d'orchestra
  it('GET /api/health sends the API security headers', async () => {
    const response = await request(app.getHttpServer()).get('/api/health');

    expect(response.headers['content-security-policy']).toBe(
      "default-src 'none';base-uri 'none';object-src 'none';frame-ancestors 'none'",
    );
    expect(response.headers['x-frame-options']).toBe('DENY');
    expect(response.headers['referrer-policy']).toBe('no-referrer');
    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['strict-transport-security']).toBeUndefined();
  });

  // Aucune réponse gardée en cache, même une erreur (ASVS 14.3.2) ; sur /health, Terminus ajoute ses propres valeurs
  it('never lets a response be cached, errors included', async () => {
    const health = await request(app.getHttpServer()).get('/api/health');
    const notFound = await request(app.getHttpServer()).get('/api/nothing');

    expect(health.headers['cache-control']).toContain('no-store');
    expect(notFound.headers['cache-control']).toBe('no-store');
  });
});
