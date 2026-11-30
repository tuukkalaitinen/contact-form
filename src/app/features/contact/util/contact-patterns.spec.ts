import {
  CITY_PATTERN,
  EMAIL_PATTERN,
  FIELD_LIMITS,
  FORBIDDEN_IN_MESSAGE,
  NAME_PATTERN,
  POSTAL_CODE_PATTERN,
} from './contact-patterns';

describe('NAME_PATTERN', () => {
  it.each(['Matti', 'Äijälä', 'Anna-Liisa', "O'Brien", 'O’Brien', 'Jean Luc', 'Zoë', 'Ōtomo'])(
    'accepts %j',
    (value) => {
      expect(NAME_PATTERN.test(value)).toBe(true);
    },
  );

  it.each([
    '',
    '-Anna',
    "'Anna",
    ' Anna',
    'Anna1',
    'Anna.',
    '<script>',
    'Robert); DROP TABLE',
    'Anna‮',
    'Anna\nLiisa',
    '😀',
  ])('rejects %j', (value) => {
    expect(NAME_PATTERN.test(value)).toBe(false);
  });
});

describe('CITY_PATTERN', () => {
  it.each(['Helsinki', 'Järvenpää', 'St. Petersburg', 'Ylöjärvi', 'Mäntsälä'])(
    'accepts %j',
    (value) => {
      expect(CITY_PATTERN.test(value)).toBe(true);
    },
  );

  it.each(['', '.Helsinki', 'Helsinki 1', '00100', '<b>', 'Espoo/Esbo'])('rejects %j', (value) => {
    expect(CITY_PATTERN.test(value)).toBe(false);
  });
});

describe('POSTAL_CODE_PATTERN', () => {
  it.each(['00100', '33100', '99999'])('accepts %j', (value) => {
    expect(POSTAL_CODE_PATTERN.test(value)).toBe(true);
  });

  it.each(['', '0010', '001000', '00 100', 'ABCDE', '٠٠١٠٠', '00100\n'])('rejects %j', (value) => {
    expect(POSTAL_CODE_PATTERN.test(value)).toBe(false);
  });
});

describe('EMAIL_PATTERN', () => {
  it.each(['name@example.com', 'first.last+tag@sub.example.fi', 'a@b.co'])(
    'accepts %j',
    (value) => {
      expect(EMAIL_PATTERN.test(value)).toBe(true);
    },
  );

  it.each([
    '',
    'a@b',
    'name@example',
    'name@@example.com',
    'name example@example.com',
    '@example.com',
    'name@.com',
    'name@example.c',
    'name@example..com',
    '<a>@example.com',
    'name@example.com.',
  ])('rejects %j', (value) => {
    expect(EMAIL_PATTERN.test(value)).toBe(false);
  });
});

describe('FORBIDDEN_IN_MESSAGE', () => {
  it.each(['Hello!\nSecond line\twith a tab', 'Price: 5 € (approx.)', 'Hyvää päivää 😀', ''])(
    'allows %j',
    (value) => {
      expect(FORBIDDEN_IN_MESSAGE.test(value)).toBe(false);
    },
  );

  it.each([
    ['<script>', 'angle bracket'],
    ['a > b', 'angle bracket'],
    ['bell\u0007', 'control character'],
    ['null\u0000', 'control character'],
    ['evil‮txt.exe', 'bidi override'],
    ['isolate⁦x', 'bidi isolate'],
  ])('rejects %j (%s)', (value) => {
    expect(FORBIDDEN_IN_MESSAGE.test(value)).toBe(true);
  });
});

describe('FIELD_LIMITS', () => {
  it('matches the plan', () => {
    expect(FIELD_LIMITS).toEqual({
      firstName: 50,
      lastName: 50,
      city: 85,
      postalCode: 5,
      email: 254,
      message: 1000,
    });
  });
});
