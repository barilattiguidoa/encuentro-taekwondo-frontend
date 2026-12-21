import { HttpErrorResponse } from '@angular/common/http';
import { ErrorApi } from './modelos';

/** Convierte un error HTTP en un mensaje para mostrar y, si hay, errores por campo. */
export function leerError(error: unknown): { mensaje: string; campos: Record<string, string> } {
  if (error instanceof HttpErrorResponse) {
    const cuerpo = (error.error ?? {}) as ErrorApi;
    if (error.status === 0) {
      return { mensaje: 'No hay conexión con el servidor. Probá de nuevo en un rato.', campos: {} };
    }
    return {
      mensaje: cuerpo.detail ?? 'Ocurrió un error. Probá de nuevo.',
      campos: cuerpo.campos ?? {},
    };
  }
  return { mensaje: 'Ocurrió un error. Probá de nuevo.', campos: {} };
}
