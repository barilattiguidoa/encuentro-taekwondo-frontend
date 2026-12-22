import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withInterceptors, withXsrfConfiguration } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './auth/auth.interceptor';
import { InactividadService } from './auth/inactividad.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Los parámetros de la ruta (ej. :id) llegan como inputs de los componentes.
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(
      withInterceptors([authInterceptor]),
      // Protección CSRF: Angular copia la cookie XSRF-TOKEN del back-end al header X-XSRF-TOKEN.
      withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' }),
    ),
    // Antes de mostrar la página, recupera la sesión si el navegador tiene la cookie y no
    // pasaron 3 minutos desde la última actividad.
    provideAppInitializer(() => inject(InactividadService).restaurarSesion()),
  ],
};
