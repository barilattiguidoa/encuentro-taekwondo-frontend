import { Component, inject, input, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { leerError } from '../../auth/errores';
import { LARGO_MINIMO_PASSWORD } from '../registro/registro';

function iguales(g: AbstractControl): ValidationErrors | null {
  const a = g.get('password')?.value;
  const b = g.get('repetir')?.value;
  return a && b && a !== b ? { distintas: true } : null;
}

/** Se llega desde el link del mail: /restablecer?token=... */
@Component({
  selector: 'app-restablecer',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="tarjeta">
      <h2>Elegí una contraseña nueva</h2>
      @if (listo()) {
        <p role="status">
          Listo, cambiaste tu contraseña. Por seguridad cerramos todas tus sesiones.
        </p>
        <p><a routerLink="/ingresar">Ingresar</a></p>
      } @else if (!token()) {
        <p class="error">El link no es válido. <a routerLink="/olvide">Pedí uno nuevo</a>.</p>
      } @else {
        <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
          <input type="text" autocomplete="username" hidden aria-hidden="true" />
          <label for="password">Contraseña nueva</label>
          <input
            id="password"
            type="password"
            formControlName="password"
            autocomplete="new-password"
          />
          <small class="ayuda">
            Al menos {{ largoMinimo }} caracteres. Una frase larga es más segura y fácil de
            recordar.
          </small>
          <label for="repetir">Repetila</label>
          <input
            id="repetir"
            type="password"
            formControlName="repetir"
            autocomplete="new-password"
          />
          @if (form.controls.repetir.touched && form.hasError('distintas')) {
            <small class="error-campo">Las contraseñas no coinciden.</small>
          }
          @if (error()) {
            <p class="error" role="alert">
              {{ error() }}
              @if (vencido()) {
                <a routerLink="/olvide">Pedir otro link</a>
              }
            </p>
          }
          <button type="submit" [disabled]="enviando()">Guardar contraseña</button>
        </form>
      }
    </section>
  `,
})
export class Restablecer {
  private readonly auth = inject(AuthService);
  readonly token = input<string>();
  protected readonly largoMinimo = LARGO_MINIMO_PASSWORD;
  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      password: [
        '',
        [
          Validators.required,
          Validators.minLength(LARGO_MINIMO_PASSWORD),
          Validators.maxLength(72),
        ],
      ],
      repetir: ['', Validators.required],
    },
    { validators: iguales },
  );
  protected readonly enviando = signal(false);
  protected readonly listo = signal(false);
  protected readonly vencido = signal(false);
  protected readonly error = signal<string | null>(null);

  protected guardar(): void {
    const token = this.token();
    if (!token || this.form.invalid || this.enviando()) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    this.auth.restablecer(token, this.form.getRawValue().password).subscribe({
      next: () => this.listo.set(true),
      error: (e) => {
        const mensaje = leerError(e).mensaje;
        this.error.set(mensaje);
        this.vencido.set(mensaje.includes('link'));
        this.enviando.set(false);
      },
    });
  }
}
