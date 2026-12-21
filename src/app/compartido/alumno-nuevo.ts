import { AlumnoDatos, Campo, DatosInscripcion, TipoCampo } from '../api/modelos';

/**
 * Inscribir un alumno que no estaba cargado: el formulario muestra la ficha completa del alumno
 * (solo nombre, apellido y documento son obligatorios) y después los datos propios del evento.
 * Los campos de la ficha usan la clave "ficha_<columna>" para no mezclarse con los del evento.
 */

const PREFIJO = 'ficha_';

const FICHA: { columna: string; etiqueta: string; tipo: TipoCampo; siempre?: boolean }[] = [
  { columna: 'nombre', etiqueta: 'Nombre', tipo: 'TEXTO', siempre: true },
  { columna: 'apellido', etiqueta: 'Apellido', tipo: 'TEXTO', siempre: true },
  { columna: 'documento', etiqueta: 'Documento', tipo: 'TEXTO', siempre: true },
  { columna: 'fecha_nacimiento', etiqueta: 'Fecha de nacimiento', tipo: 'FECHA' },
  { columna: 'sexo', etiqueta: 'Sexo (F, M o X)', tipo: 'LISTA' },
  { columna: 'graduacion_id', etiqueta: 'Graduación', tipo: 'GRADUACION' },
  { columna: 'peso_kg', etiqueta: 'Peso (kg)', tipo: 'NUMERO' },
  { columna: 'altura_cm', etiqueta: 'Altura (cm)', tipo: 'NUMERO' },
];

/** Nombre de la propiedad de la ficha (API de alumnos) para cada columna. */
const PROPIEDAD: Record<string, keyof AlumnoDatos> = {
  nombre: 'nombre',
  apellido: 'apellido',
  documento: 'documento',
  fecha_nacimiento: 'fechaNacimiento',
  sexo: 'sexo',
  graduacion_id: 'graduacionId',
  peso_kg: 'pesoKg',
  altura_cm: 'alturaCm',
};

/**
 * Campos del formulario para un alumno nuevo: la ficha y después los campos del evento que no
 * salen de la ficha. Un dato de la ficha es obligatorio si es nombre, apellido o documento, o si
 * el evento lo pide como obligatorio (y toma sus límites, por ejemplo el peso mínimo y máximo).
 */
export function camposAlumnoNuevo(camposEvento: Campo[]): Campo[] {
  const ficha: Campo[] = FICHA.map((f) => {
    const delEvento = camposEvento.find((c) => c.campoAlumno === f.columna);
    return {
      clave: PREFIJO + f.columna,
      etiqueta: f.etiqueta,
      tipo: f.tipo,
      obligatorio: !!f.siempre || !!delEvento?.obligatorio,
      opciones: f.columna === 'sexo' ? ['F', 'M', 'X'] : (delEvento?.opciones ?? null),
      campoAlumno: null,
      ayuda: null,
    };
  });
  return [...ficha, ...camposEvento.filter((c) => !c.campoAlumno)];
}

/** Separa lo cargado en la ficha del alumno nuevo y los datos propios del evento. */
export function separarAlumnoNuevo(
  valores: DatosInscripcion,
  disciplinaId: number,
): { alumno: AlumnoDatos; datos: DatosInscripcion } {
  const alumno: Record<string, unknown> = { disciplinaId };
  const datos: DatosInscripcion = {};
  for (const [clave, valor] of Object.entries(valores)) {
    if (clave.startsWith(PREFIJO)) {
      alumno[PROPIEDAD[clave.slice(PREFIJO.length)]] = valor;
    } else {
      datos[clave] = valor;
    }
  }
  return { alumno: alumno as unknown as AlumnoDatos, datos };
}

/**
 * Para inscribir a un alumno que ya estaba cargado usando lo que se escribió a mano (sin tocar
 * su ficha): los datos de la ficha pasan a los campos del evento que salen de la ficha.
 */
export function datosEscritosAMano(
  valores: DatosInscripcion,
  camposEvento: Campo[],
): DatosInscripcion {
  const datos: DatosInscripcion = {};
  for (const c of camposEvento) {
    const valor = c.campoAlumno ? valores[PREFIJO + c.campoAlumno] : valores[c.clave];
    if (valor !== undefined && valor !== null && valor !== '') datos[c.clave] = valor;
  }
  return datos;
}

/**
 * Pasa los errores del servidor a las claves del formulario: los de la ficha ("alumnoNuevo.peso")
 * y los de campos del evento que salen de la ficha ("peso" → "ficha_peso_kg").
 */
export function erroresAlumnoNuevo(
  errores: Record<string, string>,
  camposEvento: Campo[],
): Record<string, string> {
  const columnaDe = Object.fromEntries(Object.entries(PROPIEDAD).map(([col, prop]) => [prop, col]));
  const resultado: Record<string, string> = {};
  for (const [clave, msj] of Object.entries(errores)) {
    if (clave.startsWith('alumnoNuevo.')) {
      const col = columnaDe[clave.slice('alumnoNuevo.'.length)];
      resultado[col ? PREFIJO + col : clave] = msj;
      continue;
    }
    const campo = camposEvento.find((c) => c.clave === clave);
    resultado[campo?.campoAlumno ? PREFIJO + campo.campoAlumno : clave] = msj;
  }
  return resultado;
}
