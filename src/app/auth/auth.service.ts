import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { finalize, firstValueFrom, Observable, of, shareReplay, tap, catchError, map } from 'rxjs';
import {
  AuthRespuesta,
  Configuracion2fa,
  DesafioRespuesta,
  RegistroDatos,
  ResultadoLogin,
  Rol,
  Usuario,
} from './modelos';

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

  /**
   * Primer paso del login. Si la cuenta tiene verificación en dos pasos, no abre la sesión:
   * devuelve el desafío para completar con {@link login2fa}.
   */
  login(usuario: string, password: string): Observable<ResultadoLogin> {
    return this.http
      .post<AuthRespuesta | DesafioRespuesta>('/api/auth/login', { usuario, password })
      .pipe(
        map((r): ResultadoLogin =>
          'requiere2fa' in r && r.requiere2fa
            ? { tipo: '2fa', desafio: r.desafio }
            : { tipo: 'sesion', usuario: this.guardarSesion(r as AuthRespuesta) },
        ),
      );
  }

  login2fa(desafio: string, codigo: string): Observable<Usuario> {
    return this.http
      .post<AuthRespuesta>('/api/auth/login/2fa', { desafio, codigo })
      .pipe(map((r) => this.guardarSesion(r)));
  }

  // ===== Mail y contraseña =====

  verificarMail(token: string): Observable<void> {
    return this.http.post<void>('/api/auth/verificar-mail', { token }).pipe(
      tap(() => {
        const u = this._usuario();
        if (u) this._usuario.set({ ...u, emailVerificado: true });
      }),
    );
  }

  reenviarVerificacion(): Observable<void> {
    return this.http.post<void>('/api/auth/reenviar-verificacion', null);
  }

  olvide(email: string): Observable<void> {
    return this.http.post<void>('/api/auth/olvide', { email });
  }

  restablecer(token: string, password: string): Observable<void> {
    return this.http
      .post<void>('/api/auth/restablecer', { token, password })
      .pipe(tap(() => this.limpiar()));
  }

  // ===== Verificación en dos pasos =====

  iniciar2fa(): Observable<Configuracion2fa> {
    return this.http.post<Configuracion2fa>('/api/auth/2fa/iniciar', null);
  }

  confirmar2fa(codigo: string): Observable<Usuario> {
    return this.http
      .post<AuthRespuesta>('/api/auth/2fa/confirmar', { codigo })
      .pipe(map((r) => this.guardarSesion(r)));
  }

  desactivar2fa(password: string, codigo: string): Observable<Usuario> {
    return this.http
      .post<AuthRespuesta>('/api/auth/2fa/desactivar', { password, codigo })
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
    await this.asegurarCsrf();
    await firstValueFrom(this.refrescar());
  }

  /** Al abrir la página después de mucha inactividad: anula la sesión de la cookie, si la hay. */
  async descartarSesion(): Promise<void> {
    await this.asegurarCsrf();
    await firstValueFrom(this.http.post('/api/auth/logout', null).pipe(catchError(() => of(null))));
  }

  private async asegurarCsrf(): Promise<void> {
    // El back-end exige el token anti-CSRF para usar la cookie; si todavía no lo tenemos, lo pedimos.
    if (!document.cookie.includes('XSRF-TOKEN=')) {
      await firstValueFrom(this.http.get('/api/estado').pipe(catchError(() => of(null))));
    }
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

  /**
   * Cierra la sesión porque nadie usó la página. Primero la borra de la memoria, para que deje
   * de verse aunque el back-end no responda, y después la revoca en el back-end.
   */
  cerrarPorInactividad(): void {
    this.limpiar();
    this.router.navigate(['/ingresar'], { queryParams: { motivo: 'inactividad' } });
    this.http
      .post('/api/auth/logout', null)
      .pipe(catchError(() => of(null)))
      .subscribe();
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
