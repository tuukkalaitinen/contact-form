import { InjectionToken } from '@angular/core';

/**
 * Where the form is sent. Provided by the app root through provideContactForm(), so this feature
 * never imports the app's environment file (Sheriff: features don't depend on the root).
 */
export const CONTACT_API_URL = new InjectionToken<string>('CONTACT_API_URL');
