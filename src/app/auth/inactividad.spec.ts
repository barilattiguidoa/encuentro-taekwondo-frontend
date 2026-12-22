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
    TestBed.inject(InactividadService);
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

  it('sin sesión no hace nada', () => {
    auth.logout();
    api.expectOne('/api/auth/logout').flush(null);
    TestBed.tick();
    vi.advanceTimersByTime(10 * MINUTO);
    api.expectNone('/api/auth/logout');
  });
});
