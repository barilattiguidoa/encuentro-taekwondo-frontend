export type Rol = 'ADMIN' | 'INSTRUCTOR';

export interface Usuario {
  id: number;
  email: string;
  username: string;
  nombre: string | null;
  apellido: string | null;
  rol: Rol;
  /** Confirmó el mail (hace falta para inscribir). */
  emailVerificado: boolean;
  /** Tiene configurada la verificación en dos pasos. */
  dosPasosActivo: boolean;
  /** La sesión actual se abrió pasando por el segundo paso. */
  sesionCon2fa: boolean;
}

export interface AuthRespuesta {
  accessToken: string;
  tipo: 'Bearer';
  expiraEn: string;
  usuario: Usuario;
}

/** El login respondió que falta el código de la app. */
export interface DesafioRespuesta {
  requiere2fa: true;
  desafio: string;
}

export type ResultadoLogin =
  { tipo: 'sesion'; usuario: Usuario } | { tipo: '2fa'; desafio: string };

export interface Configuracion2fa {
  secreto: string;
  uri: string;
}

export interface RegistroDatos {
  email: string;
  username: string;
  password: string;
  nombre?: string;
  apellido?: string;
}

/** Error que devuelve la API (formato RFC 9457). */
export interface ErrorApi {
  status?: number;
  detail?: string;
  campos?: Record<string, string>;
}
