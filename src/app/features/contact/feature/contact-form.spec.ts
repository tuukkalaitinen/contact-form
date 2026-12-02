import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { CONTACT_TEXTS, FIELD_LIMITS } from '../util';
import { ANNOUNCE_AFTER_PAUSE_MS, ContactForm } from './contact-form';
import { provideContactForm } from './provide-contact-form';

const API_URL = 'https://api.test/contact';

const fieldTexts = CONTACT_TEXTS.fields;

type Control = HTMLInputElement | HTMLTextAreaElement;

interface Rendered {
  el: HTMLElement;
  control: (id: string) => Control;
  type: (id: string, value: string) => Promise<void>;
  blur: (id: string) => Promise<void>;
  submit: () => Promise<void>;
  errorText: (id: string) => string | undefined;
  settle: () => Promise<void>;
}

async function render(): Promise<Rendered> {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideContactForm({ apiUrl: API_URL }),
    ],
  });
  const fixture = TestBed.createComponent(ContactForm);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  document.body.appendChild(el); // focus() only works on attached elements

  const control = (id: string): Control => {
    const found = el.querySelector<Control>(`#${id}`);
    if (!found) {
      throw new Error(`No control #${id}`);
    }
    return found;
  };
  const settle = () => fixture.whenStable();

  return {
    el,
    control,
    type: async (id, value) => {
      control(id).value = value;
      control(id).dispatchEvent(new Event('input'));
      await settle();
    },
    blur: async (id) => {
      control(id).dispatchEvent(new Event('blur'));
      await settle();
    },
    submit: async () => {
      el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
      await settle();
    },
    errorText: (id) => el.querySelector(`#${id}-error`)?.textContent.trim(),
    settle,
  };
}

const REQUIRED = ['firstName', 'lastName', 'city', 'postalCode', 'email'] as const;

/** The error summary's links as [href, text] pairs, in the order they are listed. */
function summaryLinks(form: Rendered): [string | null, string][] {
  return [...form.el.querySelectorAll('.error-summary a')].map((a) => [
    a.getAttribute('href'),
    a.textContent.trim(),
  ]);
}

async function fillValid(form: Rendered): Promise<void> {
  await form.type('firstName', 'Matti');
  await form.type('lastName', 'Meikäläinen');
  await form.type('city', 'Helsinki');
  await form.type('postalCode', '00100');
  await form.type('email', 'matti@example.com');
}

afterEach(() => {
  TestBed.inject(HttpTestingController).verify(); // no request left unanswered or unexpected
  document.body.innerHTML = '';
});

describe('ContactForm: page structure', () => {
  it('shows the title as the only h1 and uses it as the page title', async () => {
    const { el } = await render();
    const headings = el.querySelectorAll('h1');
    expect(headings).toHaveLength(1);
    expect(headings[0]?.textContent.trim()).toBe(CONTACT_TEXTS.title);
    expect(TestBed.inject(Title).getTitle()).toBe(CONTACT_TEXTS.title);
  });

  it('names the form by the h1', async () => {
    const { el } = await render();
    const labelId = el.querySelector('form')?.getAttribute('aria-labelledby') ?? '';
    expect(el.querySelector(`#${labelId}`)?.tagName).toBe('H1');
  });

  it('tells the user that fields are required unless marked optional', async () => {
    const { el } = await render();
    expect(el.textContent).toContain(CONTACT_TEXTS.intro);
  });

  it('turns off browser validation bubbles in favour of its own messages', async () => {
    const { el } = await render();
    expect(el.querySelector('form')?.hasAttribute('novalidate')).toBe(true);
  });
});

