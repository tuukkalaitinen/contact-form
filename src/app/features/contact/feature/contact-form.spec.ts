import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { CONTACT_TEXTS } from '../util';
import { ContactForm } from './contact-form';

async function render(): Promise<HTMLElement> {
  const fixture = TestBed.createComponent(ContactForm);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('ContactForm', () => {
  it('shows the title as the only h1', async () => {
    const el = await render();
    const headings = el.querySelectorAll('h1');
    expect(headings).toHaveLength(1);
    expect(headings[0]?.textContent.trim()).toBe(CONTACT_TEXTS.title);
  });

  it('sets the page title to the same text as the h1', async () => {
    await render();
    expect(TestBed.inject(Title).getTitle()).toBe(CONTACT_TEXTS.title);
  });

  it('names the form by the h1', async () => {
    const el = await render();
    const form = el.querySelector('form');
    const labelId = form?.getAttribute('aria-labelledby') ?? '';
    expect(el.querySelector(`#${labelId}`)?.tagName).toBe('H1');
  });

  it('tells the user that fields are required unless marked optional', async () => {
    const el = await render();
    expect(el.textContent).toContain(CONTACT_TEXTS.intro);
  });
});
