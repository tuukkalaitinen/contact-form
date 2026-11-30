import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LabeledField } from './labeled-field';

@Component({
  imports: [LabeledField],
  template: `
    <app-labeled-field
      controlId="city"
      label="City"
      [hint]="hint()"
      [error]="error()"
      [optionalText]="optionalText()"
    >
      <input id="city" />
    </app-labeled-field>
  `,
})
class Host {
  readonly hint = signal<string | undefined>(undefined);
  readonly error = signal<string | undefined>(undefined);
  readonly optionalText = signal<string | undefined>(undefined);
}

async function render(setup: (host: Host) => void = () => undefined): Promise<HTMLElement> {
  const fixture = TestBed.createComponent(Host);
  setup(fixture.componentInstance);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('LabeledField', () => {
  it('labels the projected control', async () => {
    const el = await render();
    const label = el.querySelector('label');
    expect(label?.htmlFor).toBe('city');
    expect(label?.textContent.trim()).toBe('City');
    expect(el.querySelector('input#city')).not.toBeNull();
  });

  it('shows no hint, error or Optional marker unless given', async () => {
    const el = await render();
    expect(el.querySelector('.hint, .error, .optional')).toBeNull();
  });

  it('puts the Optional marker inside the label, so it is part of the accessible name', async () => {
    const el = await render((host) => {
      host.optionalText.set('Optional');
    });
    expect(el.querySelector('label .optional')?.textContent).toBe('Optional');
  });

  it('gives the hint and the error the ids the control points to', async () => {
    const el = await render((host) => {
      host.hint.set('Where you live');
      host.error.set('Enter your city');
    });
    expect(el.querySelector('#city-hint')?.textContent).toBe('Where you live');
    expect(el.querySelector('#city-error')?.textContent.trim()).toBe('Enter your city');
  });

  it('hides the error icon from assistive technology', async () => {
    const el = await render((host) => {
      host.error.set('Enter your city');
    });
    expect(el.querySelector('.error svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});
