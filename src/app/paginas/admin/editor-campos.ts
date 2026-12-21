import { Campo, CAMPOS_ALUMNO, RangoNumero, TipoCampo } from '../../api/modelos';

/** Fila editable de un campo: las opciones de una lista se escriben separadas por coma. */
export interface CampoEditable {
  clave: string;
  etiqueta: string;
  tipo: TipoCampo;
  obligatorio: boolean;
  campoAlumno: string | null;
  ayuda: string;
  opcionesTexto: string;
  min: number | null;
  max: number | null;
}

export function aEditable(c: Campo): CampoEditable {
  const lista = Array.isArray(c.opciones) ? c.opciones : [];
  const rango: RangoNumero = c.opciones && !Array.isArray(c.opciones) ? c.opciones : {};
  return {
    clave: c.clave,
    etiqueta: c.etiqueta,
    tipo: c.tipo,
    obligatorio: c.obligatorio,
    campoAlumno: c.campoAlumno,
    ayuda: c.ayuda ?? '',
    opcionesTexto: c.campoAlumno === 'sexo' ? '' : lista.join(', '),
    min: rango.min ?? null,
    max: rango.max ?? null,
  };
}

export function aCampo(c: CampoEditable): Campo {
  let opciones: Campo['opciones'] = null;
  if (c.tipo === 'LISTA') {
    opciones = c.opcionesTexto
      .split(',')
      .map((o) => o.trim())
      .filter((o) => o.length > 0);
  } else if (c.tipo === 'NUMERO' && (c.min != null || c.max != null)) {
    opciones = {
      ...(c.min != null ? { min: c.min } : {}),
      ...(c.max != null ? { max: c.max } : {}),
    };
  }
  return {
    clave: c.clave,
    etiqueta: c.etiqueta.trim(),
    tipo: c.tipo,
    obligatorio: c.obligatorio,
    campoAlumno: c.campoAlumno || null,
    ayuda: c.ayuda.trim() || null,
    opciones,
  };
}

/** "Talle de remera" → "talle_de_remera" (sin acentos ni símbolos). */
export function claveDesdeEtiqueta(etiqueta: string, usadas: Set<string>): string {
  let base =
    etiqueta
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || 'campo';
  if (!/^[a-z]/.test(base)) base = 'c_' + base;
  let clave = base;
  for (let i = 2; usadas.has(clave); i++) clave = `${base}_${i}`;
  return clave;
}

export function campoDeFicha(valor: string, usadas: Set<string>): CampoEditable {
  const def = CAMPOS_ALUMNO.find((c) => c.valor === valor)!;
  return {
    clave: claveDesdeEtiqueta(def.etiqueta, usadas),
    etiqueta: def.etiqueta,
    tipo: def.tipo,
    obligatorio: true,
    campoAlumno: def.valor,
    ayuda: '',
    opcionesTexto: '',
    min: null,
    max: null,
  };
}
