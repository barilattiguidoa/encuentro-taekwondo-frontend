import { Campo } from '../api/modelos';
import { aCampo, aEditable, claveDesdeEtiqueta } from '../paginas/admin/editor-campos';
import { crearFormularioCampos, valoresDelFormulario } from './campos-dinamicos';
import { valorDeCampo } from './formato';

const graduaciones = [
  { id: 5, nombre: '6° Gup - Verde', orden: 5 },
  { id: 6, nombre: '5° Gup - Verde punta azul', orden: 6 },
];

const campos: Campo[] = [
  {
    clave: 'nombre',
    etiqueta: 'Nombre',
    tipo: 'TEXTO',
    obligatorio: true,
    opciones: null,
    campoAlumno: 'nombre',
    ayuda: null,
  },
  {
    clave: 'graduacion',
    etiqueta: 'Graduación',
    tipo: 'GRADUACION',
    obligatorio: true,
    opciones: null,
    campoAlumno: 'graduacion_id',
    ayuda: null,
  },
  {
    clave: 'peso',
    etiqueta: 'Peso',
    tipo: 'NUMERO',
    obligatorio: false,
    opciones: { min: 20, max: 150 },
    campoAlumno: 'peso_kg',
    ayuda: null,
  },
  {
    clave: 'talle',
    etiqueta: 'Talle',
    tipo: 'LISTA',
    obligatorio: true,
    opciones: ['S', 'M'],
    campoAlumno: null,
    ayuda: null,
  },
];

describe('Campos de inscripción', () => {
  it('arma el formulario y convierte la graduación guardada (nombre) en id', () => {
    const f = crearFormularioCampos(
      campos,
      { nombre: 'Ana', graduacion: '6° Gup - Verde' },
      graduaciones,
    );
    expect(f.get('graduacion')!.value).toBe(5);
    expect(f.get('talle')!.invalid).toBe(true);
    f.get('talle')!.setValue('M');
    f.get('peso')!.setValue(500);
    expect(f.get('peso')!.invalid).toBe(true);
    f.get('peso')!.setValue(null);
    expect(f.valid).toBe(true);
    expect(valoresDelFormulario(f)).toEqual({ nombre: 'Ana', graduacion: 5, talle: 'M' });
  });

  it('genera claves válidas a partir del nombre del campo', () => {
    expect(claveDesdeEtiqueta('Talle de remera', new Set())).toBe('talle_de_remera');
    expect(claveDesdeEtiqueta('¿Almuerza?', new Set())).toBe('almuerza');
    expect(claveDesdeEtiqueta('Peso', new Set(['peso']))).toBe('peso_2');
    expect(claveDesdeEtiqueta('1° día', new Set())).toBe('c_1_dia');
  });

  it('convierte las opciones escritas a mano', () => {
    const editable = { ...aEditable(campos[3]), opcionesTexto: ' S, M ,, L ' };
    expect(aCampo(editable).opciones).toEqual(['S', 'M', 'L']);
    const numero = { ...aEditable(campos[2]), min: null, max: 90 };
    expect(aCampo(numero).opciones).toEqual({ max: 90 });
  });

  it('muestra fechas y sí/no legibles', () => {
    expect(valorDeCampo('FECHA', '2012-05-04')).toBe('04/05/2012');
    expect(valorDeCampo('SI_NO', true)).toBe('Sí');
  });
});
