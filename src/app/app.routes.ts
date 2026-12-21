import { Routes } from '@angular/router';
import { autenticadoGuard, invitadoGuard } from './auth/guards';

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
  { path: '**', redirectTo: '' },
];
