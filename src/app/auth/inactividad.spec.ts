import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from './auth.service';
import { InactividadService } from './inactividad.service';

const MINUTO = 60_000;

describe('Cierre de sesión por inactividad', () => {
  let api: HttpTestingController;
  let auth: AuthService;
  let inactividad: InactividadService;

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: '**', children: [] }]),
      ],
    });
    api = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    inactividad = TestBed.inject(InactividadService);
    auth.login('ana', 'mi gato salta alto').subscribe();
    api
      .expectOne('/api/auth/login')
      .flush({ accessToken: 't', usuario: { username: 'ana', rol: 'INSTRUCTOR' } });
    TestBed.tick();
  });

  afterEach(() => {
    api.verify();
    TestBed.resetTestingModule();
    localStorage.clear();
    vi.useRealTimers();
  });

  it('a los 3 minutos sin actividad cierra la sesión también en el back-end', () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate');
    vi.advanceTimersByTime(3 * MINUTO - 1);
    expect(auth.logueado()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(auth.logueado()).toBe(false);
    expect(auth.tokenDeAcceso()).toBeNull();
    api.expectOne('/api/auth/logout').flush(null);
    expect(navegar).toHaveBeenCalledWith(['/ingresar'], {
      queryParams: { motivo: 'inactividad' },
    });
  });

  it('usar la página vuelve a empezar la cuenta', () => {
    vi.advanceTimersByTime(2 * MINUTO);
    document.dispatchEvent(new Event('keydown'));
    vi.advanceTimersByTime(2 * MINUTO);
    expect(auth.logueado()).toBe(true);
    vi.advanceTimersByTime(MINUTO);
    expect(auth.logueado()).toBe(false);
    api.expectOne('/api/auth/logout').flush(null);
  });

  it('avisa 30 segundos antes y el botón mantiene la sesión', () => {
    vi.advanceTimersByTime(2.5 * MINUTO - 1);
    expect(inactividad.segundosParaCierre()).toBeNull();
    vi.advanceTimersByTime(1);
    expect(inactividad.segundosParaCierre()).toBe(30);
    vi.advanceTimersByTime(10_000);
    expect(inactividad.segundosParaCierre()).toBe(20);
    document.dispatchEvent(new Event('pointermove'));
    expect(inactividad.segundosParaCierre()).toBe(20);
    inactividad.seguirConectado();
    expect(inactividad.segundosParaCierre()).toBeNull();
    vi.advanceTimersByTime(2 * MINUTO);
    expect(auth.logueado()).toBe(true);
  });

  it('con el aviso a la vista, escribir también mantiene la sesión', () => {
    vi.advanceTimersByTime(2.6 * MINUTO);
    document.dispatchEvent(new Event('keydown'));
    expect(inactividad.segundosParaCierre()).toBeNull();
    vi.advanceTimersByTime(MINUTO);
    expect(auth.logueado()).toBe(true);
  });

  it('la actividad en otra pestaña mantiene la sesión', () => {
    vi.advanceTimersByTime(2 * MINUTO);
    localStorage.setItem('ultima-actividad', String(Date.now()));
    vi.advanceTimersByTime(2 * MINUTO);
    expect(auth.logueado()).toBe(true);
  });

  it('al volver de una suspensión, mover el mouse no revive la sesión', () => {
    // El reloj avanza pero los temporizadores no corrieron.
    vi.setSystemTime(Date.now() + 10 * MINUTO);
    document.dispatchEvent(new Event('pointermove'));
    expect(auth.logueado()).toBe(false);
    api.expectOne('/api/auth/logout').flush(null);
  });

  describe('al volver a abrir la página', () => {
    beforeEach(() => {
      document.cookie = 'XSRF-TOKEN=x';
    });

    it('antes de los 3 minutos recupera la sesión', async () => {
      vi.setSystemTime(Date.now() + 2 * MINUTO);
      const listo = inactividad.restaurarSesion();
      await Promise.resolve();
      api
        .expectOne('/api/auth/refresh')
        .flush({ accessToken: 't2', usuario: { username: 'ana', rol: 'INSTRUCTOR' } });
      await listo;
      expect(auth.tokenDeAcceso()).toBe('t2');
    });

    it('después de los 3 minutos anula la sesión en vez de recuperarla', async () => {
      vi.setSystemTime(Date.now() + 3 * MINUTO);
      const listo = inactividad.restaurarSesion();
      await Promise.resolve();
      api.expectNone('/api/auth/refresh');
      api.expectOne('/api/auth/logout').flush(null);
      await listo;
    });
  });

  it('al terminar la sesión borra el registro de actividad', () => {
    expect(localStorage.getItem('ultima-actividad')).not.toBeNull();
    auth.logout();
    api.expectOne('/api/auth/logout').flush(null);
    TestBed.tick();
    expect(localStorage.getItem('ultima-actividad')).toBeNull();
  });

  it('sin sesión no hace nada', () => {
    auth.logout();
    api.expectOne('/api/auth/logout').flush(null);
    TestBed.tick();
    vi.advanceTimersByTime(10 * MINUTO);
    api.expectNone('/api/auth/logout');
  });
});
