/* ==========================================================
 *  app.routes.ts : les adresses des pages de l'appli
 *  Chaque page est chargée seulement quand on y va (lazy loading)
 * ========================================================== */

import { Routes } from '@angular/router';

export const routes: Routes = [
  // Inscription (US 1)
  {
    path: 'register',
    loadComponent: () => import('./pages/auth/register/register-page').then((m) => m.RegisterPage),
  },
];
