import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../api/api.service';
import { Alumno } from '../../api/modelos';
import { leerError } from '../../auth/errores';
import { fecha } from '../../compartido/formato';

@Component({
  selector: 'app-alumnos',
  imports: [RouterLink],
  template: `
    <div class="encabezado">
      <h2>Mis alumnos</h2>
      <a class="boton" routerLink="/alumnos/nuevo">Agregar alumno</a>
    </div>
    @if (error()) {
      <p class="error" role="alert">{{ error() }}</p>
    }
    @if (alumnos().length > 0) {
      <div class="tarjeta tabla">
        <table>
          <thead>
            <tr>
              <th>Apellido y nombre</th>
              <th>Graduación</th>
              <th>Nacimiento</th>
              <th>Peso</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (a of alumnos(); track a.id) {
              <tr>
                <td>{{ a.apellido }}, {{ a.nombre }}</td>
                <td>{{ a.graduacion ?? '' }}</td>
                <td>{{ fecha(a.fechaNacimiento) }}</td>
                <td>{{ a.pesoKg != null ? a.pesoKg + ' kg' : '' }}</td>
                <td class="acciones-fila">
                  <a class="boton chico neutro" [routerLink]="['/alumnos', a.id]">Editar</a>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else if (!cargando()) {
      <p class="tarjeta">
        Todavía no cargaste alumnos. Cargalos una vez y después los inscribís en cualquier evento.
      </p>
    }
  `,
})
export class Alumnos {
  private readonly api = inject(ApiService);
  protected readonly alumnos = signal<Alumno[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly fecha = fecha;

  constructor() {
    this.api.alumnos().subscribe({
      next: (a) => {
        this.alumnos.set(a);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(leerError(e).mensaje);
        this.cargando.set(false);
      },
    });
  }
}
