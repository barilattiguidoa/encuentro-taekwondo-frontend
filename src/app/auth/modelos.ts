export type Rol = 'ADMIN' | 'INSTRUCTOR';

export interface Usuario {
  id: number;
  email: string;
  username: string;
  nombre: string | null;
  apellido: string | null;
  rol: Rol;
}

export interface AuthRespuesta {
  accessToken: string;
  tipo: 'Bearer';
  expiraEn: string;
  usuario: Usuario;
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
