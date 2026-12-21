import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink],
  template: `
    @if (auth.usuario(); as u) {
      <section class="tarjeta">
        <h2>Hola, {{ u.nombre || u.username }}</h2>
        <p>
          Ingresaste como <strong>{{ u.rol === 'ADMIN' ? 'administrador' : 'instructor' }}</strong>.
        </p>
        <p class="ayuda">
          Para anotar alumnos en un evento nuevo, abrí el link que te pasó el organizador.
        </p>
        <div class="acciones">
          <a class="boton" routerLink="/eventos">Eventos disponibles</a>
          <a class="boton neutro" routerLink="/alumnos">Mis alumnos</a>
          @if (u.rol === 'ADMIN') {
            <a class="boton neutro" routerLink="/admin/eventos">Administrar eventos</a>
          }
        </div>
      </section>
    }
  `,
})
export class Inicio {
  protected readonly auth = inject(AuthService);
}
