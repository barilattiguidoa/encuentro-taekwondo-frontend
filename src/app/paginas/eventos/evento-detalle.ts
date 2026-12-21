import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormGroup, FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin, map, Observable, switchMap } from 'rxjs';
import {
  camposAlumnoNuevo,
  datosEscritosAMano,
  erroresAlumnoNuevo,
  separarAlumnoNuevo,
} from '../../compartido/alumno-nuevo';
import { ApiService } from '../../api/api.service';
import {
  Alumno,
  Disciplina,
  EventoDetalle as Evento,
  Inscripcion,
  TIPOS_EVENTO,
} from '../../api/modelos';
import { leerError } from '../../auth/errores';
import {
  CamposDinamicos,
  crearFormularioCampos,
  valoresDelFormulario,
} from '../../compartido/campos-dinamicos';
import { fecha, fechaHora, valorDeCampo } from '../../compartido/formato';

/**
 * Detalle de un evento: el instructor inscribe alumnos y ve, edita o cancela sus inscripciones.
 * Se abre desde el link del admin (/e/:codigo) o desde "Eventos disponibles" (/eventos/:id).
 */
@Component({
  selector: 'app-evento-detalle',
  imports: [FormsModule, CamposDinamicos],
  template: `
    @if (evento(); as e) {
      <section class="tarjeta">
        <h2>{{ e.nombre }}</h2>
        <p class="ayuda">
          {{ tipos[e.tipo] }} · {{ e.disciplina }}
          @if (e.fechaInicio) {
            · {{ fecha(e.fechaInicio) }}
          }
          @if (e.lugar) {
            · {{ e.lugar }}
          }
        </p>
        @if (e.descripcion) {
          <p class="descripcion">{{ e.descripcion }}</p>
        }
        @if (e.aceptaInscripciones) {
          @if (e.cierreInscripcion) {
            <p>Podés inscribir hasta el {{ fechaHora(e.cierreInscripcion) }}.</p>
          }
        } @else {
          <p class="aviso">Este evento no acepta inscripciones en este momento.</p>
        }
      </section>

      @if (e.aceptaInscripciones) {
        <section class="tarjeta">
          <h3>
            {{ editando() ? 'Editar inscripción de ' + editando()!.alumno : 'Inscribir alumno' }}
          </h3>
          @if (!editando()) {
            <label for="alumno">Alumno</label>
            <select id="alumno" [ngModel]="alumnoId()" (ngModelChange)="elegirAlumno($event)">
              <option [ngValue]="null">Elegí un alumno</option>
              <option [ngValue]="NUEVO">+ Alumno nuevo (no está en Mis alumnos)</option>
              @for (a of disponibles(); track a.id) {
                <option [ngValue]="a.id">{{ a.apellido }}, {{ a.nombre }}</option>
              }
            </select>
            @if (alumnoId() === NUEVO) {
              <p class="ayuda">
                Cargá los datos del alumno: queda guardado en Mis alumnos. Nombre, apellido y
                documento son obligatorios, y también los datos que el evento pide como
                obligatorios.
              </p>
            }
          }
          @if (documentoPropio(); as dp) {
            <div class="aviso" role="alert">
              <p>{{ dp.mensaje }}</p>
              <div class="acciones">
                <button type="button" class="chico" (click)="usarDatosCargados()">
                  Usar los datos ya cargados
                </button>
                <button type="button" class="chico neutro" (click)="inscribirConLoEscrito()">
                  Inscribirlo con los datos que escribí
                </button>
              </div>
              <small class="ayuda">
                Con los datos que escribiste se inscribe a {{ dp.alumno }} en este evento, sin
                cambiar su ficha.
              </small>
            </div>
          }
          @if (formulario(); as f) {
            <form (ngSubmit)="guardar()" novalidate>
              <app-campos-dinamicos
                [grupo]="f"
                [campos]="camposFormulario()"
                [graduaciones]="graduaciones()"
                [errores]="erroresCampos()"
              />
              @if (error()) {
                <p class="error" role="alert">{{ error() }}</p>
              }
              <div class="acciones">
                <button type="submit" [disabled]="enviando()">
                  {{ editando() ? 'Guardar cambios' : 'Inscribir' }}
                </button>
                <button type="button" class="neutro" (click)="limpiar()">Cancelar</button>
              </div>
            </form>
          }
          @if (mensaje()) {
            <p class="exito" role="status">{{ mensaje() }}</p>
          }
        </section>
      }

      <section class="tarjeta">
        <h3>Mis inscriptos en este evento</h3>
        @if (inscripciones().length === 0) {
          <p>Todavía no inscribiste a nadie.</p>
        } @else {
          <div class="tabla">
            <table>
              <thead>
                <tr>
                  <th>Alumno</th>
                  @for (c of e.campos; track c.clave) {
                    @if (c.campoAlumno !== 'nombre' && c.campoAlumno !== 'apellido') {
                      <th>{{ c.etiqueta }}</th>
                    }
                  }
                  <th>Estado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (i of inscripciones(); track i.id) {
                  <tr [class.cancelada]="i.estado === 'CANCELADA'">
                    <td>{{ i.alumno }}</td>
                    @for (c of e.campos; track c.clave) {
                      @if (c.campoAlumno !== 'nombre' && c.campoAlumno !== 'apellido') {
                        <td>{{ valor(c.tipo, i.datos[c.clave]) }}</td>
                      }
                    }
                    <td>{{ i.estado === 'CANCELADA' ? 'Cancelada' : 'Confirmada' }}</td>
                    <td class="acciones-fila">
                      @if (i.editable && i.estado !== 'CANCELADA') {
                        <button type="button" class="chico neutro" (click)="editar(i)">
                          Editar
                        </button>
                        <button type="button" class="chico peligro" (click)="cancelar(i)">
                          Cancelar
                        </button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    } @else if (error()) {
      <p class="error" role="alert">{{ error() }}</p>
    }
  `,
})
export class EventoDetalle implements OnInit {
  private readonly api = inject(ApiService);
  /** Viene de /eventos/:id (ya tiene inscriptos en el evento). */
  readonly id = input<string>();
  /** Viene de /e/:codigo (el link que compartió el admin). */
  readonly codigo = input<string>();

