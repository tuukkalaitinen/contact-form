import { type EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { CONTACT_API_URL } from '../data';

export interface ContactFormConfig {
  /** The endpoint the form posts to. */
  apiUrl: string;
}

/** Everything the contact feature needs from the app, in one call in app.config.ts. */
export function provideContactForm(config: ContactFormConfig): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: CONTACT_API_URL, useValue: config.apiUrl }]);
}
