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

const t = CONTACT_TEXTS.fields;

/** Passes an empty value, so "required" stays the job of Signal Forms' required(). */
const isEmptyOrMatching = (pattern: RegExp) => (value: string) =>
  value === '' || pattern.test(value);

/**
 * Canonicalise first: every check after overwrite() sees the cleaned-up value. A constant is safe
 * to share: Zod schemas never change, and .max() or .refine() return a new schema.
 */
const canonicalSingleLineText = z.string().overwrite(canonicalizeSingleLine);

const firstName = canonicalSingleLineText
  .max(FIELD_LIMITS.firstName, { error: t.firstName.tooLong })
  .refine(isEmptyOrMatching(NAME_PATTERN), { error: t.firstName.pattern });

const lastName = canonicalSingleLineText
  .max(FIELD_LIMITS.lastName, { error: t.lastName.tooLong })
  .refine(isEmptyOrMatching(NAME_PATTERN), { error: t.lastName.pattern });

const city = canonicalSingleLineText
  .max(FIELD_LIMITS.city, { error: t.city.tooLong })
  .refine(isEmptyOrMatching(CITY_PATTERN), { error: t.city.pattern });

const postalCode = canonicalSingleLineText.refine(isEmptyOrMatching(POSTAL_CODE_PATTERN), {
  error: t.postalCode.pattern,
});

const email = canonicalSingleLineText
  .max(FIELD_LIMITS.email, { error: t.email.tooLong })
  .refine(isEmptyOrMatching(EMAIL_PATTERN), { error: t.email.pattern });

const message = z
  .string()
  .overwrite(canonicalizeMultiLine)
  .max(FIELD_LIMITS.message, { error: t.message.tooLong })
  .refine((value) => !FORBIDDEN_IN_MESSAGE.test(value), { error: t.message.forbidden });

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
  firstName: firstName.min(1, { error: t.firstName.required }),
  lastName: lastName.min(1, { error: t.lastName.required }),
  city: city.min(1, { error: t.city.required }),
  postalCode: postalCode.min(1, { error: t.postalCode.required }),
  email: email.min(1, { error: t.email.required }),
  message,
});

export type ContactFormValue = z.input<typeof contactFormSchema>;
export type ContactRequest = z.output<typeof contactRequestSchema>;
