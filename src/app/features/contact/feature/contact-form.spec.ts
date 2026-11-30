import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { CONTACT_TEXTS, FIELD_LIMITS } from '../util';
import { ContactForm } from './contact-form';

const t = CONTACT_TEXTS.fields;

type Control = HTMLInputElement | HTMLTextAreaElement;

interface Rendered {
  el: HTMLElement;
  control: (id: string) => Control;
  type: (id: string, value: string) => Promise<void>;
  blur: (id: string) => Promise<void>;
  submit: () => Promise<void>;
  errorText: (id: string) => string | undefined;
}

async function render(): Promise<Rendered> {
  const fixture = TestBed.createComponent(ContactForm);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  document.body.appendChild(el); // focus() only works on attached elements

  const control = (id: string): Control => {
    const found = el.querySelector<Control>(`#${id}`);
    if (!found) throw new Error(`No control #${id}`);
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
  };
}

const REQUIRED = ['firstName', 'lastName', 'city', 'postalCode', 'email'] as const;

async function fillValid(form: Rendered): Promise<void> {
  await form.type('firstName', 'Matti');
  await form.type('lastName', 'Meikäläinen');
  await form.type('city', 'Helsinki');
  await form.type('postalCode', '00100');
  await form.type('email', 'matti@example.com');
}

afterEach(() => {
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
    ['firstName', t.firstName.label, 'given-name', 'text'],
    ['lastName', t.lastName.label, 'family-name', 'text'],
    ['city', t.city.label, 'address-level2', 'text'],
    ['postalCode', t.postalCode.label, 'postal-code', 'text'],
    ['email', t.email.label, 'email', 'email'],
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
    expect(form.el.querySelector('label[for="message"]')?.textContent).toContain(t.message.label);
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

  it('shows the error after the user leaves the field, linked to the control', async () => {
    const form = await render();
    await form.type('postalCode', '0010');
    await form.blur('postalCode');

    const input = form.control('postalCode');
    expect(form.errorText('postalCode')).toBe(t.postalCode.pattern);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('postalCode-hint postalCode-error');
  });

  it('removes the error once the value is fixed', async () => {
    const form = await render();
    await form.type('postalCode', '0010');
    await form.blur('postalCode');
    await form.type('postalCode', '00100');

    expect(form.errorText('postalCode')).toBeUndefined();
    expect(form.control('postalCode').hasAttribute('aria-invalid')).toBe(false);
  });

  it.each([
    ['firstName', '', t.firstName.required],
    ['firstName', 'Matti1', t.firstName.pattern],
    ['lastName', '', t.lastName.required],
    ['city', 'Helsinki 2', t.city.pattern],
    ['email', 'a@b', t.email.pattern],
    ['message', '<script>', t.message.forbidden],
  ])('shows one message for %s = %j: "%s"', async (id, value, message) => {
    const form = await render();
    await form.type(id, value);
    await form.blur(id);
    expect(form.errorText(id)).toBe(message);
    expect(form.el.querySelectorAll(`#${id}-error`)).toHaveLength(1);
  });

  it('accepts names with spaces around them (they are trimmed before checking)', async () => {
    const form = await render();
    await form.type('firstName', '  Matti ');
    await form.blur('firstName');
    expect(form.errorText('firstName')).toBeUndefined();
  });
});

describe('ContactForm: submitting', () => {
  it('shows every required error and focuses the first invalid field', async () => {
    const form = await render();
    await form.submit();

    for (const id of REQUIRED) {
      expect(form.control(id).getAttribute('aria-invalid')).toBe('true');
    }
    expect(form.errorText('message')).toBeUndefined();
    expect(document.activeElement).toBe(form.control('firstName'));
  });

  it('focuses the first invalid field in form order, not the first field', async () => {
    const form = await render();
    await fillValid(form);
    await form.type('postalCode', '123');
    await form.type('email', 'not-an-email');
    await form.submit();

    expect(document.activeElement).toBe(form.control('postalCode'));
    expect(form.errorText('postalCode')).toBe(t.postalCode.pattern);
    expect(form.errorText('email')).toBe(t.email.pattern);
  });

  it('shows no errors and keeps focus where it was when the form is valid', async () => {
    const form = await render();
    await fillValid(form);
    await form.submit();

    expect(form.el.querySelector('[id$="-error"]')).toBeNull();
    expect(document.activeElement).toBe(document.body);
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

  it.each([
    [FIELD_LIMITS.message - 101, ''],
    [FIELD_LIMITS.message - 100, CONTACT_TEXTS.counterNearLimit],
    [FIELD_LIMITS.message - 1, CONTACT_TEXTS.counterNearLimit],
    [FIELD_LIMITS.message, CONTACT_TEXTS.counterAtLimit],
  ])('announces politely only near the limit (%i characters)', async (length, text) => {
    const form = await render();
    await form.type('message', 'a'.repeat(length));
    const live = form.el.querySelector('[aria-live="polite"]');
    expect(live?.textContent.trim()).toBe(text);
  });
});
