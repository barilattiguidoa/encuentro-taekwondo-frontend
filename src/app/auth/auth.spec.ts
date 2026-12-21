import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { rutaInternaSegura } from './guards';
import { AuthRespuesta } from './modelos';

function respuesta(token: string): AuthRespuesta {
  return {
    accessToken: token,
    tipo: 'Bearer',
    expiraEn: '2030-01-01T00:00:00Z',
    usuario: {
      id: 1,
      email: 'ana@mail.com',
      username: 'ana',
      nombre: 'Ana',
      apellido: null,
      rol: 'INSTRUCTOR',
      emailVerificado: true,
      dosPasosActivo: false,
      sesionCon2fa: false,
    },
  };
}

describe('Autenticación', () => {
  let http: HttpClient;
  let api: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([{ path: '**', children: [] }]),
      ],
    });
    http = TestBed.inject(HttpClient);
    api = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => api.verify());

  function loguear(token = 'token-1'): void {
    auth.login('ana', 'mi gato salta alto').subscribe();
    api.expectOne('/api/auth/login').flush(respuesta(token));
  }

  it('guarda el usuario después del login, sin usar localStorage', () => {
    loguear();
    expect(auth.logueado()).toBe(true);
    expect(auth.usuario()?.username).toBe('ana');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('manda el token solo a nuestra API', () => {
    loguear();
    http.get('/api/eventos').subscribe();
    expect(api.expectOne('/api/eventos').request.headers.get('Authorization')).toBe(
      'Bearer token-1',
    );

    http.get('https://otro-sitio.com/datos').subscribe();
    expect(api.expectOne('https://otro-sitio.com/datos').request.headers.has('Authorization')).toBe(
      false,
    );
  });

  it('si el token venció, lo renueva una vez y reintenta', () => {
    loguear();
    let resultado: unknown;
    http.get('/api/eventos').subscribe((r) => (resultado = r));
    api.expectOne('/api/eventos').flush(null, { status: 401, statusText: 'Unauthorized' });
    api.expectOne('/api/auth/refresh').flush(respuesta('token-2'));
    const reintento = api.expectOne('/api/eventos');
    expect(reintento.request.headers.get('Authorization')).toBe('Bearer token-2');
    reintento.flush([{ id: 1 }]);
    expect(resultado).toEqual([{ id: 1 }]);
  });

  it('dos pedidos con token vencido comparten una sola renovación', () => {
    loguear();
    http.get('/api/a').subscribe();
    http.get('/api/b').subscribe();
    api.expectOne('/api/a').flush(null, { status: 401, statusText: 'Unauthorized' });
    api.expectOne('/api/b').flush(null, { status: 401, statusText: 'Unauthorized' });
    api.expectOne('/api/auth/refresh').flush(respuesta('token-2'));
    api.expectOne('/api/a').flush({});
    api.expectOne('/api/b').flush({});
  });

  it('si no se puede renovar, cierra la sesión', () => {
    loguear();
    http.get('/api/eventos').subscribe({ error: () => {} });
    api.expectOne('/api/eventos').flush(null, { status: 401, statusText: 'Unauthorized' });
    api.expectOne('/api/auth/refresh').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.logueado()).toBe(false);
  });

  it('si la cuenta tiene 2FA, no abre la sesión hasta recibir el código', () => {
    let resultado: unknown;
    auth.login('jefe', 'una frase segura').subscribe((r) => (resultado = r));
    api.expectOne('/api/auth/login').flush({ requiere2fa: true, desafio: 'abc' });
    expect(resultado).toEqual({ tipo: '2fa', desafio: 'abc' });
    expect(auth.logueado()).toBe(false);

    auth.login2fa('abc', '123456').subscribe();
    const pedido = api.expectOne('/api/auth/login/2fa');
    expect(pedido.request.body).toEqual({ desafio: 'abc', codigo: '123456' });
    expect(pedido.request.headers.has('Authorization')).toBe(false);
    pedido.flush(respuesta('token-2fa'));
    expect(auth.tokenDeAcceso()).toBe('token-2fa');
  });

  it('no permite redirigir a otro sitio después del login', () => {
    expect(rutaInternaSegura('/eventos/3')).toBe('/eventos/3');
    expect(rutaInternaSegura('https://malo.com')).toBe('/');
    expect(rutaInternaSegura('//malo.com')).toBe('/');
    expect(rutaInternaSegura('/\\malo.com')).toBe('/');
    expect(rutaInternaSegura(null)).toBe('/');
  });
});
