import { Component, inject } from '@angular/core';
import { AuthService } from '../../auth/auth.service';

@Component({
  selector: 'app-inicio',
  template: `
    @if (auth.usuario(); as u) {
      <section class="tarjeta">
        <h2>Hola, {{ u.nombre || u.username }}</h2>
        <p>
          Ingresaste como <strong>{{ u.rol === 'ADMIN' ? 'administrador' : 'instructor' }}</strong>.
        </p>
        <p>Pronto vas a poder ver los eventos e inscribir a tus alumnos desde acá.</p>
      </section>
    }
  `,
})
export class Inicio {
  protected readonly auth = inject(AuthService);
}
