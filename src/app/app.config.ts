import { provideHttpClient } from '@angular/common/http';
import { type ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { environment } from '../environments/environment';
import { provideContactForm } from './features/contact/feature';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(), // fetch is the default backend since Angular 22
    provideContactForm({ apiUrl: environment.contactApiUrl }),
  ],
};