  protected readonly evento = signal<Evento | null>(null);
  protected readonly alumnos = signal<Alumno[]>([]);
  protected readonly inscripciones = signal<Inscripcion[]>([]);
  private readonly disciplinas = signal<Disciplina[]>([]);
  protected readonly alumnoId = signal<number | null>(null);
  protected readonly editando = signal<Inscripcion | null>(null);
  protected readonly formulario = signal<FormGroup | null>(null);
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly erroresCampos = signal<Record<string, string>>({});
  protected readonly mensaje = signal<string | null>(null);

  /** Valor del selector para "Alumno nuevo". */
  protected readonly NUEVO = -1;
  /** Si el documento del alumno nuevo ya es de un alumno propio: qué alumno es. */
  protected readonly documentoPropio = signal<{
    alumnoId: number;
    alumno: string;
    mensaje: string;
  } | null>(null);

  protected readonly tipos = TIPOS_EVENTO;
  protected readonly fecha = fecha;
  protected readonly fechaHora = fechaHora;
  protected readonly valor = valorDeCampo;

  protected readonly graduaciones = computed(
    () => this.disciplinas().find((d) => d.id === this.evento()?.disciplinaId)?.graduaciones ?? [],
  );
  /** Para un alumno nuevo: su ficha y los datos propios del evento. Si no, los del evento. */
  protected readonly camposFormulario = computed(() => {
    const e = this.evento();
    if (!e) return [];
    return this.alumnoId() === this.NUEVO && !this.editando()
      ? camposAlumnoNuevo(e.campos)
      : e.campos;
  });

  /** Alumnos que todavía no están inscriptos (o cuya inscripción se canceló). */
  protected readonly disponibles = computed(() => {
    const activos = new Set(
      this.inscripciones()
        .filter((i) => i.estado !== 'CANCELADA')
        .map((i) => i.alumnoId),
    );
    return this.alumnos().filter((a) => !activos.has(a.id));
  });

  ngOnInit(): void {
    const codigo = this.codigo();
    const evento$ = codigo ? this.api.eventoPorCodigo(codigo) : this.api.evento(Number(this.id()));
    evento$
      .pipe(
        switchMap((evento) =>
          forkJoin({
            alumnos: this.api.alumnos(),
            inscripciones: this.api.misInscripciones(evento.id),
            disciplinas: this.api.disciplinas(),
          }).pipe(map((r) => ({ ...r, evento }))),
        ),
      )
      .subscribe({
        next: (r) => {
          this.evento.set(r.evento);
          this.alumnos.set(r.alumnos);
          this.inscripciones.set(r.inscripciones);
          this.disciplinas.set(r.disciplinas);
        },
        error: (e) => this.error.set(leerError(e).mensaje),
      });
  }

