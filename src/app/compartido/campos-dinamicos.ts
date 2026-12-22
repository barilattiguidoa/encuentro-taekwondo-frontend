import { Component, input } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Campo, DatosInscripcion, Graduacion, RangoNumero } from '../api/modelos';

/** Arma el formulario de inscripción según los campos que pide el evento. */
export function crearFormularioCampos(
  campos: Campo[],
  valores: DatosInscripcion,
  graduaciones: Graduacion[],
): FormGroup<Record<string, FormControl<unknown>>> {
  const controles: Record<string, FormControl<unknown>> = {};
  for (const campo of campos) {
    const validadores: ValidatorFn[] = [];
    if (campo.obligatorio) {
      validadores.push(Validators.required);
    }
    if (campo.tipo === 'TEXTO') {
      validadores.push(Validators.maxLength(500));
    }
    if (campo.tipo === 'NUMERO' && campo.opciones && !Array.isArray(campo.opciones)) {
      const rango = campo.opciones as RangoNumero;
      if (rango.min != null) validadores.push(Validators.min(rango.min));
      if (rango.max != null) validadores.push(Validators.max(rango.max));
    }
    controles[campo.clave] = new FormControl<unknown>(
      valorInicial(campo, valores[campo.clave], graduaciones),
      validadores,
    );
  }
  return new FormGroup(controles);
}

function valorInicial(
  campo: Campo,
  valor: DatosInscripcion[string] | undefined,
  graduaciones: Graduacion[],
): unknown {
  if (valor === undefined || valor === null) {
    return null;
  }
  // Las inscripciones guardan el nombre de la graduación; el formulario trabaja con el id.
  if (campo.tipo === 'GRADUACION' && typeof valor === 'string') {
    return graduaciones.find((g) => g.nombre === valor)?.id ?? null;
  }
  return valor;
}

/** Saca los valores vacíos antes de mandar (el back-end completa con la ficha lo que falte). */
export function valoresDelFormulario(grupo: FormGroup): DatosInscripcion {
  const datos: DatosInscripcion = {};
  for (const [clave, valor] of Object.entries(grupo.getRawValue() as Record<string, unknown>)) {
    if (valor !== null && valor !== undefined && valor !== '') {
      datos[clave] = valor as string | number | boolean;
    }
  }
  return datos;
}

/** Muestra un input por cada campo del evento. */
@Component({
  selector: 'app-campos-dinamicos',
  imports: [ReactiveFormsModule],
  template: `
    <div [formGroup]="grupo()" class="campos">
      @for (campo of campos(); track campo.clave) {
        @let id = 'campo-' + campo.clave;
        <label [for]="id">
          {{ campo.etiqueta }}
          @if (campo.obligatorio) {
            <span class="obligatorio" aria-hidden="true">*</span>
          }
        </label>
        @switch (campo.tipo) {
          @case ('NUMERO') {
            <input
              [id]="id"
              type="number"
              step="any"
              [formControlName]="campo.clave"
              [attr.min]="rango(campo).min ?? null"
              [attr.max]="rango(campo).max ?? null"
            />
          }
          @case ('FECHA') {
            <input [id]="id" type="date" [formControlName]="campo.clave" />
          }
          @case ('LISTA') {
            <select [id]="id" [formControlName]="campo.clave">
              <option [ngValue]="null">Elegí una opción</option>
              @for (op of opciones(campo); track op) {
                <option [ngValue]="op">{{ op }}</option>
              }
            </select>
          }
          @case ('SI_NO') {
            <select [id]="id" [formControlName]="campo.clave">
              <option [ngValue]="null">Elegí</option>
              <option [ngValue]="true">Sí</option>
              <option [ngValue]="false">No</option>
            </select>
          }
          @case ('GRADUACION') {
            <select [id]="id" [formControlName]="campo.clave">
              <option [ngValue]="null">Elegí la graduación</option>
              @for (g of graduaciones(); track g.id) {
                <option [ngValue]="g.id">{{ g.nombre }}</option>
              }
            </select>
          }
          @default {
            <input [id]="id" [formControlName]="campo.clave" maxlength="500" />
          }
        }
        @if (campo.ayuda) {
          <small class="ayuda">{{ campo.ayuda }}</small>
        }
        @if (campo.campoAlumno) {
          <small class="ayuda">Si lo dejás vacío se toma de la ficha del alumno.</small>
        }
        @if (grupo().controls[campo.clave]?.touched && grupo().controls[campo.clave]?.invalid) {
          <small class="error-campo">Revisá este dato.</small>
        }
        @if (errores()[campo.clave]; as msj) {
          <small class="error-campo">{{ msj }}</small>
        }
      }
    </div>
  `,
  styles: `
    .campos {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }
    .obligatorio {
      color: var(--rojo);
    }
  `,
})
export class CamposDinamicos {
  readonly grupo = input.required<FormGroup>();
  readonly campos = input.required<Campo[]>();
  readonly graduaciones = input<Graduacion[]>([]);
  readonly errores = input<Record<string, string>>({});

  protected opciones(campo: Campo): string[] {
    return Array.isArray(campo.opciones) ? campo.opciones : [];
  }

  protected rango(campo: Campo): RangoNumero {
    return campo.opciones && !Array.isArray(campo.opciones) ? campo.opciones : {};
  }
}
