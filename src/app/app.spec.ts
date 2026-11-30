import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { provideContactForm } from './features/contact/feature';

describe('App', () => {
  it('renders the contact form inside the main landmark', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideContactForm({ apiUrl: 'https://api.test' })],
    });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const main = (fixture.nativeElement as HTMLElement).querySelector('main');
    expect(main?.querySelector('app-contact-form')).not.toBeNull();
  });
});