  protected elegirAlumno(alumnoId: number | null): void {
    this.alumnoId.set(alumnoId);
    this.mensaje.set(null);
    this.error.set(null);
    this.erroresCampos.set({});
    this.documentoPropio.set(null);
    const evento = this.evento();
    if (!alumnoId || !evento) {
      this.formulario.set(null);
      return;
    }
    if (alumnoId === this.NUEVO) {
      this.formulario.set(
        crearFormularioCampos(camposAlumnoNuevo(evento.campos), {}, this.graduaciones()),
      );
      return;
    }
    this.api.precarga(evento.id, alumnoId, this.codigo()).subscribe({
      next: (valores) =>
        this.formulario.set(crearFormularioCampos(evento.campos, valores, this.graduaciones())),
      error: (e) => this.error.set(leerError(e).mensaje),
    });
  }

  protected editar(i: Inscripcion): void {
    const evento = this.evento()!;
    this.editando.set(i);
    this.alumnoId.set(i.alumnoId);
    this.mensaje.set(null);
    this.error.set(null);
    this.erroresCampos.set({});
    this.formulario.set(crearFormularioCampos(evento.campos, i.datos, this.graduaciones()));
  }

  protected guardar(): void {
    const f = this.formulario();
    const evento = this.evento();
    const alumnoId = this.alumnoId();
    if (!f || !evento || !alumnoId || this.enviando()) return;
    if (f.invalid) {
      f.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    this.erroresCampos.set({});
    const datos = valoresDelFormulario(f);
    const editando = this.editando();
    const nuevo = !editando && alumnoId === this.NUEVO;
    let pedido;
    if (editando) {
      pedido = this.api.actualizarInscripcion(editando.id, datos);
    } else if (nuevo) {
      const partes = separarAlumnoNuevo(datos, evento.disciplinaId);
      pedido = this.api.inscribirNuevo(evento.id, partes.alumno, partes.datos, this.codigo());
    } else {
      pedido = this.api.inscribir(evento.id, alumnoId, datos, this.codigo());
    }
    this.enviar(pedido, editando ? 'Inscripción actualizada.' : null, nuevo);
  }

  /** El documento ya era de un alumno propio: se pasa a ese alumno con los datos de su ficha. */
  protected usarDatosCargados(): void {
    const dp = this.documentoPropio();
    if (dp) this.elegirAlumno(dp.alumnoId);
  }

  /** El documento ya era de un alumno propio: se lo inscribe con lo escrito, sin tocar su ficha. */
  protected inscribirConLoEscrito(): void {
    const dp = this.documentoPropio();
    const f = this.formulario();
    const evento = this.evento();
    if (!dp || !f || !evento || this.enviando()) return;
    this.enviando.set(true);
    this.error.set(null);
    const datos = datosEscritosAMano(valoresDelFormulario(f), evento.campos);
    this.enviar(this.api.inscribir(evento.id, dp.alumnoId, datos, this.codigo()), null, true);
  }

  private enviar(pedido: Observable<Inscripcion>, mensaje: string | null, nuevo: boolean): void {
    const evento = this.evento()!;
    pedido.subscribe({
      next: (insc) => {
        this.inscripciones.update((lista) => [...lista.filter((x) => x.id !== insc.id), insc]);
        this.limpiar();
        this.mensaje.set(mensaje ?? `${insc.alumno} quedó inscripto.`);
        this.enviando.set(false);
        // Un alumno nuevo quedó en "Mis alumnos": se actualiza la lista.
        if (nuevo) this.api.alumnos().subscribe((a) => this.alumnos.set(a));
      },
      error: (e) => {
        const { mensaje: msj, campos } = leerError(e);
        const cuerpo = e instanceof HttpErrorResponse ? e.error : null;
        if (nuevo && cuerpo?.motivo === 'DOCUMENTO_PROPIO') {
          this.documentoPropio.set({
            alumnoId: cuerpo.alumnoId,
            alumno: cuerpo.alumno,
            mensaje: msj,
          });
        } else {
          this.error.set(msj);
        }
        this.erroresCampos.set(
          this.alumnoId() === this.NUEVO ? erroresAlumnoNuevo(campos, evento.campos) : campos,
        );
        this.enviando.set(false);
      },
    });
  }

  protected cancelar(i: Inscripcion): void {
    this.api.cancelarInscripcion(i.id).subscribe({
      next: (insc) => {
        this.inscripciones.update((lista) => lista.map((x) => (x.id === insc.id ? insc : x)));
        if (this.editando()?.id === insc.id) this.limpiar();
        this.mensaje.set(`Se canceló la inscripción de ${insc.alumno}.`);
      },
      error: (e) => this.error.set(leerError(e).mensaje),
    });
  }

  protected limpiar(): void {
    this.documentoPropio.set(null);
    this.editando.set(null);
    this.alumnoId.set(null);
    this.formulario.set(null);
    this.erroresCampos.set({});
    this.error.set(null);
  }
}
