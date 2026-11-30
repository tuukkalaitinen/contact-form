import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  form,
  FormField,
  FormRoot,
  MAX_LENGTH,
  metadata,
  required,
  validateStandardSchema,
} from '@angular/forms/signals';
import { Title } from '@angular/platform-browser';
import {
  CONTACT_FIELDS,
  type ContactField,
  type ContactFormValue,
  contactFormSchema,
} from '../data';
import { LabeledField } from '../ui';
import { CONTACT_TEXTS, FIELD_LIMITS } from '../util';

const t = CONTACT_TEXTS.fields;

const EMPTY: ContactFormValue = {
  firstName: '',
  lastName: '',
  city: '',
  postalCode: '',
  email: '',
  message: '',
};

/** Fields whose hint text the control should point to with aria-describedby. */
const HINTED: readonly ContactField[] = ['postalCode', 'email'];

const NEAR_LIMIT = 100;

@Component({
  selector: 'app-contact-form',
  imports: [FormField, FormRoot, LabeledField],
  templateUrl: './contact-form.html',
  styleUrl: './contact-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactForm {
  protected readonly texts = CONTACT_TEXTS;
  protected readonly limits = FIELD_LIMITS;

  private readonly model = signal<ContactFormValue>({ ...EMPTY });

  /**
   * One owner per check: required() owns "required" (and sets the required attribute); the Zod
   * schema owns format and length. Submitting an invalid form moves focus to the first invalid
   * field, so keyboard and screen-reader users land on the first thing to fix.
   */
  protected readonly contactForm = form(
    this.model,
    (path) => {
      required(path.firstName, { message: t.firstName.required });
      required(path.lastName, { message: t.lastName.required });
      required(path.city, { message: t.city.required });
      required(path.postalCode, { message: t.postalCode.required });
      required(path.email, { message: t.email.required });
      validateStandardSchema(path, contactFormSchema);
      // The maxlength attribute only (no validator): stops typing past the limit, while Zod
      // stays the single owner of the "too long" message for pasted or scripted values.
      for (const field of CONTACT_FIELDS) {
        metadata(path[field], MAX_LENGTH, () => FIELD_LIMITS[field]);
      }
    },
    {
      submission: {
        // Step 5 sends the request here and returns server field errors.
        action: () => Promise.resolve(undefined),
        onInvalid: () => {
          this.focusFirstInvalid();
        },
      },
    },
  );

  /** Remaining characters, announced politely only when crossing the thresholds. */
  protected readonly counterAnnouncement = computed(() => {
    const remaining = FIELD_LIMITS.message - this.contactForm.message().value().length;
    if (remaining <= 0) return CONTACT_TEXTS.counterAtLimit;
    return remaining <= NEAR_LIMIT ? CONTACT_TEXTS.counterNearLimit : '';
  });

  constructor() {
    // Page title matches the h1 (2.4.2), from the same string.
    inject(Title).setTitle(CONTACT_TEXTS.title);
  }

  /** The error to show, once the user has left the field or tried to submit. */
  protected errorFor(field: ContactField): string | undefined {
    const state = this.contactForm[field]();
    return state.touched() ? state.errors()[0]?.message : undefined;
  }

  protected ariaInvalid(field: ContactField): 'true' | null {
    return this.errorFor(field) ? 'true' : null;
  }

  /** Hint first, then error: the order a screen reader reads them after the label. */
  protected describedBy(field: ContactField): string | null {
    const ids = [
      HINTED.includes(field) ? `${field}-hint` : undefined,
      this.errorFor(field) ? `${field}-error` : undefined,
    ].filter((id) => id !== undefined);
    return ids.length > 0 ? ids.join(' ') : null;
  }

  private focusFirstInvalid(): void {
    const first = CONTACT_FIELDS.find((field) => this.contactForm[field]().invalid());
    if (first) this.contactForm[first]().focusBoundControl();
  }
}
