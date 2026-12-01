import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  form,
  FormField,
  FormRoot,
  MAX_LENGTH,
  metadata,
  required,
  validateStandardSchema,
  type ValidationError,
} from '@angular/forms/signals';
import { Title } from '@angular/platform-browser';
import { debounceTime, firstValueFrom, map } from 'rxjs';
import {
  CONTACT_FIELDS,
  ContactApi,
  type ContactField,
  type ContactFormValue,
  contactFormSchema,
  failureFromError,
  failureMessage,
  type SubmitFailure,
  toContactRequest,
} from '../data';
import { LabeledField } from '../ui';
import { CONTACT_TEXTS, FIELD_LIMITS } from '../util';

const fieldTexts = CONTACT_TEXTS.fields;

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

/** How long typing must pause before the remaining characters are announced. */
export const ANNOUNCE_AFTER_PAUSE_MS = 1000;

/** What a screen reader hears about the message length: nothing until the last 100 characters. */
function counterAnnouncementFor(length: number): string {
  const remaining = FIELD_LIMITS.message - length;
  if (remaining <= 0) {
    return CONTACT_TEXTS.counterAtLimit;
  }
  return remaining <= NEAR_LIMIT ? CONTACT_TEXTS.counterRemaining(remaining) : '';
}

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

  private readonly api = inject(ContactApi);
  private readonly injector = inject(Injector);
  private readonly model = signal<ContactFormValue>({ ...EMPTY });
  private readonly successPanel = viewChild<ElementRef<HTMLElement>>('successPanel');

  /** Text for the alert region: submit failures that don't belong to one field. */
  protected readonly alertMessage = signal<string | undefined>(undefined);
  protected readonly sent = signal(false);

  /**
   * Errors are shown only after Send has been pressed, not when a field loses focus. Showing them
   * on blur changed the field just left while focus was already on the next one, and NVDA then
   * sometimes read the previous field's hint again (the GOV.UK Design System validates on submit
   * for the same reason). Reset after a successful send.
   */
  private readonly submitAttempted = signal(false);

  /**
   * One owner per check: required() owns "required" (and sets the required attribute); the Zod
   * schema owns format and length. An invalid submit focuses the first invalid field, so keyboard
   * and screen-reader users land on the first thing to fix. FormRoot runs `action` only when the
   * form is valid, and never twice at once, so double clicks can't send twice.
   */
  protected readonly contactForm = form(
    this.model,
    (path) => {
      required(path.firstName, { message: fieldTexts.firstName.required });
      required(path.lastName, { message: fieldTexts.lastName.required });
      required(path.city, { message: fieldTexts.city.required });
      required(path.postalCode, { message: fieldTexts.postalCode.required });
      required(path.email, { message: fieldTexts.email.required });
      validateStandardSchema(path, contactFormSchema);
      // The maxlength attribute only (no validator): stops typing past the limit, while Zod
      // stays the single owner of the "too long" message for pasted or scripted values.
      for (const field of CONTACT_FIELDS) {
        metadata(path[field], MAX_LENGTH, () => FIELD_LIMITS[field]);
      }
    },
    {
      submission: {
        action: () => this.send(),
        onInvalid: () => {
          this.submitAttempted.set(true);
          this.focusFirstInvalid();
        },
      },
    },
  );

  private readonly messageLength = computed(() => this.contactForm.message().value().length);

  /**
   * Remaining characters for the polite live region, updated only once typing pauses. Screen
   * readers cut off speech at every keystroke (NVDA's default), so a message set mid-typing is
   * lost. The number differs at each pause, so a missed announcement is repeated at the next one.
   */
  protected readonly counterAnnouncement = toSignal(
    toObservable(this.messageLength).pipe(
      debounceTime(ANNOUNCE_AFTER_PAUSE_MS),
      map(counterAnnouncementFor),
    ),
    { initialValue: '' },
  );

  constructor() {
    // Page title matches the h1 (2.4.2), from the same string.
    inject(Title).setTitle(CONTACT_TEXTS.title);
  }

  /** The error to show, once the user has tried to submit; one at a time. */
  protected errorFor(field: ContactField): string | undefined {
    return this.submitAttempted() ? this.contactForm[field]().errors()[0]?.message : undefined;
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

  /**
   * Sends the canonicalised request. Returns server field errors for Signal Forms to show on the
   * fields; every other failure goes to the alert, and the user's input is kept for a retry.
   */
  private async send(): Promise<ValidationError.WithOptionalFieldTree[] | undefined> {
    this.alertMessage.set(undefined);
    this.sent.set(false);
    this.submitAttempted.set(true); // server field errors must show too

    const request = toContactRequest(this.model());
    if (!request) {
      return this.fail({ kind: 'unexpected' });
    }

    try {
      await firstValueFrom(this.api.send(request), { defaultValue: undefined });
    } catch (error: unknown) {
      const failure = failureFromError(error);
      if (failure.kind === 'unexpected') {
        console.error(error);
      }
      return this.fail(failure);
    }

    this.contactForm().reset({ ...EMPTY });
    this.submitAttempted.set(false);
    this.sent.set(true);
    // The field the user was on has just been emptied: move them to the confirmation.
    this.afterRender(() => this.successPanel()?.nativeElement.focus());
    return undefined;
  }

  private fail(failure: SubmitFailure): ValidationError.WithOptionalFieldTree[] | undefined {
    if (failure.kind !== 'invalid') {
      // Focus stays on the Send button: the alert is announced and a retry is one key away.
      this.alertMessage.set(failureMessage(failure));
      return undefined;
    }
    // Shown on the fields like client-side errors, after which focus moves to the first one.
    this.afterRender(() => {
      this.focusFirstInvalid();
    });
    return CONTACT_FIELDS.flatMap((field) => {
      const message = failure.fieldErrors[field];
      return message ? [{ kind: 'server', message, fieldTree: this.contactForm[field] }] : [];
    });
  }

  private focusFirstInvalid(): void {
    const first = CONTACT_FIELDS.find((field) => this.contactForm[field]().invalid());
    if (first) {
      this.contactForm[first]().focusBoundControl();
    }
  }

  private afterRender(callback: () => void): void {
    afterNextRender(callback, { injector: this.injector });
  }
}
