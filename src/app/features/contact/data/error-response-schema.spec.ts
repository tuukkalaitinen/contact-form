import { parseFieldErrors } from './error-response-schema';

describe('parseFieldErrors', () => {
  it.each([
    ['a map of messages', { errors: { email: 'Email is taken' } }],
    ['a map of message lists (first wins)', { errors: { email: ['Email is taken', 'Other'] } }],
    ['a "fieldErrors" map', { fieldErrors: { email: 'Email is taken' } }],
    ['a list of { field, message }', { errors: [{ field: 'email', message: 'Email is taken' }] }],
  ])('reads %s', (_shape, body) => {
    expect(parseFieldErrors(body)).toEqual({ email: 'Email is taken' });
  });

  it('reads a JSON string body (the response is read as text)', () => {
    expect(parseFieldErrors('{"errors":{"city":"Unknown city"}}')).toEqual({
      city: 'Unknown city',
    });
  });

  it('keeps several fields', () => {
    expect(parseFieldErrors({ errors: { email: 'Bad email', city: 'Bad city' } })).toEqual({
      email: 'Bad email',
      city: 'Bad city',
    });
  });

  it('ignores fields that are not in the form', () => {
    expect(parseFieldErrors({ errors: { email: 'Bad email', isAdmin: 'No' } })).toEqual({
      email: 'Bad email',
    });
  });

  it('trims messages and cuts them to 200 characters', () => {
    const long = `  ${'x'.repeat(300)}  `;
    expect(parseFieldErrors({ errors: { email: long } })?.email).toBe('x'.repeat(200));
  });

  it.each([
    ['plain text', 'Hey ya! Great to see you here.'],
    ['invalid JSON', '{"errors":'],
    ['an empty string', ''],
    ['null', null],
    ['a number', 42],
    ['no errors key', { message: 'Bad request' }],
    ['only unknown fields', { errors: { isAdmin: 'No' } }],
    ['only empty messages', { errors: { email: '   ' } }],
    ['an empty message list', { errors: { email: [] } }],
    ['wrong value types', { errors: { email: 42 } }],
  ])('returns undefined for %s', (_case, body) => {
    expect(parseFieldErrors(body)).toBeUndefined();
  });
});
