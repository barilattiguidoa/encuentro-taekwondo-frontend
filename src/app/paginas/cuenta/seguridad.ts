import { Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { toDataURL } from 'qrcode';
import { AuthService } from '../../auth/auth.service';
import { leerError } from '../../auth/errores';
import { Configuracion2fa } from '../../auth/modelos';

/** Estado del mail y verificación en dos pasos (obligatoria para administradores). */
@Component({
  selector: 'app-seguridad',
  imports: [ReactiveFormsModule],
  template: `
    @if (auth.usuario(); as u) {
      <h2>Seguridad de la cuenta</h2>
      @if (motivo() === 'admin' && !u.sesionCon2fa) {
        <p class="aviso" role="alert">
          Para administrar eventos tenés que activar la verificación en dos pasos.
          @if (u.dosPasosActivo) {
            Salí y volvé a ingresar con el código de la app.
          }
        </p>
      }

      <section class="tarjeta">
        <h3>Mail</h3>
        <p>{{ u.email }}: {{ u.emailVerificado ? 'confirmado' : 'sin confirmar' }}.</p>
        @if (!u.emailVerificado) {
          <button type="button" class="neutro" (click)="reenviar()" [disabled]="reenviando()">
            Mandar otro link
          </button>
          @if (mensajeMail()) {
            <p role="status">{{ mensajeMail() }}</p>
          }
        }
      </section>

      <section class="tarjeta">
        <h3>Verificación en dos pasos</h3>
        @if (u.dosPasosActivo) {
          <p>
            <strong>Activa.</strong> Al ingresar te pedimos tu contraseña y un código de la app del
            celular.
          </p>
          <details>
            <summary>Desactivar o pasar a otro celular</summary>
            <form [formGroup]="desactivar" (ngSubmit)="apagar()" novalidate>
              <input
                type="text"
                autocomplete="username"
                [value]="u.username"
                hidden
                aria-hidden="true"
              />
              <label for="pw">Contraseña</label>
              <input
                id="pw"
                type="password"
                formControlName="password"
                autocomplete="current-password"
              />
              <label for="cod-off">Código de la app</label>
              <input
                id="cod-off"
                formControlName="codigo"
                inputmode="numeric"
                autocomplete="one-time-code"
                maxlength="6"
              />
              @if (u.rol === 'ADMIN') {
                <small class="ayuda"
                  >Como sos admin, después tenés que volver a activarla para administrar.</small
                >
              }
              <button type="submit" class="peligro" [disabled]="enviando()">Desactivar</button>
            </form>
          </details>
        } @else if (config(); as c) {
          <ol>
            <li>
              Instalá una app de códigos: Google Authenticator, Microsoft Authenticator o Authy.
            </li>
            <li>En la app elegí "Agregar cuenta" y escaneá este código:</li>
          </ol>
          @if (qr()) {
            <img [src]="qr()" alt="Código QR para la app" width="200" height="200" />
          }
          <p class="ayuda">
            ¿No podés escanear? Cargá esta clave a mano: <code>{{ c.secreto }}</code>
          </p>
          <form [formGroup]="confirmar" (ngSubmit)="activar()" novalidate>
            <label for="cod-on">3. Escribí el código de 6 dígitos que muestra la app</label>
            <input
              id="cod-on"
              formControlName="codigo"
              inputmode="numeric"
              autocomplete="one-time-code"
              maxlength="6"
            />
            <button type="submit" [disabled]="enviando()">Activar</button>
          </form>
        } @else {
          <p>
            Además de la contraseña, al ingresar te pedimos un código que cambia cada 30 segundos en
            una app de tu celular. Así, aunque alguien sepa tu contraseña, no puede entrar.
          </p>
          <button type="button" (click)="empezar()" [disabled]="enviando()">Activar</button>
        }
        @if (error()) {
          <p class="error" role="alert">{{ error() }}</p>
        }
        @if (mensaje()) {
          <p class="exito" role="status">{{ mensaje() }}</p>
        }
      </section>
    }
  `,
})
export class Seguridad {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly motivo = input<string>();

  protected readonly config = signal<Configuracion2fa | null>(null);
  protected readonly qr = signal<string | null>(null);
  protected readonly enviando = signal(false);
  protected readonly reenviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly mensaje = signal<string | null>(null);
  protected readonly mensajeMail = signal<string | null>(null);

  protected readonly confirmar = this.fb.group({
    codigo: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });
  protected readonly desactivar = this.fb.group({
    password: ['', Validators.required],
    codigo: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  protected reenviar(): void {
    this.reenviando.set(true);
    this.auth.reenviarVerificacion().subscribe({
      next: () => {
        this.mensajeMail.set('Te mandamos otro link. Revisá también la carpeta de spam.');
        this.reenviando.set(false);
      },
      error: (e) => {
        this.mensajeMail.set(leerError(e).mensaje);
        this.reenviando.set(false);
      },
    });
  }

  protected empezar(): void {
    this.ejecutando();
    this.auth.iniciar2fa().subscribe({
      next: async (c) => {
        this.config.set(c);
        // El QR se dibuja acá mismo: el secreto no se manda a ningún servicio externo.
        this.qr.set(await toDataURL(c.uri, { width: 200, margin: 1 }));
        this.enviando.set(false);
      },
      error: (e) => this.fallo(e),
    });
  }

  protected activar(): void {
    if (this.confirmar.invalid || this.enviando()) {
      this.confirmar.markAllAsTouched();
      this.error.set('Escribí los 6 dígitos que muestra la app.');
      return;
    }
    this.ejecutando();
    this.auth.confirmar2fa(this.confirmar.getRawValue().codigo).subscribe({
      next: (u) => {
        this.config.set(null);
        this.qr.set(null);
        this.confirmar.reset();
        this.enviando.set(false);
        if (u.rol === 'ADMIN' && this.motivo() === 'admin') {
          this.router.navigateByUrl('/admin/eventos');
        } else {
          this.mensaje.set('Verificación en dos pasos activada.');
        }
      },
      error: (e) => this.fallo(e),
    });
  }

  protected apagar(): void {
    if (this.desactivar.invalid || this.enviando()) {
      this.desactivar.markAllAsTouched();
      return;
    }
    this.ejecutando();
    const { password, codigo } = this.desactivar.getRawValue();
    this.auth.desactivar2fa(password, codigo).subscribe({
      next: () => {
        this.desactivar.reset();
        this.mensaje.set('Verificación en dos pasos desactivada.');
        this.enviando.set(false);
      },
      error: (e) => this.fallo(e),
    });
  }

  private ejecutando(): void {
    this.enviando.set(true);
    this.error.set(null);
    this.mensaje.set(null);
  }

  private fallo(e: unknown): void {
    this.error.set(leerError(e).mensaje);
    this.enviando.set(false);
  }
}
