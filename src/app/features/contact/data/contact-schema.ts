import { z } from 'zod';
import {
  CITY_PATTERN,
  CONTACT_TEXTS,
  EMAIL_PATTERN,
  FIELD_LIMITS,
  FORBIDDEN_IN_MESSAGE,
  NAME_PATTERN,
  canonicalizeMultiLine,
  canonicalizeSingleLine,
  POSTAL_CODE_PATTERN,
} from '../util';

export const CONTACT_FIELDS = [
  'firstName',
  'lastName',
  'city',
  'postalCode',
  'email',
  'message',
] as const;

export type ContactField = (typeof CONTACT_FIELDS)[number];

const fieldTexts = CONTACT_TEXTS.fields;

/** Passes an empty value, so "required" stays the job of Signal Forms' required(). */
function isEmptyOrMatching(pattern: RegExp): (value: string) => boolean {
  return (value) => value === '' || pattern.test(value);
}

/**
 * Canonicalise first: every check after overwrite() sees the cleaned-up value. A constant is safe
 * to share: Zod schemas never change, and .max() or .refine() return a new schema.
 */
const canonicalSingleLineText = z.string().overwrite(canonicalizeSingleLine);

const firstName = canonicalSingleLineText
  .max(FIELD_LIMITS.firstName, { error: fieldTexts.firstName.tooLong })
  .refine(isEmptyOrMatching(NAME_PATTERN), { error: fieldTexts.firstName.pattern });

const lastName = canonicalSingleLineText
  .max(FIELD_LIMITS.lastName, { error: fieldTexts.lastName.tooLong })
  .refine(isEmptyOrMatching(NAME_PATTERN), { error: fieldTexts.lastName.pattern });

const city = canonicalSingleLineText
  .max(FIELD_LIMITS.city, { error: fieldTexts.city.tooLong })
  .refine(isEmptyOrMatching(CITY_PATTERN), { error: fieldTexts.city.pattern });

const postalCode = canonicalSingleLineText.refine(isEmptyOrMatching(POSTAL_CODE_PATTERN), {
  error: fieldTexts.postalCode.pattern,
});

const email = canonicalSingleLineText
  .max(FIELD_LIMITS.email, { error: fieldTexts.email.tooLong })
  .refine(isEmptyOrMatching(EMAIL_PATTERN), { error: fieldTexts.email.pattern });

const message = z
  .string()
  .overwrite(canonicalizeMultiLine)
  .max(FIELD_LIMITS.message, { error: fieldTexts.message.tooLong })
  .refine((value) => !FORBIDDEN_IN_MESSAGE.test(value), { error: fieldTexts.message.forbidden });

/**
 * Attached to the form with validateStandardSchema: format and length only. Empty values pass,
 * because required() owns "required" (one owner per check, so no field shows two messages).
 */
export const contactFormSchema = z.object({
  firstName,
  lastName,
  city,
  postalCode,
  email,
  message,
});

/**
 * What is sent: the same rules plus "required". z.object() drops unknown keys, so the request
 * body can only ever contain these six fields.
 */
export const contactRequestSchema = z.object({
  firstName: firstName.min(1, { error: fieldTexts.firstName.required }),
  lastName: lastName.min(1, { error: fieldTexts.lastName.required }),
  city: city.min(1, { error: fieldTexts.city.required }),
  postalCode: postalCode.min(1, { error: fieldTexts.postalCode.required }),
  email: email.min(1, { error: fieldTexts.email.required }),
  message,
});

export type ContactFormValue = z.input<typeof contactFormSchema>;
export type ContactRequest = z.output<typeof contactRequestSchema>;

/**
 * Form value -> request body: canonicalised, validated, and with only the six known keys.
 * Returns undefined if the value is not valid, so nothing invalid can be sent.
 */
export function toContactRequest(value: unknown): ContactRequest | undefined {
  const result = contactRequestSchema.safeParse(value);
  return result.success ? result.data : undefined;
}
