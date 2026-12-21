import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../api/api.service';
import { ESTADOS_EVENTO, EventoResumen, TIPOS_EVENTO } from '../../api/modelos';
import { leerError } from '../../auth/errores';
import { fecha, fechaHora } from '../../compartido/formato';

/** Eventos publicados, para que el instructor elija dónde inscribir. */
@Component({
  selector: 'app-eventos',
  imports: [RouterLink],
  template: `
    <h2>Eventos</h2>
    @if (error()) {
      <p class="error" role="alert">{{ error() }}</p>
    }
    @for (e of eventos(); track e.id) {
      <article class="tarjeta item">
        <div>
          <h3>
            <a [routerLink]="['/eventos', e.id]">{{ e.nombre }}</a>
          </h3>
          <p class="ayuda">
            {{ tipos[e.tipo] }} · {{ e.disciplina }}
            @if (e.fechaInicio) {
              · {{ fecha(e.fechaInicio) }}
              @if (e.fechaFin && e.fechaFin !== e.fechaInicio) {
                al {{ fecha(e.fechaFin) }}
              }
            }
            @if (e.lugar) {
              · {{ e.lugar }}
            }
          </p>
          @if (e.aceptaInscripciones && e.cierreInscripcion) {
            <p class="ayuda">Cierra la inscripción: {{ fechaHora(e.cierreInscripcion) }}</p>
          }
        </div>
        <span class="etiqueta" [class.abierto]="e.aceptaInscripciones">
          {{ e.aceptaInscripciones ? 'Inscripción abierta' : estados[e.estado] }}
        </span>
      </article>
    } @empty {
      @if (!cargando()) {
        <p class="tarjeta">Todavía no hay eventos publicados.</p>
      }
    }
  `,
})
export class Eventos {
  private readonly api = inject(ApiService);
  protected readonly eventos = signal<EventoResumen[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly tipos = TIPOS_EVENTO;
  protected readonly estados = ESTADOS_EVENTO;
  protected readonly fecha = fecha;
  protected readonly fechaHora = fechaHora;

  constructor() {
    this.api.eventos().subscribe({
      next: (e) => {
        // Primero los que aceptan inscripciones.
        this.eventos.set(
          [...e].sort((a, b) => Number(b.aceptaInscripciones) - Number(a.aceptaInscripciones)),
        );
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(leerError(e).mensaje);
        this.cargando.set(false);
      },
    });
  }
}
