import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { finalize, firstValueFrom, Observable, of, shareReplay, tap, catchError, map } from 'rxjs';
import { AuthRespuesta, RegistroDatos, Rol, Usuario } from './modelos';

/**
 * Maneja la sesión.
 *
 * - El token de acceso (JWT, dura 15 minutos) se guarda SOLO en memoria. No va a
 *   localStorage: si un script malicioso llegara a correr en la página, no lo puede leer de ahí.
 * - El refresh token lo maneja el navegador en una cookie HttpOnly que JavaScript no ve.
 *   Al recargar la página se pide un token nuevo con esa cookie.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly token = signal<string | null>(null);
  private readonly _usuario = signal<Usuario | null>(null);
  private refrescoEnCurso: Observable<string | null> | null = null;

  readonly usuario = this._usuario.asReadonly();
  readonly logueado = computed(() => this._usuario() !== null);

  tokenDeAcceso(): string | null {
    return this.token();
  }

  tieneRol(rol: Rol): boolean {
    return this._usuario()?.rol === rol;
  }

  login(usuario: string, password: string): Observable<Usuario> {
    return this.http
      .post<AuthRespuesta>('/api/auth/login', { usuario, password })
      .pipe(map((r) => this.guardarSesion(r)));
  }

  registrar(datos: RegistroDatos): Observable<Usuario> {
    return this.http
      .post<AuthRespuesta>('/api/auth/registro', datos)
      .pipe(map((r) => this.guardarSesion(r)));
  }

  /**
   * Pide un token nuevo usando la cookie. Si varios pedidos lo necesitan a la vez,
   * comparten la misma llamada (el back-end rota el refresh token y no acepta reusarlo).
   */
  refrescar(): Observable<string | null> {
    if (!this.refrescoEnCurso) {
      this.refrescoEnCurso = this.http.post<AuthRespuesta>('/api/auth/refresh', null).pipe(
        map((r) => {
          this.guardarSesion(r);
          return r.accessToken;
        }),
        catchError(() => {
          this.limpiar();
          return of(null);
        }),
        finalize(() => (this.refrescoEnCurso = null)),
        shareReplay(1),
      );
    }
    return this.refrescoEnCurso;
  }

  /** Al abrir la página, intenta recuperar la sesión con la cookie. */
  async restaurarSesion(): Promise<void> {
    // El back-end exige el token anti-CSRF para usar la cookie; si todavía no lo tenemos, lo pedimos.
    if (!document.cookie.includes('XSRF-TOKEN=')) {
      await firstValueFrom(this.http.get('/api/estado').pipe(catchError(() => of(null))));
    }
    await firstValueFrom(this.refrescar());
  }

  logout(): void {
    this.http
      .post('/api/auth/logout', null)
      .pipe(catchError(() => of(null)))
      .subscribe(() => {
        this.limpiar();
        this.router.navigateByUrl('/ingresar');
      });
  }

  /** La sesión venció y no se pudo renovar. */
  sesionVencida(): void {
    this.limpiar();
    this.router.navigate(['/ingresar'], { queryParams: { motivo: 'vencida' } });
  }

  private guardarSesion(r: AuthRespuesta): Usuario {
    this.token.set(r.accessToken);
    this._usuario.set(r.usuario);
    return r.usuario;
  }

  private limpiar(): void {
    this.token.set(null);
    this._usuario.set(null);
  }
}
