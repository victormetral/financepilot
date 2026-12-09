/* ==========================================================
 *  main.ts : point de départ du back
 *  Crée l'appli, applique les réglages communs, branche
 *  Swagger (en local seulement), démarre le serveur
 * ========================================================== */

// Lit backend/.env et remplit process.env (en premier, avant tout le reste)
import 'dotenv/config';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';

// Fonction de démarrage
async function bootstrap(): Promise<void> {
  // Fabrique l'appli (sur Express) à partir du module racine
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Proxy, en-têtes de sécurité, préfixe /api, validation, erreurs : les mêmes réglages que les tests
  configureApp(app);

  // Swagger seulement si SWAGGER_ENABLED vaut "true" : en local, jamais en production
  if (process.env.SWAGGER_ENABLED === 'true') {
    setupSwagger(app);
  }

  // Ouvre le serveur (port fourni, sinon 3000)
  await app.listen(process.env.PORT ?? 3000);
}

// Swagger : décrit l'API (titre, version) et l'affiche sur /api/docs
function setupSwagger(app: INestApplication): void {
  // La page Swagger a besoin de ses scripts et de ses styles : elle seule garde la CSP par défaut de Helmet
  app.use(
    '/api/docs',
    helmet.contentSecurityPolicy({
      directives: { upgradeInsecureRequests: null },
    }),
  );
  const config = new DocumentBuilder()
    .setTitle('FinancePilot API')
    .setVersion('0.1')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);
}

// Lance le démarrage
await bootstrap();
