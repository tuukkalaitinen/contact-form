import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, TimeoutError } from 'rxjs';
import { ContactApi, SEND_TIMEOUT_MS } from './contact-api';
import { CONTACT_API_URL } from './contact-api-url';
import type { ContactRequest } from './contact-schema';

const URL = 'https://api.test/contact';

const request: ContactRequest = {
  firstName: 'Matti',
  lastName: 'Meikäläinen',
  city: 'Helsinki',
  postalCode: '00100',
  email: 'matti@example.com',
  message: '',
};

function setup(): { api: ContactApi; http: HttpTestingController } {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: CONTACT_API_URL, useValue: URL },
    ],
  });
  return { api: TestBed.inject(ContactApi), http: TestBed.inject(HttpTestingController) };
}

afterEach(() => {
  TestBed.inject(HttpTestingController).verify(); // no unexpected requests
  vi.useRealTimers();
});

describe('ContactApi', () => {
  it('POSTs the request as JSON to the configured URL', async () => {
    const { api, http } = setup();
    const sent = firstValueFrom(api.send(request), { defaultValue: undefined });

    const req = http.expectOne(URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(request);
    req.flush('ok');
    await expect(sent).resolves.toBeUndefined();
  });

  it('treats a 200 text/plain reply (what Beeceptor sends) as success', async () => {
    const { api, http } = setup();
    const sent = firstValueFrom(api.send(request), { defaultValue: undefined });

    const req = http.expectOne(URL);
    expect(req.request.responseType).toBe('text');
    req.flush('Hey ya! Great to see you here.', { headers: { 'content-type': 'text/plain' } });
    await expect(sent).resolves.toBeUndefined();
  });

  it('passes HTTP errors on with their status and text body', async () => {
    const { api, http } = setup();
    const sent = firstValueFrom(api.send(request), { defaultValue: undefined });

    http.expectOne(URL).flush('{"errors":{}}', { status: 422, statusText: 'Unprocessable' });
    await expect(sent).rejects.toMatchObject({ status: 422, error: '{"errors":{}}' });
  });

  it(`gives up after ${SEND_TIMEOUT_MS} ms`, async () => {
    vi.useFakeTimers();
    const { api, http } = setup();
    const sent = firstValueFrom(api.send(request), { defaultValue: undefined });
    const req = http.expectOne(URL);

    vi.advanceTimersByTime(SEND_TIMEOUT_MS - 1);
    expect(req.cancelled).toBe(false);
    vi.advanceTimersByTime(1);

    await expect(sent).rejects.toBeInstanceOf(TimeoutError);
    expect(req.cancelled).toBe(true);
  });
});
