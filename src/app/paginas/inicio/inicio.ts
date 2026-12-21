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
        <div class="acciones">
          <a class="boton" routerLink="/eventos">Ver eventos e inscribir</a>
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
