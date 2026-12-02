import { z } from 'zod';
import { CONTACT_FIELDS, type ContactField } from './contact-schema';

/** Server error messages per field. Only fields that are in the form. */
export type FieldErrors = Partial<Record<ContactField, string>>;

const MAX_MESSAGE_LENGTH = 200;

/** A message, or a list of messages of which the first is shown. */
const messages = z.union([z.string(), z.array(z.string())]);

/**
 * The endpoint documents no error format (see the README), so this accepts the common shapes:
 *   { errors: { email: "..." } }   { errors: { email: ["...", "..."] } }
 *   { fieldErrors: { email: "..." } }   { errors: [{ field: "email", message: "..." }] }
 * The body is untrusted input: anything else is "not readable", never an exception.
 */
const errorResponseSchema = z.union([
  z.object({ errors: z.record(z.string(), messages) }),
  z.object({ fieldErrors: z.record(z.string(), messages) }),
  z.object({ errors: z.array(z.object({ field: z.string(), message: z.string() })) }),
]);

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** One field's error(s) from the body: its name, and one message or a list of them. */
type FieldEntry = [field: string, messages: string | string[]];

/** Brings all three accepted shapes to one: a list of field entries. */
function toEntries(body: z.infer<typeof errorResponseSchema>): FieldEntry[] {
  if ('fieldErrors' in body) {
    return Object.entries(body.fieldErrors);
  }
  if (Array.isArray(body.errors)) {
    return body.errors.map(({ field, message }) => [field, message]);
  }
  return Object.entries(body.errors);
}

function isContactField(key: string): key is ContactField {
  return (CONTACT_FIELDS as readonly string[]).includes(key);
}

/** Field errors from an error response body, or undefined if there are none we can show. */
export function parseFieldErrors(body: unknown): FieldErrors | undefined {
  const parsed = errorResponseSchema.safeParse(typeof body === 'string' ? parseJson(body) : body);
  if (!parsed.success) {
    return undefined;
  }

  const fieldErrors: FieldErrors = {};
  for (const [key, value] of toEntries(parsed.data)) {
    const text = (Array.isArray(value) ? (value[0] ?? '') : value)
      .trim()
      .slice(0, MAX_MESSAGE_LENGTH);
    if (isContactField(key) && text !== '') {
      fieldErrors[key] = text;
    }
  }
  return Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined;
}
