import { canonicalizeMultiLine, canonicalizeSingleLine } from './canonicalize-text';

describe('canonicalizeSingleLine', () => {
  it.each([
    ['  Matti  ', 'Matti'],
    ['Anna   Liisa', 'Anna Liisa'],
    ['Anna\tLiisa\nMaria', 'Anna Liisa Maria'],
    ['', ''],
    ['   ', ''],
  ])('turns %j into %j', (input, expected) => {
    expect(canonicalizeSingleLine(input)).toBe(expected);
  });

  it('composes decomposed characters (NFC), so "ä" is one character', () => {
    const decomposed = 'Mäkela'; // "a" + combining diaeresis
    expect(canonicalizeSingleLine(decomposed)).toBe('Mäkela');
    expect(canonicalizeSingleLine(decomposed)).toHaveLength(6);
  });
});

describe('canonicalizeMultiLine', () => {
  it('trims the ends but keeps line breaks and inner spacing', () => {
    expect(canonicalizeMultiLine('  Hello\n\n  world  ')).toBe('Hello\n\n  world');
  });

  it.each([
    ['a\r\nb', 'a\nb'],
    ['a\rb', 'a\nb'],
  ])('unifies line endings in %j', (input, expected) => {
    expect(canonicalizeMultiLine(input)).toBe(expected);
  });

  it('composes decomposed characters (NFC)', () => {
    expect(canonicalizeMultiLine('ä')).toBe('ä');
  });
});
