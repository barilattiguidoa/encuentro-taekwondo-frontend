import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const RUTAS_DE_AUTH = [
  '/api/auth/login',
  '/api/auth/login/2fa',
  '/api/auth/verificar-mail',
  '/api/auth/olvide',
  '/api/auth/restablecer',
  '/api/auth/registro',
  '/api/auth/refresh',
  '/api/auth/logout',
];

/** Solo nuestra API recibe el token: nunca se manda a otros sitios. */
function esNuestraApi(req: HttpRequest<unknown>): boolean {
  return req.url.startsWith('/api/');
}

function conToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

/**
 * Agrega "Authorization: Bearer ..." a cada pedido a la API. Si la API responde 401
 * porque el token venció, pide uno nuevo una sola vez y reintenta el pedido.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!esNuestraApi(req) || RUTAS_DE_AUTH.includes(req.url)) {
    return next(req);
  }
  const auth = inject(AuthService);
  return next(conToken(req, auth.tokenDeAcceso())).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || !auth.tokenDeAcceso()) {
        return throwError(() => error);
      }
      return auth.refrescar().pipe(
        switchMap((nuevo) => {
          if (!nuevo) {
            auth.sesionVencida();
            return throwError(() => error);
          }
          return next(conToken(req, nuevo));
        }),
      );
    }),
  );
};
