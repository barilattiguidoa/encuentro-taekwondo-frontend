import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../api/api.service';
import { EventoDetalle, Inscripto } from '../../api/modelos';
import { leerError } from '../../auth/errores';
import { fechaHora, valorDeCampo } from '../../compartido/formato';

/** Lista de inscriptos de un evento para el admin, con filtro y descarga a Excel (CSV). */
@Component({
  selector: 'app-inscriptos',
  imports: [RouterLink, FormsModule],
  styles: `
    .buscador {
      max-width: 24rem;
      margin-bottom: 1rem;
    }
  `,
  template: `
    @if (evento(); as e) {
      <div class="encabezado">
        <h2>Inscriptos: {{ e.nombre }}</h2>
        <button type="button" (click)="descargar()" [disabled]="descargando()">
          Descargar Excel (CSV)
        </button>
      </div>
      <p>
        <a [routerLink]="['/admin/eventos', e.id]">Volver al evento</a> ·
        {{ activos() }} confirmados de {{ inscriptos().length }}
      </p>
      <form class="buscador" (submit)="$event.preventDefault()">
        <label for="filtro">Buscar</label>
        <input id="filtro" name="filtro" [(ngModel)]="filtro" placeholder="Alumno o instructor" />
      </form>
      <div class="tarjeta tabla">
        <table>
          <thead>
            <tr>
              <th>Alumno</th>
              <th>Instructor</th>
              @for (c of columnas(); track c.clave) {
                <th>{{ c.etiqueta }}</th>
              }
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (i of filtrados(); track i.id) {
              <tr [class.cancelada]="i.estado === 'CANCELADA'">
                <td>{{ i.alumno }}</td>
                <td>
                  {{ i.instructor }}<br /><small class="ayuda">{{ i.instructorEmail }}</small>
                </td>
                @for (c of columnas(); track c.clave) {
                  <td>{{ valor(c.tipo, i.datos[c.clave]) }}</td>
                }
                <td>
                  {{ i.estado === 'CANCELADA' ? 'Cancelada' : 'Confirmada' }}
                  <br /><small class="ayuda">{{ fechaHora(i.creadoEn) }}</small>
                </td>
                <td class="acciones-fila">
                  @if (i.estado === 'CANCELADA') {
                    <button type="button" class="chico neutro" (click)="estado(i, 'CONFIRMADA')">
                      Confirmar
                    </button>
                  } @else {
                    <button type="button" class="chico peligro" (click)="estado(i, 'CANCELADA')">
                      Cancelar
                    </button>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td [attr.colspan]="columnas().length + 4">No hay inscriptos.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
    @if (error()) {
      <p class="error" role="alert">{{ error() }}</p>
    }
  `,
})
export class Inscriptos implements OnInit {
  private readonly api = inject(ApiService);
  readonly id = input.required<string>();

  protected readonly evento = signal<EventoDetalle | null>(null);
  protected readonly inscriptos = signal<Inscripto[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly descargando = signal(false);
  protected readonly filtroTexto = signal('');
  protected readonly valor = valorDeCampo;
  protected readonly fechaHora = fechaHora;

  protected get filtro(): string {
    return this.filtroTexto();
  }
  protected set filtro(v: string) {
    this.filtroTexto.set(v);
  }

  /** Nombre y apellido ya están en la columna "Alumno". */
  protected readonly columnas = computed(() =>
    (this.evento()?.campos ?? []).filter(
      (c) => c.campoAlumno !== 'nombre' && c.campoAlumno !== 'apellido',
    ),
  );
  protected readonly activos = computed(
    () => this.inscriptos().filter((i) => i.estado !== 'CANCELADA').length,
  );
  protected readonly filtrados = computed(() => {
    const f = this.filtroTexto().trim().toLowerCase();
    if (!f) return this.inscriptos();
    return this.inscriptos().filter((i) =>
      `${i.alumno} ${i.instructor} ${i.instructorEmail}`.toLowerCase().includes(f),
    );
  });

  ngOnInit(): void {
    const id = Number(this.id());
    forkJoin({ evento: this.api.eventoAdmin(id), inscriptos: this.api.inscriptos(id) }).subscribe({
      next: (r) => {
        this.evento.set(r.evento);
        this.inscriptos.set(r.inscriptos);
      },
      error: (e) => this.error.set(leerError(e).mensaje),
    });
  }

  protected estado(i: Inscripto, estado: 'CONFIRMADA' | 'CANCELADA'): void {
    this.api.cambiarEstadoInscripcion(i.id, estado).subscribe({
      next: (nuevo) => this.inscriptos.update((l) => l.map((x) => (x.id === nuevo.id ? nuevo : x))),
      error: (e) => this.error.set(leerError(e).mensaje),
    });
  }

  /** El CSV pide el token, así que se baja con HttpClient y se guarda desde el navegador. */
  protected descargar(): void {
    const e = this.evento();
    if (!e) return;
    this.descargando.set(true);
    this.api.inscriptosCsv(e.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `inscriptos-${e.id}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        this.descargando.set(false);
      },
      error: (err) => {
        this.error.set(leerError(err).mensaje);
        this.descargando.set(false);
      },
    });
  }
}
