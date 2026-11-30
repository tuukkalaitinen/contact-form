import { CONTACT_TEXTS, FIELD_LIMITS } from '../util';
import { CONTACT_FIELDS, contactFormSchema, contactRequestSchema } from './contact-schema';

const t = CONTACT_TEXTS.fields;

const valid = {
  firstName: 'Matti',
  lastName: 'Meikäläinen',
  city: 'Helsinki',
  postalCode: '00100',
  email: 'matti@example.com',
  message: '',
};

const empty = { firstName: '', lastName: '', city: '', postalCode: '', email: '', message: '' };

/** The messages Zod reports for one field, in order. */
function errorsFor(schema: typeof contactFormSchema, value: unknown, field: string): string[] {
  const result = schema.safeParse(value);
  return result.success
    ? []
    : result.error.issues.filter((i) => i.path[0] === field).map((i) => i.message);
}

describe('CONTACT_FIELDS', () => {
  it('lists the six fields of the assignment', () => {
    expect(CONTACT_FIELDS).toEqual([
      'firstName',
      'lastName',
      'city',
      'postalCode',
      'email',
      'message',
    ]);
  });
});

describe('contactFormSchema (attached to the form)', () => {
  it('accepts an empty form: "required" is owned by Signal Forms, not Zod', () => {
    expect(contactFormSchema.safeParse(empty).success).toBe(true);
  });

  it('accepts valid values', () => {
    expect(contactFormSchema.safeParse(valid).success).toBe(true);
  });

  it('validates the canonicalised value, so surrounding spaces are not an error', () => {
    expect(contactFormSchema.safeParse({ ...valid, firstName: '  Matti ' }).success).toBe(true);
  });

  it.each([
    ['firstName', 'Matti1', t.firstName.pattern],
    ['lastName', '<b>Smith</b>', t.lastName.pattern],
    ['city', 'Helsinki 1', t.city.pattern],
    ['postalCode', '0010', t.postalCode.pattern],
    ['email', 'a@b', t.email.pattern],
    ['message', 'Hi <script>', t.message.forbidden],
  ])('rejects %s = %j with its own message', (field, value, message) => {
    expect(errorsFor(contactFormSchema, { ...valid, [field]: value }, field)).toEqual([message]);
  });

  it.each([
    ['firstName', t.firstName.tooLong],
    ['lastName', t.lastName.tooLong],
    ['city', t.city.tooLong],
    ['email', t.email.tooLong],
    ['message', t.message.tooLong],
  ] as const)('rejects %s one character over its limit', (field, message) => {
    const limit = FIELD_LIMITS[field];
    const atLimit = field === 'email' ? `${'a'.repeat(limit - 12)}@example.com` : 'a'.repeat(limit);
    const overLimit = field === 'email' ? `a${atLimit}` : `${atLimit}a`;

    expect(errorsFor(contactFormSchema, { ...valid, [field]: atLimit }, field)).toEqual([]);
    expect(errorsFor(contactFormSchema, { ...valid, [field]: overLimit }, field)).toContain(
      message,
    );
  });

  it('counts the limit after canonicalising, so padding does not count', () => {
    const name = `  ${'a'.repeat(FIELD_LIMITS.firstName)}  `;
    expect(errorsFor(contactFormSchema, { ...valid, firstName: name }, 'firstName')).toEqual([]);
  });
});

describe('contactRequestSchema (what is sent)', () => {
  it.each([
    ['firstName', t.firstName.required],
    ['lastName', t.lastName.required],
    ['city', t.city.required],
    ['postalCode', t.postalCode.required],
    ['email', t.email.required],
  ])('requires %s', (field, message) => {
    expect(errorsFor(contactRequestSchema, { ...valid, [field]: '' }, field)).toEqual([message]);
  });

  it('treats a whitespace-only value as empty', () => {
    expect(errorsFor(contactRequestSchema, { ...valid, city: '   ' }, 'city')).toEqual([
      t.city.required,
    ]);
  });

  it('keeps the message optional', () => {
    expect(contactRequestSchema.safeParse({ ...valid, message: '' }).success).toBe(true);
  });

  it('outputs canonicalised values', () => {
    const result = contactRequestSchema.parse({
      ...valid,
      firstName: '  Anna   Liisa ',
      email: ' matti@example.com ',
      message: '  Line 1\r\nLine 2  ',
    });
    expect(result.firstName).toBe('Anna Liisa');
    expect(result.email).toBe('matti@example.com');
    expect(result.message).toBe('Line 1\nLine 2');
  });

  it('drops keys that are not part of the form', () => {
    const result = contactRequestSchema.parse({ ...valid, isAdmin: true, __proto__: { x: 1 } });
    expect(Object.keys(result).sort()).toEqual([...CONTACT_FIELDS].sort());
  });

  it.each([null, undefined, 'text', 42, { ...valid, firstName: 42 }])('rejects %j', (value) => {
    expect(contactRequestSchema.safeParse(value).success).toBe(false);
  });
});
