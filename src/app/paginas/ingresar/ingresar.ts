import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { leerError } from '../../auth/errores';
import { rutaInternaSegura } from '../../auth/guards';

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
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly aviso =
    this.ruta.snapshot.queryParamMap.get('motivo') === 'vencida'
      ? 'Tu sesión venció. Ingresá de nuevo.'
      : null;

  protected ingresar(): void {
    if (this.form.invalid || this.enviando()) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    const { usuario, password } = this.form.getRawValue();
    this.auth.login(usuario, password).subscribe({
      next: () => {
        const volver = rutaInternaSegura(this.ruta.snapshot.queryParamMap.get('volver'));
        this.router.navigateByUrl(volver);
      },
      error: (e) => {
        this.error.set(leerError(e).mensaje);
        this.form.controls.password.reset();
        this.enviando.set(false);
      },
    });
  }
}
