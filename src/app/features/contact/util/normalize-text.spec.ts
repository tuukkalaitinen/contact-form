import { normalizeMultiLine, normalizeSingleLine } from './normalize-text';

describe('normalizeSingleLine', () => {
  it.each([
    ['  Matti  ', 'Matti'],
    ['Anna   Liisa', 'Anna Liisa'],
    ['Anna\tLiisa\nMaria', 'Anna Liisa Maria'],
    ['', ''],
    ['   ', ''],
  ])('turns %j into %j', (input, expected) => {
    expect(normalizeSingleLine(input)).toBe(expected);
  });

  it('composes decomposed characters (NFC), so "ä" is one character', () => {
    const decomposed = 'Mäkela'; // "a" + combining diaeresis
    expect(normalizeSingleLine(decomposed)).toBe('Mäkela');
    expect(normalizeSingleLine(decomposed)).toHaveLength(6);
  });
});

describe('normalizeMultiLine', () => {
  it('trims the ends but keeps line breaks and inner spacing', () => {
    expect(normalizeMultiLine('  Hello\n\n  world  ')).toBe('Hello\n\n  world');
  });

  it.each([
    ['a\r\nb', 'a\nb'],
    ['a\rb', 'a\nb'],
  ])('unifies line endings in %j', (input, expected) => {
    expect(normalizeMultiLine(input)).toBe(expected);
  });

  it('composes decomposed characters (NFC)', () => {
    expect(normalizeMultiLine('ä')).toBe('ä');
  });
});