describe('ContactForm: fields (R1, R2, R3)', () => {
  it.each([
    ['firstName', fieldTexts.firstName.label, 'given-name', 'text'],
    ['lastName', fieldTexts.lastName.label, 'family-name', 'text'],
    ['city', fieldTexts.city.label, 'address-level2', 'text'],
    ['postalCode', fieldTexts.postalCode.label, 'postal-code', 'text'],
    ['email', fieldTexts.email.label, 'email', 'email'],
  ])('%s has a label, autocomplete (1.3.5) and the right type', async (id, label, auto, type) => {
    const form = await render();
    const input = form.control(id) as HTMLInputElement;
    expect(form.el.querySelector(`label[for="${id}"]`)?.textContent).toContain(label);
    expect(input.getAttribute('autocomplete')).toBe(auto);
    expect(input.type).toBe(type);
  });

  it('has a labelled textarea for the message', async () => {
    const form = await render();
    expect(form.control('message').tagName).toBe('TEXTAREA');
    expect(form.el.querySelector('label[for="message"]')?.textContent).toContain(
      fieldTexts.message.label,
    );
  });

  it.each(REQUIRED)('marks %s as required', async (id) => {
    const form = await render();
    expect(form.control(id).required).toBe(true);
  });

  it('keeps the message optional and says so inside its label', async () => {
    const form = await render();
    expect(form.control('message').required).toBe(false);
    expect(form.el.querySelector('label[for="message"]')?.textContent).toContain(
      CONTACT_TEXTS.optional,
    );
  });

  it('uses a numeric keyboard but a text input for the postal code (keeps 00100)', async () => {
    const form = await render();
    const input = form.control('postalCode');
    expect(input.getAttribute('inputmode')).toBe('numeric');
    expect((input as HTMLInputElement).type).toBe('text');
  });

  it.each(Object.entries(FIELD_LIMITS))('limits %s to %i characters', async (id, limit) => {
    const form = await render();
    expect(form.control(id).maxLength).toBe(limit);
  });

  it('points the postal code and email to their hints', async () => {
    const form = await render();
    expect(form.control('postalCode').getAttribute('aria-describedby')).toBe('postalCode-hint');
    expect(form.control('email').getAttribute('aria-describedby')).toBe('email-hint');
    expect(form.control('firstName').hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('ContactForm: when errors appear', () => {
  it('shows no errors before the user has done anything', async () => {
    const form = await render();
    expect(form.el.querySelector('[id$="-error"]')).toBeNull();
    expect(form.el.querySelector('[aria-invalid]')).toBeNull();
  });

  it('does not show an error while the user is still typing', async () => {
    const form = await render();
    await form.type('postalCode', '00');
    expect(form.errorText('postalCode')).toBeUndefined();
  });

  // Changing the field just left, while focus was already on the next one, made NVDA sometimes
  // read the previous field's hint again. So leaving a field changes nothing.
  it('does not change a field when the user leaves it, even if it is invalid', async () => {
    const form = await render();
    await form.type('postalCode', '0010');
    await form.blur('postalCode');
    await form.blur('email'); // tabbing on through an empty required field

    expect(form.errorText('postalCode')).toBeUndefined();
    expect(form.errorText('email')).toBeUndefined();
    expect(form.el.querySelector('[aria-invalid]')).toBeNull();
    expect(form.control('postalCode').getAttribute('aria-describedby')).toBe('postalCode-hint');
  });

  it('shows the error after Send, linked to the control', async () => {
    const form = await render();
    await form.type('postalCode', '0010');
    await form.submit();

    const input = form.control('postalCode');
    expect(form.errorText('postalCode')).toBe(fieldTexts.postalCode.pattern);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('postalCode-hint postalCode-error');
  });

  it('removes the error once the value is fixed', async () => {
    const form = await render();
    await form.type('postalCode', '0010');
    await form.submit();
    await form.type('postalCode', '00100');

    expect(form.errorText('postalCode')).toBeUndefined();
    expect(form.control('postalCode').hasAttribute('aria-invalid')).toBe(false);
  });

  it.each([
    ['firstName', '', fieldTexts.firstName.required],
    ['firstName', 'Matti1', fieldTexts.firstName.pattern],
    ['lastName', '', fieldTexts.lastName.required],
    ['city', 'Helsinki 2', fieldTexts.city.pattern],
    ['email', 'a@b', fieldTexts.email.pattern],
    ['message', '<script>', fieldTexts.message.forbidden],
  ])('shows one message for %s = %j after Send: "%s"', async (id, value, message) => {
    const form = await render();
    await form.type(id, value);
    await form.submit();
    expect(form.errorText(id)).toBe(message);
    expect(form.el.querySelectorAll(`#${id}-error`)).toHaveLength(1);
  });

  it('accepts names with spaces around them (they are trimmed before checking)', async () => {
    const form = await render();
    await form.type('firstName', '  Matti ');
    await form.submit();
    expect(form.errorText('firstName')).toBeUndefined();
  });
});

describe('ContactForm: submitting', () => {
  it('shows every required error, lists them in the error summary and focuses it', async () => {
    const form = await render();
    await form.submit();

    for (const id of REQUIRED) {
      expect(form.control(id).getAttribute('aria-invalid')).toBe('true');
    }
    expect(form.errorText('message')).toBeUndefined();

    const summary = form.el.querySelector('.error-summary');
    expect(summary?.querySelector('h2')?.textContent.trim()).toBe(CONTACT_TEXTS.errorSummaryTitle);
    // GOV.UK: the same words as next to each field, each a link to its field.
    expect(summaryLinks(form)).toEqual(REQUIRED.map((id) => [`#${id}`, form.errorText(id)]));
    expect(document.activeElement).toBe(summary);
    // Focus is what makes it read; an alert role as well made NVDA read it twice.
    expect(summary?.querySelector('[role="alert"]')).toBeNull();
  });

  it('lists only the fields with errors, in page order', async () => {
    const form = await render();
    await fillValid(form);
    await form.type('email', 'not-an-email');
    await form.type('postalCode', '123');
    await form.submit();

    expect(summaryLinks(form)).toEqual([
      ['#postalCode', fieldTexts.postalCode.pattern],
      ['#email', fieldTexts.email.pattern],
    ]);
  });

  it('moves focus to the field when its summary link is activated', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView; // not implemented by jsdom
    const form = await render();
    await form.submit();

    form.el.querySelector<HTMLAnchorElement>('.error-summary a[href="#city"]')?.click();

    expect(document.activeElement).toBe(form.control('city'));
    expect(scrollIntoView).toHaveBeenCalledOnce(); // the label, as GOV.UK does
  });

  it('keeps the summary as it was while the user fixes fields, until the next Send', async () => {
    const form = await render();
    await form.submit();
    await form.type('firstName', 'Matti');

    expect(form.errorText('firstName')).toBeUndefined(); // the field updates live
    expect(summaryLinks(form)).toHaveLength(REQUIRED.length); // the summary does not

    await form.submit();
    expect(summaryLinks(form)).toHaveLength(REQUIRED.length - 1);
  });

  it('sends nothing while the form is invalid', async () => {
    const form = await render();
    await form.submit();
    TestBed.inject(HttpTestingController).expectNone(API_URL);
  });
});

describe('ContactForm: message character counter', () => {
  it('shows the count against the limit', async () => {
    const form = await render();
    await form.type('message', 'Hello');
    expect(form.el.querySelector('.counter')?.textContent.trim()).toBe(
      CONTACT_TEXTS.counter(5, FIELD_LIMITS.message),
    );
  });

  describe('screen reader announcement', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    /**
     * Fake timers from the very start, so the debounce never holds a real timer. They also tick
     * along with real time, which rendering needs; the pause itself is skipped instantly.
     */
    async function renderWithFakeTimers(): Promise<Rendered> {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      return render();
    }

    const announced = (form: Rendered) =>
      form.el.querySelector('[aria-live="polite"]')?.textContent.trim();

    /** Types without waiting, as a fast typist would: only the pause is simulated. */
    async function typeFast(form: Rendered, length: number): Promise<void> {
      const box = form.control('message');
      box.value = 'a'.repeat(length);
      box.dispatchEvent(new Event('input'));
      await vi.advanceTimersByTimeAsync(50);
    }

    async function pause(): Promise<void> {
      await vi.advanceTimersByTimeAsync(ANNOUNCE_AFTER_PAUSE_MS);
    }

    it.each([
      [FIELD_LIMITS.message - 101, ''],
      [FIELD_LIMITS.message - 100, CONTACT_TEXTS.counterRemaining(100)],
      [FIELD_LIMITS.message - 1, '1 character left'],
      [FIELD_LIMITS.message, CONTACT_TEXTS.counterAtLimit],
    ])('after a pause at %i characters, says "%s"', async (length, text) => {
      const form = await renderWithFakeTimers();
      await typeFast(form, length);
      await pause();
      expect(announced(form)).toBe(text);
    });

    it('stays silent while typing continues, so speech is not cut off', async () => {
      const form = await renderWithFakeTimers();
      for (const length of [950, 960, 970, 980]) {
        await typeFast(form, length); // each keystroke well inside the pause
      }
      expect(announced(form)).toBe('');
      await pause();
      expect(announced(form)).toBe(CONTACT_TEXTS.counterRemaining(20));
    });

    it('announces a new count at every pause, so a missed one is repeated', async () => {
      const form = await renderWithFakeTimers();
      await typeFast(form, 960);
      await pause();
      expect(announced(form)).toBe(CONTACT_TEXTS.counterRemaining(40));
      await typeFast(form, 990);
      await pause();
      expect(announced(form)).toBe(CONTACT_TEXTS.counterRemaining(10));
    });
  });
});

/**
 * whenStable() doesn't wait for the form's own submit() promise, so let that promise chain run
 * (one macrotask) before waiting for rendering.
 */
async function afterResponse(form: Rendered): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await form.settle();
}

describe('ContactForm: sending (R6, R7)', () => {
  const http = () => TestBed.inject(HttpTestingController);

  /** Fill in, submit, and return the pending request. */
  async function submitValid(form: Rendered) {
    await fillValid(form);
    await form.submit();
    return http().expectOne(API_URL);
  }

  /** Answer the pending request and let the form settle. */
  async function answer(
    form: Rendered,
    req: ReturnType<HttpTestingController['expectOne']>,
    body: string,
    status = 200,
  ): Promise<void> {
    req.flush(body, { status, statusText: String(status) });
    await afterResponse(form);
  }

  const alertText = (form: Rendered) => form.el.querySelector('.alert-region')?.textContent.trim();

  it('POSTs the canonicalised values with exactly the six fields', async () => {
    const form = await render();
    await form.type('message', '  Hello\r\nthere  ');
    const req = await submitValid(form);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      firstName: 'Matti',
      lastName: 'Meikäläinen',
      city: 'Helsinki',
      postalCode: '00100',
      email: 'matti@example.com',
      message: 'Hello\nthere',
    });
    await answer(form, req, 'ok');
  });

  it('shows "Sending…" and marks the button busy while waiting, without disabling it', async () => {
    const form = await render();
    const req = await submitValid(form);
    const button = form.el.querySelector('button[type="submit"]');

    expect(button?.textContent.trim()).toBe(CONTACT_TEXTS.sending);
    expect(button?.getAttribute('aria-disabled')).toBe('true');
    expect(button?.hasAttribute('disabled')).toBe(false);

    await answer(form, req, 'ok');
    expect(button?.textContent.trim()).toBe(CONTACT_TEXTS.submit);
    expect(button?.hasAttribute('aria-disabled')).toBe(false);
  });

  it('sends only once when Send is pressed again while waiting', async () => {
    const form = await render();
    const req = await submitValid(form);
    await form.submit();

    http().expectNone(API_URL); // the second submit was ignored
    await answer(form, req, 'ok');
  });

  it('on success (even a 200 text/plain reply) shows the confirmation, focuses it, empties the form', async () => {
    const form = await render();
    const req = await submitValid(form);
    await answer(form, req, 'Hey ya! Great to see you here.');

    const panel = form.el.querySelector<HTMLElement>('.success');
    expect(panel?.textContent).toContain(CONTACT_TEXTS.success.title);
    expect(document.activeElement).toBe(panel);
    expect(form.control('firstName').value).toBe('');
    expect(form.el.querySelector('[aria-invalid]')).toBeNull(); // reset, not "required" errors
    expect(alertText(form)).toBe('');
  });

  it('shows server field errors on the fields and in the summary, and focuses the summary', async () => {
    const form = await render();
    const req = await submitValid(form);
    await answer(form, req, '{"errors":{"email":"This address is not accepted"}}', 422);

    expect(form.errorText('email')).toBe('This address is not accepted');
    expect(form.control('email').getAttribute('aria-invalid')).toBe('true');
    expect(summaryLinks(form)).toEqual([['#email', 'This address is not accepted']]);
    expect(document.activeElement).toBe(form.el.querySelector('.error-summary'));
    expect(alertText(form)).toBe('');
  });

  it('removes the summary when a valid form is sent', async () => {
    const form = await render();
    await form.submit();
    expect(summaryLinks(form)).toHaveLength(REQUIRED.length);

    await submitValid(form);
    expect(form.el.querySelector('.error-summary')).toBeNull();
  });

  it('clears a server field error once the user edits the field, so they can send again', async () => {
    const form = await render();
    const req = await submitValid(form);
    await answer(form, req, '{"errors":{"email":"This address is not accepted"}}', 422);

    await form.type('email', 'other@example.com');
    expect(form.errorText('email')).toBeUndefined();

    await form.submit();
    await answer(form, http().expectOne(API_URL), 'ok');
    expect(form.el.querySelector('.success')).not.toBeNull();
  });

  it('keeps what the user typed after a failure', async () => {
    const form = await render();
    const req = await submitValid(form);
    await answer(form, req, 'Server error', 500);
    expect(form.control('firstName').value).toBe('Matti');
  });

  it.each([
    [400, 'Bad request', CONTACT_TEXTS.alerts.rejected],
    [422, '{"message":"no field errors"}', CONTACT_TEXTS.alerts.rejected],
    [429, 'Too many', CONTACT_TEXTS.alerts.rateLimited],
    [500, 'Server error', CONTACT_TEXTS.alerts.server],
    [503, 'Unavailable', CONTACT_TEXTS.alerts.server],
    [404, 'Not found', CONTACT_TEXTS.alerts.unexpected],
  ])('on %i shows the alert "%s" and keeps focus on Send', async (status, body, text) => {
    const form = await render();
    const req = await submitValid(form);
    const button = form.el.querySelector<HTMLButtonElement>('button[type="submit"]');
    button?.focus();
    await answer(form, req, body, status);

    expect(alertText(form)).toBe(text);
    expect(document.activeElement).toBe(button);
    expect(form.el.querySelector('.success')).toBeNull();
  });

  it('on a network failure shows the connection alert', async () => {
    const form = await render();
    const req = await submitValid(form);
    req.error(new ProgressEvent('error'), { status: 0 });
    await afterResponse(form);
    expect(alertText(form)).toBe(CONTACT_TEXTS.alerts.network);
  });

  it('clears the alert when the user tries again, and shows success if that works', async () => {
    const form = await render();
    await answer(form, await submitValid(form), 'Server error', 500);
    expect(alertText(form)).toBe(CONTACT_TEXTS.alerts.server);

    await form.submit();
    expect(alertText(form)).toBe('');
    await answer(form, http().expectOne(API_URL), 'ok');
    expect(form.el.querySelector('.success')).not.toBeNull();
  });
});
