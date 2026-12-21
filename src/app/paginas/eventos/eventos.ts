import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../api/api.service';
import { ESTADOS_EVENTO, EventoResumen, TIPOS_EVENTO } from '../../api/modelos';
import { leerError } from '../../auth/errores';
import { fecha, fechaHora } from '../../compartido/formato';

/**
 * "Eventos inscriptos": los eventos donde el instructor ya anotó alumnos. A un evento nuevo se
 * entra solamente con el link que comparte el organizador.
 */
@Component({
  selector: 'app-eventos',
  imports: [FormsModule, RouterLink],
  template: `
    <h2>Eventos inscriptos</h2>
    <form class="tarjeta" (ngSubmit)="abrirLink()" novalidate>
      <label for="link">¿Te pasaron el link de un evento?</label>
      <div class="abrir-link">
        <input
          id="link"
          name="link"
          [(ngModel)]="link"
          placeholder="Pegá el link acá"
          autocomplete="off"
        />
        <button type="submit">Abrir</button>
      </div>
      @if (linkInvalido()) {
        <small class="error-campo">Eso no parece un link de evento.</small>
      }
    </form>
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
        <p class="tarjeta">
          Todavía no inscribiste alumnos en ningún evento. Para anotarte, abrí el link del evento
          que te pasó el organizador.
        </p>
      }
    }
  `,
})
export class Eventos {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  protected link = '';
  protected readonly linkInvalido = signal(false);
  protected readonly eventos = signal<EventoResumen[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly tipos = TIPOS_EVENTO;
  protected readonly estados = ESTADOS_EVENTO;
  protected readonly fecha = fecha;
  protected readonly fechaHora = fechaHora;

  constructor() {
    this.api.eventosInscriptos().subscribe({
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

  /** Acepta el link entero (https://.../e/CODIGO) o solo el código. */
  protected abrirLink(): void {
    const codigo = codigoDelLink(this.link);
    this.linkInvalido.set(!codigo);
    if (codigo) this.router.navigate(['/e', codigo]);
  }
}

export function codigoDelLink(texto: string): string | null {
  const limpio = texto.trim();
  const m = limpio.match(/\/e\/([A-Za-z0-9_-]+)/) ?? limpio.match(/^([A-Za-z0-9_-]{20,64})$/);
  return m ? m[1] : null;
}
