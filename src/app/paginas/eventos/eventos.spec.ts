import { codigoDelLink } from './eventos';

describe('codigoDelLink', () => {
  const codigo = 'Ab3_xY-9Ab3_xY-9Ab3_xY-9Ab3_xY-9Ab3_xY-9Ab3';

  it('saca el código del link entero', () => {
    expect(codigoDelLink(`https://inscripciones.com/e/${codigo}`)).toBe(codigo);
    expect(codigoDelLink(`  http://localhost:4200/e/${codigo}?x=1 `)).toBe(codigo);
  });

  it('acepta el código solo', () => {
    expect(codigoDelLink(codigo)).toBe(codigo);
  });

  it('rechaza cualquier otra cosa', () => {
    expect(codigoDelLink('')).toBeNull();
    expect(codigoDelLink('hola')).toBeNull();
    expect(codigoDelLink('https://otro.com/eventos/3')).toBeNull();
  });
});
