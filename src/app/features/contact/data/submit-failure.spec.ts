import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, NEVER, timeout } from 'rxjs';
import { CONTACT_TEXTS } from '../util';
import {
  failureFromError,
  failureMessage,
  type SubmitFailure,
  toSubmitFailure,
} from './submit-failure';

const alerts = CONTACT_TEXTS.alerts;

describe('toSubmitFailure', () => {
  it.each([400, 422])('maps %i with field errors to "invalid"', (status) => {
    expect(toSubmitFailure(status, { errors: { email: 'Taken' } })).toEqual({
      kind: 'invalid',
      fieldErrors: { email: 'Taken' },
    });
  });

  it.each([400, 422])('maps %i without readable field errors to "rejected"', (status) => {
    expect(toSubmitFailure(status, 'Bad request')).toEqual({ kind: 'rejected' });
  });

  it.each([
    [0, 'network'],
    [429, 'rate-limited'],
    [500, 'server'],
    [502, 'server'],
    [503, 'server'],
    [599, 'server'],
    [401, 'unexpected'],
    [403, 'unexpected'],
    [404, 'unexpected'],
    [409, 'unexpected'],
    [499, 'unexpected'],
    [600, 'unexpected'],
    [-1, 'unexpected'],
  ] as const)('maps %i to "%s"', (status, kind) => {
    expect(toSubmitFailure(status, { errors: { email: 'Ignored' } })).toEqual({ kind });
  });
});

describe('failureMessage', () => {
  it.each([
    [{ kind: 'rejected' }, alerts.rejected],
    [{ kind: 'rate-limited' }, alerts.rateLimited],
    [{ kind: 'server' }, alerts.server],
    [{ kind: 'network' }, alerts.network],
    [{ kind: 'timeout' }, alerts.timeout],
    [{ kind: 'unexpected' }, alerts.unexpected],
  ] satisfies [SubmitFailure, string][])('gives %j its alert text', (failure, text) => {
    expect(failureMessage(failure)).toBe(text);
  });

  it('gives "invalid" no alert: its errors are shown on the fields', () => {
    expect(failureMessage({ kind: 'invalid', fieldErrors: { email: 'Taken' } })).toBeUndefined();
  });
});

describe('failureFromError', () => {
  it('maps an HTTP error by its status and body', () => {
    const error = new HttpErrorResponse({
      status: 422,
      error: '{"errors":{"email":"Taken"}}', // text body: the request uses responseType 'text'
    });
    expect(failureFromError(error)).toEqual({ kind: 'invalid', fieldErrors: { email: 'Taken' } });
  });

  it('maps a network failure (status 0)', () => {
    expect(failureFromError(new HttpErrorResponse({ status: 0 }))).toEqual({ kind: 'network' });
  });

  it('maps an RxJS timeout to "timeout"', async () => {
    // A real timeout: RxJS doesn't support constructing TimeoutError by hand.
    const error = await firstValueFrom(NEVER.pipe(timeout(0)), { defaultValue: undefined }).catch(
      (e: unknown) => e,
    );
    expect(failureFromError(error)).toEqual({ kind: 'timeout' });
  });

  it.each([new Error('boom'), 'string', undefined])(
    'maps anything else (%j) to "unexpected"',
    (error) => {
      expect(failureFromError(error)).toEqual({ kind: 'unexpected' });
    },
  );
});
