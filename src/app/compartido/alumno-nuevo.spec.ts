import { Campo } from '../api/modelos';
import {
  camposAlumnoNuevo,
  datosEscritosAMano,
  erroresAlumnoNuevo,
  separarAlumnoNuevo,
} from './alumno-nuevo';

const evento: Campo[] = [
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
    clave: 'peso',
    etiqueta: 'Peso',
    tipo: 'NUMERO',
    obligatorio: true,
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

describe('alumno nuevo al inscribir', () => {
  it('muestra la ficha completa y los campos propios del evento', () => {
    const campos = camposAlumnoNuevo(evento);
    expect(campos.map((c) => c.clave)).toEqual([
      'ficha_nombre',
      'ficha_apellido',
      'ficha_documento',
      'ficha_fecha_nacimiento',
      'ficha_sexo',
      'ficha_graduacion_id',
      'ficha_peso_kg',
      'ficha_altura_cm',
      'talle',
    ]);
    const obligatorios = campos.filter((c) => c.obligatorio).map((c) => c.clave);
    // Nombre, apellido y documento siempre; peso porque lo pide el evento; talle es del evento.
    expect(obligatorios).toEqual([
      'ficha_nombre',
      'ficha_apellido',
      'ficha_documento',
      'ficha_peso_kg',
      'talle',
    ]);
    expect(campos.find((c) => c.clave === 'ficha_peso_kg')!.opciones).toEqual({
      min: 20,
      max: 150,
    });
  });

  it('separa la ficha de los datos del evento', () => {
    const r = separarAlumnoNuevo(
      { ficha_nombre: 'Ana', ficha_documento: '123', ficha_peso_kg: 40, talle: 'M' },
      7,
    );
    expect(r.alumno).toEqual({
      disciplinaId: 7,
      nombre: 'Ana',
      documento: '123',
      pesoKg: 40,
    } as never);
    expect(r.datos).toEqual({ talle: 'M' });
  });

  it('pasa lo escrito a los campos del evento para un alumno ya cargado', () => {
    expect(
      datosEscritosAMano(
        { ficha_nombre: 'Ana', ficha_peso_kg: 40, ficha_altura_cm: 150, talle: 'M' },
        evento,
      ),
    ).toEqual({ nombre: 'Ana', peso: 40, talle: 'M' });
  });

  it('ubica los errores del servidor en la ficha', () => {
    expect(
      erroresAlumnoNuevo({ 'alumnoNuevo.documento': 'x', peso: 'y', talle: 'z' }, evento),
    ).toEqual({
      ficha_documento: 'x',
      ficha_peso_kg: 'y',
      talle: 'z',
    });
  });
});
