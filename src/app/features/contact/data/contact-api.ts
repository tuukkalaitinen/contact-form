import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, type Observable, timeout } from 'rxjs';
import { CONTACT_API_URL } from './contact-api-url';
import type { ContactRequest } from './contact-schema';

/** Give up after this long; the user gets a "took too long" alert and can try again. */
export const SEND_TIMEOUT_MS = 10_000;

@Injectable({ providedIn: 'root' })
export class ContactApi {
  private readonly http = inject(HttpClient);
  private readonly url = inject(CONTACT_API_URL);

  /**
   * Sends the request. The response is read as text, not JSON: the endpoint answers
   * "200 text/plain", and with the default JSON parsing a successful send would surface as an
   * error ("Http failure during parsing"). Any 2xx is success; the body is not used.
   */
  send(request: ContactRequest): Observable<void> {
    return this.http.post(this.url, request, { responseType: 'text' }).pipe(
      timeout(SEND_TIMEOUT_MS),
      map(() => undefined),
    );
  }
}
