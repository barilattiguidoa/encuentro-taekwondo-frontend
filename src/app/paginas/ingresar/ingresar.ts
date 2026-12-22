import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { leerError } from '../../auth/errores';
import { rutaInternaSegura } from '../../auth/guards';
import { Usuario } from '../../auth/modelos';

/** Por qué se llegó al login, según el parámetro "motivo". */
const AVISOS: Record<string, string | undefined> = {
  vencida: 'Tu sesión venció. Ingresá de nuevo.',
  inactividad: 'Cerramos tu sesión porque pasaron 3 minutos sin actividad. Ingresá de nuevo.',
};

@Component({
  selector: 'app-ingresar',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './ingresar.html',
})
export class Ingresar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

  protected readonly form = inject(NonNullableFormBuilder).group({
    usuario: ['', [Validators.required, Validators.maxLength(255)]],
    password: ['', [Validators.required, Validators.maxLength(200)]],
  });
  protected readonly formCodigo = inject(NonNullableFormBuilder).group({
    codigo: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });
  protected readonly codigo = this.formCodigo.controls.codigo;
  /** Si la cuenta tiene 2FA, después de la contraseña se pide el código de la app. */
  protected readonly desafio = signal<string | null>(null);
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly aviso = AVISOS[this.ruta.snapshot.queryParamMap.get('motivo') ?? ''] ?? null;

  protected ingresar(): void {
    if (this.form.invalid || this.enviando()) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    const { usuario, password } = this.form.getRawValue();
    this.auth.login(usuario, password).subscribe({
      next: (r) => {
        if (r.tipo === '2fa') {
          this.desafio.set(r.desafio);
          this.form.controls.password.reset();
          this.enviando.set(false);
          return;
        }
        this.entrar(r.usuario);
      },
      error: (e) => {
        this.error.set(leerError(e).mensaje);
        this.form.controls.password.reset();
        this.enviando.set(false);
      },
    });
  }

  protected ingresarCodigo(): void {
    const desafio = this.desafio();
    if (!desafio || this.codigo.invalid || this.enviando()) {
      this.codigo.markAsTouched();
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    this.auth.login2fa(desafio, this.codigo.value).subscribe({
      next: (u) => this.entrar(u),
      error: (e) => {
        const { mensaje } = leerError(e);
        this.error.set(mensaje);
        this.codigo.reset();
        this.enviando.set(false);
        // Si se agotaron los intentos o venció, hay que volver a poner la contraseña.
        if (mensaje.includes('Ingresá de nuevo')) this.desafio.set(null);
      },
    });
  }

  protected volverAEmpezar(): void {
    this.desafio.set(null);
    this.codigo.reset();
    this.error.set(null);
  }

  private entrar(u: Usuario): void {
    if (u.rol === 'ADMIN' && !u.sesionCon2fa) {
      // Un admin sin verificación en dos pasos primero tiene que configurarla.
      this.router.navigate(['/seguridad'], { queryParams: { motivo: 'admin' } });
      return;
    }
    this.router.navigateByUrl(rutaInternaSegura(this.ruta.snapshot.queryParamMap.get('volver')));
  }
}
