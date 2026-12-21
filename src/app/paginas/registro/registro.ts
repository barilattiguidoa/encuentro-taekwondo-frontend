import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { rutaInternaSegura } from '../../auth/guards';
import { AuthService } from '../../auth/auth.service';
import { leerError } from '../../auth/errores';

export const LARGO_MINIMO_PASSWORD = 10;

function passwordsIguales(grupo: AbstractControl): ValidationErrors | null {
  const password = grupo.get('password')?.value;
  const repetir = grupo.get('repetir')?.value;
  return password && repetir && password !== repetir ? { distintas: true } : null;
}

/**
 * Registro de instructores. Las validaciones de acá son para ayudar a completar el formulario;
 * las reglas de verdad (contraseñas comunes, duplicados, etc.) las aplica el back-end.
 */
@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './registro.html',
})
export class Registro {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

  protected readonly largoMinimo = LARGO_MINIMO_PASSWORD;
  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      nombre: ['', Validators.maxLength(100)],
      apellido: ['', Validators.maxLength(100)],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
      username: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9._-]{3,50}$/)]],
      password: [
        '',
        [
          Validators.required,
          Validators.minLength(LARGO_MINIMO_PASSWORD),
          Validators.maxLength(72),
        ],
      ],
      repetir: ['', Validators.required],
    },
    { validators: passwordsIguales },
  );
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly erroresServidor = signal<Record<string, string>>({});

  protected invalido(campo: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[campo];
    return control.touched && control.invalid;
  }

  protected registrar(): void {
    if (this.form.invalid || this.enviando()) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    this.erroresServidor.set({});
    const { repetir: _, ...datos } = this.form.getRawValue();
    this.auth.registrar(datos).subscribe({
      // Si llegó desde el link de un evento, vuelve ahí.
      next: () =>
        this.router.navigateByUrl(
          rutaInternaSegura(this.ruta.snapshot.queryParamMap.get('volver')),
        ),
      error: (e) => {
        const { mensaje, campos } = leerError(e);
        this.error.set(mensaje);
        this.erroresServidor.set(campos);
        this.enviando.set(false);
      },
    });
  }
}
