import { describe, expect, it } from 'vitest';
import { validateStep } from './flow';

describe('pasos del prototipo', () => {
  it('permite continuar sin nombre', () => {
    expect(validateStep('nombre', '  ')).toEqual({ ok: true, value: '' });
  });

  it('exige elegir una opción', () => {
    expect(validateStep('ambito', '').ok).toBe(false);
    expect(validateStep('ambito', 'hogar').ok).toBe(true);
  });

  it('admite cifras con coma o punto y rechaza el resto', () => {
    for (const value of ['25', '25,50', ' 25.5 ']) {
      expect(validateStep('cifra', value).ok).toBe(true);
    }
    for (const value of ['', '-3', '1.000,5', 'veinte', '1e3']) {
      expect(validateStep('cifra', value).ok).toBe(false);
    }
  });
});
