import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../api/api.service';
import { AlumnoDatos } from '../../api/modelos';
import { leerError } from '../../auth/errores';

/** Alta y edición de un alumno. */
@Component({
  selector: 'app-alumno-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="tarjeta">
      <h2>{{ id() ? 'Editar alumno' : 'Nuevo alumno' }}</h2>
      <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
        <div class="fila">
          <div>
            <label for="nombre">Nombre *</label>
            <input id="nombre" formControlName="nombre" maxlength="100" />
            @if (invalido('nombre')) {
              <small class="error-campo">Ingresá el nombre.</small>
            }
          </div>
          <div>
            <label for="apellido">Apellido *</label>
            <input id="apellido" formControlName="apellido" maxlength="100" />
            @if (invalido('apellido')) {
              <small class="error-campo">Ingresá el apellido.</small>
            }
          </div>
        </div>
        <div class="fila">
          <div>
            <label for="documento">Documento *</label>
            <input id="documento" formControlName="documento" maxlength="30" />
            @if (invalido('documento')) {
              <small class="error-campo">Ingresá el documento.</small>
            }
            <small class="ayuda">No se puede repetir: cada alumno se carga una sola vez.</small>
          </div>
          <div>
            <label for="fechaNacimiento">Fecha de nacimiento</label>
            <input id="fechaNacimiento" type="date" formControlName="fechaNacimiento" />
          </div>
        </div>
        <div class="fila">
          <div>
            <label for="sexo">Sexo</label>
            <select id="sexo" formControlName="sexo">
              <option value="">Sin indicar</option>
              <option value="F">Femenino</option>
              <option value="M">Masculino</option>
              <option value="X">X</option>
            </select>
          </div>
          <div>
            <label for="disciplinaId">Disciplina</label>
            <select id="disciplinaId" formControlName="disciplinaId">
              <option [ngValue]="null">Elegí</option>
              @for (d of disciplinas() ?? []; track d.id) {
                <option [ngValue]="d.id">{{ d.nombre }}</option>
              }
            </select>
          </div>
        </div>
        <label for="graduacionId">Graduación</label>
        <select id="graduacionId" formControlName="graduacionId">
          <option [ngValue]="null">Sin indicar</option>
          @for (g of graduaciones(); track g.id) {
            <option [ngValue]="g.id">{{ g.nombre }}</option>
          }
        </select>
        <div class="fila">
          <div>
            <label for="pesoKg">Peso (kg)</label>
            <input
              id="pesoKg"
              type="number"
              step="0.1"
              min="1"
              max="400"
              formControlName="pesoKg"
            />
          </div>
          <div>
            <label for="alturaCm">Altura (cm)</label>
            <input
              id="alturaCm"
              type="number"
              step="1"
              min="30"
              max="260"
              formControlName="alturaCm"
            />
          </div>
        </div>
        @for (msj of mensajesServidor(); track msj) {
          <small class="error-campo">{{ msj }}</small>
        }
        @if (error()) {
          <p class="error" role="alert">{{ error() }}</p>
        }
        <div class="acciones">
          <button type="submit" [disabled]="enviando()">Guardar</button>
          <a class="boton neutro" routerLink="/alumnos">Volver</a>
          @if (id()) {
            <button type="button" class="peligro" (click)="borrar()" [disabled]="enviando()">
              Dar de baja
            </button>
          }
        </div>
      </form>
    </section>
  `,
})
export class AlumnoForm implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  readonly id = input<string>();

  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    apellido: ['', [Validators.required, Validators.maxLength(100)]],
    documento: ['', [Validators.required, Validators.maxLength(30)]],
    fechaNacimiento: [''],
    sexo: [''],
    disciplinaId: this.fb.control<number | null>(null),
    graduacionId: this.fb.control<number | null>(null),
    pesoKg: this.fb.control<number | null>(null),
    alturaCm: this.fb.control<number | null>(null),
  });
  protected readonly disciplinas = toSignal(this.api.disciplinas());
  private readonly disciplinaElegida = toSignal(this.form.controls.disciplinaId.valueChanges, {
    initialValue: null,
  });
  protected readonly graduaciones = computed(() => {
    const lista = this.disciplinas() ?? [];
    const id = this.disciplinaElegida() ?? (lista.length === 1 ? lista[0].id : null);
    return lista.find((d) => d.id === id)?.graduaciones ?? [];
  });
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly mensajesServidor = signal<string[]>([]);

  ngOnInit(): void {
    const id = this.id();
    if (!id) {
      // Si hay una sola disciplina (hoy Taekwon-do ITF), se elige sola.
      this.api.disciplinas().subscribe((d) => {
        if (d.length === 1) this.form.controls.disciplinaId.setValue(d[0].id);
      });
      return;
    }
    this.api.alumno(Number(id)).subscribe({
      next: (a) =>
        this.form.setValue({
          nombre: a.nombre,
          apellido: a.apellido,
          documento: a.documento ?? '',
          fechaNacimiento: a.fechaNacimiento ?? '',
          sexo: a.sexo ?? '',
          disciplinaId: a.disciplinaId,
          graduacionId: a.graduacionId,
          pesoKg: a.pesoKg,
          alturaCm: a.alturaCm,
        }),
      error: (e) => this.error.set(leerError(e).mensaje),
    });
  }

  protected invalido(campo: 'nombre' | 'apellido' | 'documento'): boolean {
    const c = this.form.controls[campo];
    return c.touched && c.invalid;
  }

  protected guardar(): void {
    if (this.form.invalid || this.enviando()) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    this.mensajesServidor.set([]);
    const v = this.form.getRawValue();
    const datos: AlumnoDatos = {
      nombre: v.nombre,
      apellido: v.apellido,
      documento: v.documento || null,
      fechaNacimiento: v.fechaNacimiento || null,
      sexo: (v.sexo || null) as AlumnoDatos['sexo'],
      disciplinaId: v.disciplinaId,
      graduacionId: v.graduacionId,
      pesoKg: v.pesoKg,
      alturaCm: v.alturaCm,
    };
    const id = this.id();
    const pedido = id ? this.api.actualizarAlumno(Number(id), datos) : this.api.crearAlumno(datos);
    pedido.subscribe({
      next: () => this.router.navigateByUrl('/alumnos'),
      error: (e) => {
        const { mensaje, campos } = leerError(e);
        this.error.set(mensaje);
        this.mensajesServidor.set(Object.values(campos));
        this.enviando.set(false);
      },
    });
  }

  protected borrar(): void {
    const id = this.id();
    if (!id) return;
    this.enviando.set(true);
    this.api.borrarAlumno(Number(id)).subscribe({
      next: () => this.router.navigateByUrl('/alumnos'),
      error: (e) => {
        this.error.set(leerError(e).mensaje);
        this.enviando.set(false);
      },
    });
  }
}
