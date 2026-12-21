import { DatosInscripcion } from '../api/modelos';

/** "2027-03-10" → "10/03/2027" sin problemas de zona horaria. */
export function fecha(iso: string | null | undefined): string {
  if (!iso) return '';
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

/** Fecha y hora local de un instante ISO. */
export function fechaHora(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' });
}

export function valorLegible(valor: DatosInscripcion[string] | undefined): string {
  if (valor === true) return 'Sí';
  if (valor === false) return 'No';
  if (valor === null || valor === undefined) return '';
  return String(valor);
}

/** Valor de un campo para mostrar en una tabla (las fechas en formato dd/mm/aaaa). */
export function valorDeCampo(tipo: string, valor: DatosInscripcion[string] | undefined): string {
  if (tipo === 'FECHA' && typeof valor === 'string') return fecha(valor);
  return valorLegible(valor);
}
