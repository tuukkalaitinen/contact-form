import { toContactRequest } from './contact-request';

const value = {
  firstName: ' Matti ',
  lastName: 'Meikäläinen',
  city: 'Helsinki',
  postalCode: '00100',
  email: 'matti@example.com',
  message: '',
};

describe('toContactRequest', () => {
  it('returns the canonicalised request body with exactly the six fields', () => {
    expect(toContactRequest({ ...value, extra: 'x' })).toEqual({ ...value, firstName: 'Matti' });
  });

  it('returns undefined when the value is not valid', () => {
    expect(toContactRequest({ ...value, postalCode: '123' })).toBeUndefined();
  });
});
