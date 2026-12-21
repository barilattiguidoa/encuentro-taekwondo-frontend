import { Routes } from '@angular/router';
import { adminGuard, autenticadoGuard, invitadoGuard } from './auth/guards';

export const routes: Routes = [
  {
    path: '',
    canActivate: [autenticadoGuard],
    loadComponent: () => import('./paginas/inicio/inicio').then((m) => m.Inicio),
  },
  {
    path: 'ingresar',
    canActivate: [invitadoGuard],
    title: 'Ingresar',
    loadComponent: () => import('./paginas/ingresar/ingresar').then((m) => m.Ingresar),
  },
  {
    path: 'registro',
    canActivate: [invitadoGuard],
    title: 'Crear cuenta',
    loadComponent: () => import('./paginas/registro/registro').then((m) => m.Registro),
  },
  {
    path: 'olvide',
    canActivate: [invitadoGuard],
    title: 'Recuperar contraseña',
    loadComponent: () => import('./paginas/cuenta/olvide').then((m) => m.Olvide),
  },
  {
    // Abierta con o sin sesión: se llega desde el link del mail.
    path: 'restablecer',
    title: 'Nueva contraseña',
    loadComponent: () => import('./paginas/cuenta/restablecer').then((m) => m.Restablecer),
  },
  {
    path: 'verificar-mail',
    title: 'Confirmar mail',
    loadComponent: () => import('./paginas/cuenta/verificar-mail').then((m) => m.VerificarMail),
  },
  {
    path: 'seguridad',
    canActivate: [autenticadoGuard],
    title: 'Seguridad de la cuenta',
    loadComponent: () => import('./paginas/cuenta/seguridad').then((m) => m.Seguridad),
  },
  {
    // Link que comparte el admin para que los instructores entren al evento.
    path: 'e/:codigo',
    canActivate: [autenticadoGuard],
    title: 'Evento',
    loadComponent: () => import('./paginas/eventos/evento-detalle').then((m) => m.EventoDetalle),
  },
  {
    path: 'eventos',
    canActivate: [autenticadoGuard],
    children: [
      {
        path: '',
        title: 'Eventos disponibles',
        loadComponent: () => import('./paginas/eventos/eventos').then((m) => m.Eventos),
      },
      {
        path: ':id',
        title: 'Evento',
        loadComponent: () =>
          import('./paginas/eventos/evento-detalle').then((m) => m.EventoDetalle),
      },
    ],
  },
  {
    path: 'alumnos',
    canActivate: [autenticadoGuard],
    children: [
      {
        path: '',
        title: 'Mis alumnos',
        loadComponent: () => import('./paginas/alumnos/alumnos').then((m) => m.Alumnos),
      },
      {
        path: 'nuevo',
        title: 'Nuevo alumno',
        loadComponent: () => import('./paginas/alumnos/alumno-form').then((m) => m.AlumnoForm),
      },
      {
        path: ':id',
        title: 'Editar alumno',
        loadComponent: () => import('./paginas/alumnos/alumno-form').then((m) => m.AlumnoForm),
      },
    ],
  },
  {
    path: 'admin',
    canActivate: [autenticadoGuard, adminGuard],
    children: [
      {
        path: 'eventos',
        title: 'Administrar eventos',
        loadComponent: () => import('./paginas/admin/eventos-admin').then((m) => m.EventosAdmin),
      },
      {
        path: 'eventos/nuevo',
        title: 'Crear evento',
        loadComponent: () => import('./paginas/admin/evento-editor').then((m) => m.EventoEditor),
      },
      {
        path: 'eventos/:id',
        title: 'Editar evento',
        loadComponent: () => import('./paginas/admin/evento-editor').then((m) => m.EventoEditor),
      },
      {
        path: 'eventos/:id/inscriptos',
        title: 'Inscriptos',
        loadComponent: () => import('./paginas/admin/inscriptos').then((m) => m.Inscriptos),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
