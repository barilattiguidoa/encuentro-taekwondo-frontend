export type TipoEvento = 'TORNEO' | 'ENCUENTRO' | 'SEMINARIO' | 'CURSO' | 'EXAMEN' | 'OTRO';
export type EstadoEvento = 'BORRADOR' | 'ABIERTO' | 'CERRADO' | 'FINALIZADO';
export type TipoCampo = 'TEXTO' | 'NUMERO' | 'FECHA' | 'LISTA' | 'SI_NO' | 'GRADUACION';
export type EstadoInscripcion = 'PENDIENTE' | 'CONFIRMADA' | 'CANCELADA';

export const TIPOS_EVENTO: Record<TipoEvento, string> = {
  TORNEO: 'Torneo',
  ENCUENTRO: 'Encuentro',
  SEMINARIO: 'Seminario',
  CURSO: 'Curso',
  EXAMEN: 'Examen',
  OTRO: 'Otro',
};

export const ESTADOS_EVENTO: Record<EstadoEvento, string> = {
  BORRADOR: 'Borrador',
  ABIERTO: 'Inscripción abierta',
  CERRADO: 'Inscripción cerrada',
  FINALIZADO: 'Finalizado',
};

export const TIPOS_CAMPO: Record<TipoCampo, string> = {
  TEXTO: 'Texto',
  NUMERO: 'Número',
  FECHA: 'Fecha',
  LISTA: 'Lista de opciones',
  SI_NO: 'Sí / No',
  GRADUACION: 'Graduación',
};

/** Datos de la ficha del alumno que un campo puede tomar solo, con el tipo que corresponde. */
export const CAMPOS_ALUMNO: { valor: string; etiqueta: string; tipo: TipoCampo }[] = [
  { valor: 'nombre', etiqueta: 'Nombre', tipo: 'TEXTO' },
  { valor: 'apellido', etiqueta: 'Apellido', tipo: 'TEXTO' },
  { valor: 'documento', etiqueta: 'Documento', tipo: 'TEXTO' },
  { valor: 'fecha_nacimiento', etiqueta: 'Fecha de nacimiento', tipo: 'FECHA' },
  { valor: 'sexo', etiqueta: 'Sexo', tipo: 'LISTA' },
  { valor: 'graduacion_id', etiqueta: 'Graduación', tipo: 'GRADUACION' },
  { valor: 'peso_kg', etiqueta: 'Peso (kg)', tipo: 'NUMERO' },
  { valor: 'altura_cm', etiqueta: 'Altura (cm)', tipo: 'NUMERO' },
];

export interface Graduacion {
  id: number;
  nombre: string;
  orden: number;
}

export interface Disciplina {
  id: number;
  codigo: string;
  nombre: string;
  graduaciones: Graduacion[];
}

export interface RangoNumero {
  min?: number;
  max?: number;
}

export interface Campo {
  id?: number | null;
  clave: string;
  etiqueta: string;
  tipo: TipoCampo;
  obligatorio: boolean;
  opciones: string[] | RangoNumero | null;
  campoAlumno: string | null;
  ayuda: string | null;
  orden?: number;
}

export interface EventoResumen {
  id: number;
  disciplinaId: number;
  disciplina: string;
  tipo: TipoEvento;
  nombre: string;
  lugar: string | null;
  fechaInicio: string | null;
  fechaFin: string | null;
  cierreInscripcion: string | null;
  estado: EstadoEvento;
  aceptaInscripciones: boolean;
  inscriptos: number;
}

export interface EventoDetalle extends EventoResumen {
  descripcion: string | null;
  campos: Campo[];
  /** Solo viene para el admin: es el código del link que se comparte con los instructores. */
  codigoAcceso?: string | null;
}

export interface EventoDatos {
  disciplinaId: number;
  tipo: TipoEvento;
  nombre: string;
  descripcion: string | null;
  lugar: string | null;
  fechaInicio: string | null;
  fechaFin: string | null;
  cierreInscripcion: string | null;
}

export interface Plantilla {
  id: number;
  nombre: string;
  disciplinaId: number | null;
  campos: Campo[];
}

export interface Alumno {
  id: number;
  nombre: string;
  apellido: string;
  documento: string | null;
  fechaNacimiento: string | null;
  sexo: 'F' | 'M' | 'X' | null;
  disciplinaId: number | null;
  disciplina: string | null;
  graduacionId: number | null;
  graduacion: string | null;
  pesoKg: number | null;
  alturaCm: number | null;
}

export type AlumnoDatos = Omit<Alumno, 'id' | 'disciplina' | 'graduacion'>;

export type DatosInscripcion = Record<string, string | number | boolean | null>;

export interface Inscripcion {
  id: number;
  eventoId: number;
  evento: string;
  alumnoId: number;
  alumno: string;
  estado: EstadoInscripcion;
  datos: DatosInscripcion;
  editable: boolean;
  creadoEn: string;
  actualizadoEn: string;
}

export interface Inscripto {
  id: number;
  alumnoId: number;
  alumno: string;
  instructorId: number;
  instructor: string;
  instructorEmail: string;
  estado: EstadoInscripcion;
  datos: DatosInscripcion;
  creadoEn: string;
  actualizadoEn: string;
}
