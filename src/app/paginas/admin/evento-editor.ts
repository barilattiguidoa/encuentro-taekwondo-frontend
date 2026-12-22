import { Component, inject, input, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormsModule,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../api/api.service';
import {
  CAMPOS_ALUMNO,
  ESTADOS_EVENTO,
  EstadoEvento,
  EventoDatos,
  EventoDetalle,
  Plantilla,
  TIPOS_CAMPO,
  TIPOS_EVENTO,
  TipoCampo,
  TipoEvento,
} from '../../api/modelos';
import { leerError } from '../../auth/errores';
import {
  aCampo,
  aEditable,
  campoDeFicha,
  CampoEditable,
  claveDesdeEtiqueta,
} from './editor-campos';

/** "2027-03-01T23:59:00Z" → valor para <input type="datetime-local"> en hora local. */
function aLocal(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Crear o editar un evento: datos generales, datos que se piden de cada inscripto y estado. */
@Component({
  selector: 'app-evento-editor',
  imports: [ReactiveFormsModule, FormsModule, RouterLink],
  templateUrl: './evento-editor.html',
  styles: `
    .campo-fila {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      border: 1px solid var(--linea);
      border-left: 4px solid var(--celeste);
      border-radius: 2px;
      padding: 0.75rem;
      margin-bottom: 0.75rem;
    }
    .campo-fila .fila {
      grid-template-columns: 2fr 1fr 1fr;
    }
    @media (max-width: 600px) {
      .campo-fila .fila {
        grid-template-columns: 1fr;
      }
    }
    .check {
      display: flex;
      font-weight: normal;
      align-items: center;
      gap: 0.4rem;
      margin-top: 0.6rem;
    }
    .rapidos {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
      margin: 0.5rem 0 1rem;
    }
  `,
})
export class EventoEditor implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  readonly id = input<string>();

  protected readonly tipos = Object.entries(TIPOS_EVENTO) as [TipoEvento, string][];
  protected readonly tiposCampo = Object.entries(TIPOS_CAMPO) as [TipoCampo, string][];
  protected readonly estados = Object.entries(ESTADOS_EVENTO) as [EstadoEvento, string][];
  protected readonly camposAlumno = CAMPOS_ALUMNO;
  protected readonly disciplinas = toSignal(this.api.disciplinas());

  protected readonly form = inject(NonNullableFormBuilder).group({
    disciplinaId: [0, [Validators.required, Validators.min(1)]],
    tipo: ['TORNEO' as TipoEvento, Validators.required],
    nombre: ['', [Validators.required, Validators.maxLength(150)]],
    descripcion: ['', Validators.maxLength(5000)],
    lugar: ['', Validators.maxLength(200)],
    fechaInicio: [''],
    fechaFin: [''],
    cierreInscripcion: [''],
  });
  protected readonly plantillas = signal<Plantilla[]>([]);
  protected plantillaId: number | null = null;

  protected readonly evento = signal<EventoDetalle | null>(null);
  protected readonly campos = signal<CampoEditable[]>([]);
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly mensaje = signal<string | null>(null);

  ngOnInit(): void {
    this.api.disciplinas().subscribe((d) => {
      if (!this.id() && d.length > 0) this.form.controls.disciplinaId.setValue(d[0].id);
    });
    const id = this.id();
    if (!id) {
      this.api.plantillas().subscribe((p) => {
        this.plantillas.set(p);
        this.plantillaId = p[0]?.id ?? null;
      });
      return;
    }
    this.api.eventoAdmin(Number(id)).subscribe({
      next: (e) => this.cargar(e),
      error: (e) => this.error.set(leerError(e).mensaje),
    });
  }

  private cargar(e: EventoDetalle): void {
    this.evento.set(e);
    this.form.setValue({
      disciplinaId: e.disciplinaId,
      tipo: e.tipo,
      nombre: e.nombre,
      descripcion: e.descripcion ?? '',
      lugar: e.lugar ?? '',
      fechaInicio: e.fechaInicio ?? '',
      fechaFin: e.fechaFin ?? '',
      cierreInscripcion: aLocal(e.cierreInscripcion),
    });
    this.campos.set(e.campos.map(aEditable));
  }

  private datos(): EventoDatos {
    const v = this.form.getRawValue();
    return {
      disciplinaId: v.disciplinaId,
      tipo: v.tipo,
      nombre: v.nombre,
      descripcion: v.descripcion || null,
      lugar: v.lugar || null,
      fechaInicio: v.fechaInicio || null,
      fechaFin: v.fechaFin || null,
      cierreInscripcion: v.cierreInscripcion ? new Date(v.cierreInscripcion).toISOString() : null,
    };
  }

  protected guardarDatos(): void {
    if (this.form.invalid || this.enviando()) {
      this.form.markAllAsTouched();
      return;
    }
    const evento = this.evento();
    const pedido = evento
      ? this.api.actualizarEvento(evento.id, this.datos())
      : this.api.crearEvento(this.datos(), this.plantillaId);
    this.ejecutar(pedido, evento ? 'Datos guardados.' : null, (e) => {
      if (!evento) this.router.navigate(['/admin/eventos', e.id]);
    });
  }

  // ===== Campos =====

  private usadas(excepto?: CampoEditable): Set<string> {
    return new Set(
      this.campos()
        .filter((c) => c !== excepto)
        .map((c) => c.clave),
    );
  }

  protected agregarDeFicha(valor: string): void {
    this.campos.update((l) => [...l, campoDeFicha(valor, this.usadas())]);
  }

  protected agregarPersonalizado(): void {
    this.campos.update((l) => [
      ...l,
      {
        clave: claveDesdeEtiqueta('campo', this.usadas()),
        etiqueta: '',
        tipo: 'TEXTO',
        obligatorio: false,
        campoAlumno: null,
        ayuda: '',
        opcionesTexto: '',
        min: null,
        max: null,
      },
    ]);
  }

  protected yaEsta(valor: string): boolean {
    return this.campos().some((c) => c.campoAlumno === valor);
  }

  /** Mientras no se guardó, la clave sigue a la etiqueta. */
  protected cambioEtiqueta(c: CampoEditable): void {
    const existentes = new Set(this.evento()?.campos.map((x) => x.clave) ?? []);
    if (!existentes.has(c.clave) && !c.campoAlumno) {
      c.clave = claveDesdeEtiqueta(c.etiqueta, this.usadas(c));
    }
  }

  protected cambioTipo(c: CampoEditable): void {
    // Si cambia el tipo y ya no coincide con el dato de la ficha, deja de tomarse de la ficha.
    const def = CAMPOS_ALUMNO.find((x) => x.valor === c.campoAlumno);
    if (def && def.tipo !== c.tipo) c.campoAlumno = null;
  }

  protected mover(i: number, delta: number): void {
    this.campos.update((l) => {
      const copia = [...l];
      const j = i + delta;
      if (j < 0 || j >= copia.length) return l;
      [copia[i], copia[j]] = [copia[j], copia[i]];
      return copia;
    });
  }

  protected quitar(i: number): void {
    this.campos.update((l) => l.filter((_, k) => k !== i));
  }

  protected guardarCampos(): void {
    const evento = this.evento();
    if (!evento || this.enviando()) return;
    if (this.campos().some((c) => !c.etiqueta.trim())) {
      this.error.set('Todos los campos necesitan un nombre.');
      return;
    }
    this.ejecutar(
      this.api.guardarCampos(evento.id, this.campos().map(aCampo)),
      'Campos guardados.',
    );
  }

  // ===== Link para compartir =====

  protected readonly confirmarLinkNuevo = signal(false);

  protected linkDe(codigo: string): string {
    return `${window.location.origin}/e/${codigo}`;
  }

  protected seleccionar(ev: FocusEvent): void {
    (ev.target as HTMLInputElement).select();
  }

  protected copiarLink(codigo: string): void {
    navigator.clipboard?.writeText(this.linkDe(codigo)).then(
      () => this.mensaje.set('Link copiado.'),
      () => this.error.set('No se pudo copiar: seleccioná el link y copialo a mano.'),
    );
  }

  /** Por si el link se compartió donde no debía: el anterior deja de funcionar. */
  protected regenerarLink(): void {
    const evento = this.evento();
    if (!evento || this.enviando()) return;
    this.enviando.set(true);
    this.error.set(null);
    this.api.regenerarLink(evento.id).subscribe({
      next: (e) => {
        // Solo actualiza el evento: no pisa cambios sin guardar del formulario.
        this.evento.set(e);
        this.confirmarLinkNuevo.set(false);
        this.mensaje.set('Link nuevo generado. El anterior ya no funciona.');
        this.enviando.set(false);
      },
      error: (err) => {
        this.error.set(leerError(err).mensaje);
        this.enviando.set(false);
      },
    });
  }

  // ===== Estado =====

  protected cambiarEstado(estado: EstadoEvento): void {
    const evento = this.evento();
    if (!evento) return;
    this.ejecutar(this.api.cambiarEstado(evento.id, estado), 'Estado actualizado.');
  }

  protected borrar(): void {
    const evento = this.evento();
    if (!evento || this.enviando()) return;
    this.enviando.set(true);
    this.api.borrarEvento(evento.id).subscribe({
      next: () => this.router.navigateByUrl('/admin/eventos'),
      error: (e) => {
        this.error.set(leerError(e).mensaje);
        this.enviando.set(false);
      },
    });
  }

  private ejecutar(
    pedido: ReturnType<ApiService['eventoAdmin']>,
    mensaje: string | null,
    despues?: (e: EventoDetalle) => void,
  ): void {
    this.enviando.set(true);
    this.error.set(null);
    this.mensaje.set(null);
    pedido.subscribe({
      next: (e) => {
        this.cargar(e);
        this.mensaje.set(mensaje);
        this.enviando.set(false);
        despues?.(e);
      },
      error: (err) => {
        const { mensaje: m, campos } = leerError(err);
        this.error.set([m, ...Object.values(campos)].join(' '));
        this.enviando.set(false);
      },
    });
  }
}
