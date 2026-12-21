import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { leerError } from '../../auth/errores';

@Component({
  selector: 'app-olvide',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="tarjeta">
      <h2>Recuperar contraseña</h2>
      @if (enviado()) {
        <p role="status">
          Si hay una cuenta con ese mail, te mandamos un link para elegir una contraseña nueva. Vale
          por una hora. Revisá también la carpeta de spam.
        </p>
      } @else {
        <p>Ingresá el mail de tu cuenta y te mandamos un link para elegir una contraseña nueva.</p>
        <form [formGroup]="form" (ngSubmit)="enviar()" novalidate>
          <label for="email">Mail</label>
          <input id="email" type="email" formControlName="email" autocomplete="email" />
          @if (form.controls.email.touched && form.controls.email.invalid) {
            <small class="error-campo">Ingresá un mail válido.</small>
          }
          @if (error()) {
            <p class="error" role="alert">{{ error() }}</p>
          }
          <button type="submit" [disabled]="enviando()">Mandar link</button>
        </form>
      }
      <p><a routerLink="/ingresar">Volver a ingresar</a></p>
    </section>
  `,
})
export class Olvide {
  private readonly auth = inject(AuthService);
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
  });
  protected readonly enviando = signal(false);
  protected readonly enviado = signal(false);
  protected readonly error = signal<string | null>(null);

  protected enviar(): void {
    if (this.form.invalid || this.enviando()) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    this.auth.olvide(this.form.getRawValue().email).subscribe({
      next: () => this.enviado.set(true),
      error: (e) => {
        this.error.set(leerError(e).mensaje);
        this.enviando.set(false);
      },
    });
  }
}
