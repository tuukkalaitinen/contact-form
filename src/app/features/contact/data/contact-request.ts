import { type ContactRequest, contactRequestSchema } from './contact-schema';

/**
 * Form value -> request body: canonicalised, validated, and with only the six known keys.
 * Returns undefined if the value is not valid, so nothing invalid can be sent.
 */
export function toContactRequest(value: unknown): ContactRequest | undefined {
  const result = contactRequestSchema.safeParse(value);
  return result.success ? result.data : undefined;
}
