/* ==========================================================
 *  register-page.ts : la page d'inscription (US 1)
 *  Le formulaire e-mail + mot de passe ; l'envoi à l'API viendra ensuite
 * ========================================================== */

import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

// Ce que l'utilisateur tape ; la langue sera ajoutée à l'envoi (LanguageStore)
interface RegisterModel {
  email: string;
  password: string;
}

@Component({
  selector: 'app-register-page',
  imports: [FormField, RouterLink, TranslatePipe],
  templateUrl: './register-page.html',
})
export class RegisterPage {
  // Le modèle : un signal, la source de vérité du formulaire
  protected readonly model = signal<RegisterModel>({ email: '', password: '' });

  // Le formulaire : un champ par propriété du modèle (Signal Forms)
  protected readonly registerForm = form(this.model);

  // Empêche le navigateur de recharger la page ; l'appel à l'API viendra avec la route du back
  protected onSubmit(event: Event): void {
    event.preventDefault();
  }
}
