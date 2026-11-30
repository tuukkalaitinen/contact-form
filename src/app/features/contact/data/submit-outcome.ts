import { CONTACT_TEXTS } from '../util';
import { type FieldErrors, parseFieldErrors } from './error-response-schema';

/** Why a submit failed. "invalid" goes to the fields; every other kind shows the alert box. */
export type SubmitFailure =
  | { kind: 'invalid'; fieldErrors: FieldErrors }
  | { kind: 'rejected' | 'rate-limited' | 'server' | 'network' | 'timeout' | 'unexpected' };

/**
 * Maps an HTTP failure to what the user should see. Status first: the endpoint has no error body
 * format yet, so the body only adds field errors when it happens to contain readable ones.
 * (Timeouts never reach the server, so the caller creates { kind: 'timeout' } itself.)
 */
export function toSubmitFailure(status: number, body: unknown): SubmitFailure {
  if (status === 0) return { kind: 'network' };
  if (status === 400 || status === 422) {
    const fieldErrors = parseFieldErrors(body);
    return fieldErrors ? { kind: 'invalid', fieldErrors } : { kind: 'rejected' };
  }
  if (status === 429) return { kind: 'rate-limited' };
  if (status >= 500 && status < 600) return { kind: 'server' };
  return { kind: 'unexpected' };
}

const alerts = CONTACT_TEXTS.alerts;

/** The alert text for a failure, or undefined for "invalid" (its errors are on the fields). */
export function failureMessage(failure: SubmitFailure): string | undefined {
  switch (failure.kind) {
    case 'invalid':
      return undefined;
    case 'rejected':
      return alerts.rejected;
    case 'rate-limited':
      return alerts.rateLimited;
    case 'server':
      return alerts.server;
    case 'network':
      return alerts.network;
    case 'timeout':
      return alerts.timeout;
    case 'unexpected':
      return alerts.unexpected;
  }
}
