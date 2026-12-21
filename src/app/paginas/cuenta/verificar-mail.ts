import { Component, inject, input, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { leerError } from '../../auth/errores';

/** Se llega desde el link del mail: /verificar-mail?token=... */
@Component({
  selector: 'app-verificar-mail',
  imports: [RouterLink],
  template: `
    <section class="tarjeta">
      <h2>Confirmar mail</h2>
      @switch (estado()) {
        @case ('cargando') {
          <p>Confirmando...</p>
        }
        @case ('ok') {
          <p role="status">¡Listo! Tu mail quedó confirmado y ya podés inscribir alumnos.</p>
          <p><a routerLink="/">Ir al inicio</a></p>
        }
        @default {
          <p class="error" role="alert">{{ error() }}</p>
          <p>
            Si ya ingresaste, podés pedir otro link desde el aviso de arriba o desde
            <a routerLink="/seguridad">Seguridad</a>.
          </p>
        }
      }
    </section>
  `,
})
export class VerificarMail implements OnInit {
  private readonly auth = inject(AuthService);
  readonly token = input<string>();
  protected readonly estado = signal<'cargando' | 'ok' | 'error'>('cargando');
  protected readonly error = signal('El link no es válido.');

  ngOnInit(): void {
    const token = this.token();
    if (!token) {
      this.estado.set('error');
      return;
    }
    this.auth.verificarMail(token).subscribe({
      next: () => this.estado.set('ok'),
      error: (e) => {
        this.error.set(leerError(e).mensaje);
        this.estado.set('error');
      },
    });
  }
}
