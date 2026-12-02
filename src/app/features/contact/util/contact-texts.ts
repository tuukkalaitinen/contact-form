import { FIELD_LIMITS } from './contact-rules';

/**
 * Every user-facing string of the contact feature, in one place. The language and the sixth
 * field's name are still open (see the README), so switching is a change to this file only.
 * Error messages say how to fix the problem (WCAG 3.3.3).
 */
export const CONTACT_TEXTS = {
  title: 'Contact us',
  privacyTitle: 'How we use your details',
  privacyBody: 'We use these details only to reply to your message.',
  intro:
    'Fill in your details and we will get back to you. All fields are required unless marked optional.',
  optional: 'Optional',
  submit: 'Send',
  sending: 'Sending…',
  success: {
    title: 'Thank you!',
    body: 'Your message has been sent. We will get back to you soon.',
  },
  /** Shown under the message as "120 / 1000". Not announced: see counterRemaining. */
  counter: (length: number, limit: number) => `${length} / ${limit}`,
  /** Announced once typing pauses, in the last 100 characters only. */
  counterRemaining: (remaining: number) =>
    remaining === 1 ? '1 character left' : `${remaining} characters left`,
  counterAtLimit: 'No characters left',
  /** Heading of the error summary shown after an invalid Send (GOV.UK's wording). */
  errorSummaryTitle: 'There is a problem',

  fields: {
    firstName: {
      label: 'First name',
      required: 'Enter your first name',
      pattern: 'First name can contain only letters, spaces, hyphens and apostrophes',
      tooLong: `First name can be at most ${FIELD_LIMITS.firstName} characters`,
    },
    lastName: {
      label: 'Last name',
      required: 'Enter your last name',
      pattern: 'Last name can contain only letters, spaces, hyphens and apostrophes',
      tooLong: `Last name can be at most ${FIELD_LIMITS.lastName} characters`,
    },
    city: {
      label: 'City',
      required: 'Enter your city',
      pattern: 'City can contain only letters, spaces, hyphens, apostrophes and full stops',
      tooLong: `City can be at most ${FIELD_LIMITS.city} characters`,
    },
    postalCode: {
      label: 'Postal code',
      hint: '5 digits, for example 00100',
      required: 'Enter your postal code',
      pattern: 'Postal code must be 5 digits, for example 00100',
    },
    email: {
      label: 'Email address',
      hint: 'For example name@example.com',
      required: 'Enter your email address',
      pattern: 'Enter an email address like name@example.com',
      tooLong: `Email address can be at most ${FIELD_LIMITS.email} characters`,
    },
    message: {
      label: 'Message',
      tooLong: `Message can be at most ${FIELD_LIMITS.message} characters`,
      forbidden: 'Message cannot contain the characters < or >, or invisible control characters',
    },
  },

  /** Submit failures that don't belong to one field. Shown in the alert box. */
  alerts: {
    rejected: 'The details could not be sent. Check them and try again.',
    rateLimited: 'Too many attempts. Wait a moment and try again.',
    server: 'Something went wrong on our side. Your details are kept, so you can try again.',
    network: 'Could not reach the service. Check your connection and try again.',
    timeout: 'The service took too long to answer. Your details are kept, so you can try again.',
    unexpected: 'Something unexpected happened. Your details are kept, so you can try again.',
  },
} as const;
