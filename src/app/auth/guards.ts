import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Rol } from './modelos';
import { AuthService } from './auth.service';

/** Solo deja pasar a usuarios logueados; si no, manda a la pantalla de ingreso. */
export const autenticadoGuard: CanActivateFn = (_ruta, estado) => {
  const auth = inject(AuthService);
  return auth.logueado()
    ? true
    : inject(Router).createUrlTree(['/ingresar'], { queryParams: { volver: estado.url } });
};

/** Pantallas de ingreso y registro: si ya está logueado, va al inicio. */
export const invitadoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.logueado() ? inject(Router).createUrlTree(['/']) : true;
};

/**
 * Exige un rol. Es solo para la experiencia de uso: quien decide de verdad los permisos
 * es el back-end, que valida el rol en cada pedido.
 */
export function rolGuard(rol: Rol): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    return auth.tieneRol(rol) ? true : inject(Router).createUrlTree(['/']);
  };
}

/**
 * Pantallas de administración: además del rol, la sesión tiene que haber pasado por la
 * verificación en dos pasos. Si no, manda a configurarla.
 */
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const u = auth.usuario();
  if (u?.rol !== 'ADMIN') return router.createUrlTree(['/']);
  return u.sesionCon2fa
    ? true
    : router.createUrlTree(['/seguridad'], { queryParams: { motivo: 'admin' } });
};

/** Evita redirecciones a otros sitios después del login (open redirect). */
export function rutaInternaSegura(url: string | null | undefined): string {
  return url && url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/\\') ? url : '/';
}
