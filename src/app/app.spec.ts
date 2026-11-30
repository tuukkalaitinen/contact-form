import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('renders the contact form inside the main landmark', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const main = (fixture.nativeElement as HTMLElement).querySelector('main');
    expect(main?.querySelector('app-contact-form')).not.toBeNull();
  });
});
