import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../api/api.service';
import { ESTADOS_EVENTO, EventoResumen, TIPOS_EVENTO } from '../../api/modelos';
import { leerError } from '../../auth/errores';
import { fecha } from '../../compartido/formato';

@Component({
  selector: 'app-eventos-admin',
  imports: [RouterLink],
  template: `
    <div class="encabezado">
      <h2>Administrar eventos</h2>
      <a class="boton" routerLink="/admin/eventos/nuevo">Crear evento</a>
    </div>
    @if (error()) {
      <p class="error" role="alert">{{ error() }}</p>
    }
    @if (eventos().length > 0) {
      <div class="tarjeta tabla">
        <table>
          <thead>
            <tr>
              <th>Evento</th>
              <th>Fecha</th>
              <th>Estado</th>
              <th>Inscriptos</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (e of eventos(); track e.id) {
              <tr>
                <td>
                  <a [routerLink]="['/admin/eventos', e.id]">{{ e.nombre }}</a>
                  <br /><small class="ayuda">{{ tipos[e.tipo] }} · {{ e.disciplina }}</small>
                </td>
                <td>{{ fecha(e.fechaInicio) }}</td>
                <td>{{ estados[e.estado] }}</td>
                <td>{{ e.inscriptos }}</td>
                <td class="acciones-fila">
                  <a
                    class="boton chico neutro"
                    [routerLink]="['/admin/eventos', e.id, 'inscriptos']"
                    >Inscriptos</a
                  >
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else if (!cargando()) {
      <p class="tarjeta">Todavía no creaste eventos.</p>
    }
  `,
})
export class EventosAdmin {
  private readonly api = inject(ApiService);
  protected readonly eventos = signal<EventoResumen[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly tipos = TIPOS_EVENTO;
  protected readonly estados = ESTADOS_EVENTO;
  protected readonly fecha = fecha;

  constructor() {
    this.api.eventosAdmin().subscribe({
      next: (e) => {
        this.eventos.set(e);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(leerError(e).mensaje);
        this.cargando.set(false);
      },
    });
  }
}
