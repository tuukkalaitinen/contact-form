# Contact form — UI developer pre-assignment

An accessible, responsive contact form in **Angular 22**: six fields, allowlist validation, submission
to the given endpoint with error handling, and tests for each requirement.

|                  Desktop, empty                   |               Desktop, after an invalid submit               |
| :-----------------------------------------------: | :----------------------------------------------------------: |
| ![Empty form](docs/screenshots/desktop-empty.png) | ![Errors on the fields](docs/screenshots/desktop-errors.png) |

|                  Phone (360 px), errors                  |                 Phone, sent                  |
| :------------------------------------------------------: | :------------------------------------------: |
| ![Errors on a phone](docs/screenshots/mobile-errors.png) | ![Sent](docs/screenshots/mobile-success.png) |

## Run it

Node 22 and npm 10.

```bash
npm ci
npm start                 # http://localhost:4200
npm run verify            # every automated check, see below
```

First run of the browser tests: `npx playwright install chromium` (on a fresh Linux machine,
`npx playwright install --with-deps chromium`).

| Script                  | What it does                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `npm run check`         | Prettier, ESLint, Stylelint, colour contrast, typecheck of tests and configs, knip, unit tests with coverage, production build |
| `npm run e2e`           | Playwright in Chromium: user flows, axe scans in every state, reflow, target size                                              |
| `npm run a11y:lh`       | Production build + Lighthouse CI, accessibility category must score 100                                                        |
| `npm run test:mutation` | Stryker mutation testing of the validation and error-mapping logic                                                             |
| `npm run verify`        | All four of the above                                                                                                          |
| `npm run screenshots`   | Regenerates the screenshots above from a fresh dev server (fake data; nothing is sent)                                         |

Reports are written inside the project folder (all git-ignored): unit-test coverage in
`coverage/contact-form/index.html`, mutation testing in `reports/mutation/index.html`, Playwright in
`playwright-report/` (`npx playwright show-report`) and Lighthouse in `.lighthouseci/`.

Git hooks: lint-staged on commit, commitlint (Conventional Commits) on the message, `npm run e2e`
before push. CI (`.github/workflows/ci.yml`) runs `check` in one job and the browser tests plus
Lighthouse in another.

## The assignment, requirement by requirement

| Requirement                                                          | How it's met                                                                                                         | Proven by                                                         |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Inputs for first name, last name, city, postal code, email, textarea | `ContactForm` with Signal Forms. The textarea is labelled "Message" (see [Assumptions](#assumptions))                | unit + e2e                                                        |
| Only the textarea optional                                           | `required()` on five fields sets the `required` attribute; the textarea's label says "Optional"                      | unit (each field), e2e by accessible name                         |
| All inputs accessible                                                | Real labels, `autocomplete`, `aria-invalid`, `aria-describedby` (hint, then error), an error summary that gets focus | ESLint template a11y rules, axe in 5 states, Lighthouse 100       |
| Validation so no unrequired data is added                            | Allowlist patterns, length limits, canonicalisation, unknown keys stripped ([Validation](#validation-and-security))  | 155 pure unit tests, mutation score 100 %                         |
| Styles: nice and accessible                                          | Clean card layout; design tokens with measured contrast                                                              | `npm run lint:contrast` (17 pairs), axe colour-contrast           |
| Send the form data to the endpoint                                   | `HttpClient` POST of JSON; URL passed in with `provideContactForm({ apiUrl })`                                       | unit (`HttpTestingController`), e2e (`page.route`), one real send |
| Error handling for the submit                                        | Server field errors, 400/422, 429, 5xx, network, timeout, unexpected ([Submitting](#submitting-and-error-handling))  | unit per status, e2e per kind                                     |
| Tests for the key requirements                                       | 229 unit tests, 16 Playwright tests, Lighthouse CI, Stryker                                                          | `npm run verify`                                                  |

## Assumptions

Asked on 30.11. and confirmed by the company on 1.12. All UI text lives in
`src/app/features/contact/util/contact-texts.ts`, so a change would be small.

1. **The sixth field is "Message".** The brief calls it "Textarea", which names the input type, not its
   purpose (WCAG 2.4.6 asks for labels that describe purpose). That makes this a contact form, so the
   page title and `h1` are "Contact us".
2. **English** UI.
3. **JSON keys** `firstName`, `lastName`, `city`, `postalCode`, `email`, `message`.
4. **Finnish postal codes**: exactly five digits.
5. **Errors are decided by the HTTP status.** The endpoint has no documented error format, so a
   response body is only used when it happens to contain readable field errors.

## The endpoint

`https://formsubmituiassignment.free.beeceptor.com/` was probed on 30.11. with fake data. Every
request (GET, POST with an empty body, valid data, invalid data, the brief's field names) gets
`200 text/plain`: Beeceptor's default _"nothing is configured for this request path"_. No rules, so no
error format, field names or limits to follow. CORS works (preflight `204`,
`access-control-allow-origin: *`). The code follows from that:

- **The response is read as text.** With Angular's default JSON parsing, that `200 text/plain` reply
  would fail to parse and a successful submit would show as an error. Any 2xx is success.
- **Errors are handled by status first.** A JSON error body is parsed only if one arrives, in any of
  four common shapes (`{ errors: { email: "…" } }`, lists of messages, `fieldErrors`,
  `[{ field, message }]`).
- **Tests never call the real endpoint.** Its console is public and the free tier has a small daily
  quota. A Playwright fixture aborts any unmocked request to Beeceptor and fails the test.
- One real submission from the app (30.11., fake data) returned `200` and showed the confirmation.

## Validation and security

**Allowlist, not blocklist.** Each field says what a valid value looks like, and anything else is
rejected:

| Field            | Allowed                                                                                                                  | Max  | Example message                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------ | ---- | ----------------------------------------------------------------------------- |
| First, last name | Letters in any language, combining marks, spaces, hyphens, `'` and `’`; starts with a letter                             | 50   | First name can contain only letters, spaces, hyphens and apostrophes          |
| City             | As names, plus `.` (St. Petersburg)                                                                                      | 85   | City can contain only letters, spaces, hyphens, apostrophes and full stops    |
| Postal code      | Exactly 5 ASCII digits. A text input with `inputmode="numeric"`: `type=number` would drop the zeros of 00100             | 5    | Postal code must be 5 digits, for example 00100                               |
| Email            | One `@`, no spaces or angle brackets, a top-level domain of 2+ letters (Angular's `email` validator accepts `a@b`)       | 254  | Enter an email address like name@example.com                                  |
| Message          | Anything except `<` `>`, control characters other than newline and tab, and Unicode bidi overrides (`evil\u202Etxt.exe`) | 1000 | Message cannot contain the characters < or >, or invisible control characters |

- **Canonicalised before checking and sending**: Unicode NFC, whitespace collapsed and trimmed (the
  message keeps its line breaks). `"  Matti "` is valid and sent as `"Matti"`.
- **Only the six fields are ever sent.** The request body is the output of
  `contactRequestSchema.safeParse(value)` (in `toContactRequest`), and Zod drops unknown keys.
- **The field keeps what the user typed.** Validation and sending use a canonicalised copy; the
  form's model is never rewritten, so typing isn't fought (a space typed before "York" stays).
- **No ReDoS.** Every pattern is one character class repeated once, so matching time is linear.
- **Errors appear when Send is pressed**, not when a field loses focus, and then update as the user
  fixes them. Changing the field just left, while focus was already on the next one, made NVDA
  sometimes read the previous field's hint again (found in manual testing).
- **An error summary** (the GOV.UK Design System pattern) lists every problem at the top after an
  invalid Send or a server rejection, in the same words as next to each field, and takes focus.
  Each item links to its field. It stays unchanged until the next Send, so it doesn't shift while
  the user types.
- **One owner per check**: `required()` from Signal Forms owns "required"; the Zod schema owns format
  and length. No field ever shows two messages for one problem.
- **`maxlength` attributes** stop typing past the limit; Zod still checks pasted or scripted values.
- **The server's error body is untrusted input**: parsed with Zod, unknown fields ignored, messages
  cut to 200 characters, shown as text (Angular escapes it).

**Trade-off worth discussing:** banning `<` and `>` in the message also rejects a harmless "<3". The
alternative is to allow them and rely on output encoding wherever the message is shown.

**What the server must still do:** validate with the same rules (client checks are UX, not security),
rate-limit, and filter spam. A honeypot field was left out: it's a spam measure that costs
accessibility, and spam wasn't in the brief.

## Submitting and error handling

| Outcome                                                                              | What the user gets                                                                                                                              |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Invalid on the client                                                                | No request. An error summary listing every problem, as links to the fields, takes focus; each field shows its error too                         |
| 400/422 with readable field errors                                                   | Errors in the error summary, which takes focus, and on those fields. Editing a field clears its error; the summary stays until the next Send    |
| 400/422 without field errors, 429, 5xx, network failure, 10 s timeout, anything else | A specific message in the `role="alert"` region; focus stays on Send; input kept                                                                |
| 2xx (any body)                                                                       | "Thank you!" panel, which receives focus; the form empties                                                                                      |
| A second click while sending                                                         | Ignored (Signal Forms never runs `submit()` twice at once). The button shows "Sending…" with `aria-disabled`, not `disabled`, so it keeps focus |

Why focus stays on Send after a non-field failure: the alert is announced once and retrying is one key
away. Moving focus into an alert often makes screen readers read it twice; NVDA did exactly that with
the error summary while it still had `role="alert"` inside it. Each box now uses one way of being
announced: the summary gets focus, the alert box has the role.

## Accessibility: WCAG 2.2 AA

**Why 2.2 AA.** Finland's Act on the Provision of Digital Services (_laki digitaalisten palvelujen
tarjoamisesta_ 306/2019, § 3 point 6) covers the public-facing digital services of credit institutions
and insurance companies. It points to the harmonised standard EN 301 549, which currently includes
WCAG 2.1 AA; its next version moves the web baseline to WCAG 2.2. The law refers to whichever version
is cited, so 2.2 AA is the target to build for now.

| Criterion                                              | Implementation                                                                                                 | Proven by                                  |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| 1.3.1, 4.1.2 Info and relationships; name, role, value | `<label for>`, the `h1` names the form, `aria-describedby` to hint and error, `aria-invalid`                   | axe, unit, e2e by accessible name          |
| 1.3.5 Identify input purpose                           | `autocomplete`: given-name, family-name, address-level2, postal-code, email                                    | unit                                       |
| 1.4.1 Use of colour                                    | Errors are text plus an icon, not colour alone                                                                 | screenshots, axe                           |
| 1.4.3 Contrast (text)                                  | All text pairs 5.9:1 or more (table below)                                                                     | `lint:contrast`, axe                       |
| 1.4.4 Resize text                                      | All sizes in `rem`; `clamp()` always has a `rem` term; grid columns and inputs may shrink, and long words wrap | e2e: 200 % text at 320 px, nothing clipped |
| 1.4.10 Reflow                                          | No horizontal scrolling at 320 px, even with a 252-character email address                                     | e2e                                        |
| 1.4.11 Non-text contrast                               | Input border 4.6:1 (the reference design's grey is 3.4:1), focus ring 13.9:1                                   | `lint:contrast`                            |
| 1.4.12 Text spacing                                    | No fixed heights on text                                                                                       | e2e injects WCAG's spacing overrides       |
| 2.1.1 Keyboard                                         | Native elements only, logical tab order, Enter submits                                                         | e2e: fill and send by keyboard only        |
| 2.4.2 Page titled                                      | `<title>` set from the same string as the `h1`                                                                 | unit, e2e                                  |
| 2.4.6 Headings and labels                              | One `h1`; labels describe purpose (hence "Message", not "Textarea")                                            | review                                     |
| 2.4.7 Focus visible                                    | One `:focus-visible` outline, kept in forced-colors mode                                                       | screenshots                                |
| 2.4.11 Focus not obscured (new in 2.2)                 | No sticky header; `scroll-padding` reserved in case one is added                                               | e2e at 320 × 480                           |
| 2.5.8 Target size (new in 2.2)                         | Controls and button about 48 px tall                                                                           | e2e measures every target                  |
| 3.1.1 Language of page                                 | `<html lang="en">`                                                                                             | Lighthouse                                 |
| 3.3.1 Error identification                             | Text error per field, and an error summary that takes focus and links to each field                            | unit, e2e                                  |
| 3.3.2 Labels or instructions                           | Visible labels, format hints, "All fields are required unless marked optional"                                 | unit                                       |
| 3.3.3 Error suggestion                                 | Every message says how to fix it                                                                               | unit asserts the exact texts               |
| 4.1.3 Status messages                                  | Persistent `role="alert"`; counter speaks in the last 100 characters, when typing pauses                       | unit                                       |

Beyond AA: `prefers-reduced-motion`, `forced-colors` (Windows High Contrast) and `color-scheme`.

### Contrast (from `npm run lint:contrast`)

| Pair                                   | Ratio           | Minimum |
| -------------------------------------- | --------------- | ------- |
| Body text on white                     | 17.4:1          | 4.5:1   |
| Card title on navy                     | 18.1:1          | 4.5:1   |
| Hints, "Optional" on white             | 7.1:1           | 4.5:1   |
| Button label on blue                   | 13.9:1          | 4.5:1   |
| Field error text on white              | 7.3:1           | 4.5:1   |
| Alert text on its background           | 6.4:1           | 4.5:1   |
| Success text on its background         | 5.9:1           | 4.5:1   |
| Input border on white                  | 4.6:1           | 3:1     |
| Focus ring on white / on the page grey | 13.9:1 / 12.5:1 | 3:1     |

The script checks 17 pairs in all and fails the build on any miss.

**Typeface.** [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/), designed by
the Braille Institute for low-vision readers: look-alike characters are made different (0 and O,
1, I and l), which matters most where people type codes and email addresses. It is self-hosted from
npm (`@fontsource-variable`, SIL Open Font License), so no font requests go to a third party, and
the system font shows until it has loaded. Its lowercase letters are short, so text sizes are about
6 % larger than with a system font.

### How it's tested

1. **ESLint** (as you type): angular-eslint's template accessibility rules.
2. **Playwright + axe** (real Chromium) with the WCAG 2.0–2.2 A/AA tags, in five states: empty, client
   errors, server field error, server error alert, and sent. Locators use
   `getByRole(…, { name })`, so a broken label fails the test.
3. **Lighthouse CI**: accessibility 100 on the production build. It only sees the first page load and
   checks a subset of axe's rules, so axe is the real gate.
4. **Manual**, because no tool can tell whether a message makes sense:

   - [x] NVDA + Chrome (1.12.), keyboard only: each field is read as e.g. "First name, edit,
         required"
   - [x] An invalid submit focuses the error summary, which is read once (2.12.); its links move to the fields
   - [x] A server error alert is announced once; the confirmation is read when it gets focus
         (against a local mock of the endpoint, so no test traffic reached the real one)
   - [x] 200 % and 400 % browser zoom (1.12.): nothing cut off, no horizontal scrolling
   - [x] NVDA + Chrome (1.12.), message counter: at normal typing speed the "near the limit"
         announcement was cut off by NVDA's keystroke echo; fixed by announcing the remaining count
         once typing pauses, and covered by new tests.
   - [x] One real phone, Android Chrome (30.11.): keyboards, autofill, pinch zoom, tap targets,
         portrait and landscape. With text scaling at 200 % the email hint and input were cut off at
         the card's edge; fixed (shrinkable grid columns, `overflow-wrap`) and covered by a new test.

## Responsive without viewport media queries

- **Container queries.** The card body is a size container; with room for two columns
  (`@container (inline-size >= 32rem)`), first/last name and city/postal code sit side by side. The
  form responds to its own width, not the window's.
- **Subgrid.** Fields side by side share their label, hint, input and error rows, so the inputs line
  up even when only one of them has a hint or an error.
- **Fluid sizes** with `clamp()` and `min()`; logical properties throughout.
- `min-inline-size: 0` on grid items and `overflow-wrap: anywhere` on errors, so long values never
  push the layout sideways.
- The only `@media` queries are user preferences (`prefers-reduced-motion`, `forced-colors`). They
  describe the user, not the viewport.

## Architecture and code quality

```text
src/app/
  app.ts, app.config.ts               page shell; provideContactForm({ apiUrl })
  features/contact/
    feature/  ContactForm             form state, submit, focus handling; provideContactForm()
    ui/       LabeledField            label, hint, error, Optional marker (presentational)
    data/     ContactApi, Zod schemas, request mapping, error parsing, outcome mapping
    util/     patterns, limits, canonicalisation, all UI texts
src/styles/   tokens.css (the only raw colours), base.css
```

- **Sheriff** enforces the layers in ESLint: `feature` → `ui`, `data`, `util`; `data` → `util`; no deep
  imports past a folder's `index.ts`. It's this project's ArchUnit, but it runs as you type.
- **Angular style guide naming**, enforced by `eslint-plugin-check-file`: `contact-form.ts` holds
  `ContactForm`, with no `.component`, `.service` or `.page` suffixes.
- **Modern Angular only**: standalone, signals, `inject()`, OnPush, built-in control flow, Signal
  Forms (public API in v22; the rules banning experimental and developer-preview APIs stay on).
- **TypeScript** strict, plus `noUncheckedIndexedAccess` and strict templates.
- **Stylelint**: design tokens only (no raw colours in components), no `!important`, no `::ng-deep`,
  `rem` spacing.
- **knip**: no unused files, exports or dependencies.

### Why these choices

- **Signal Forms over Reactive Forms**: the current Angular direction, less code, built-in
  submission state and server-error mapping. Reactive Forms would work the same way.
- **Zod at the boundary**: one schema validates the form (through Signal Forms'
  `validateStandardSchema`), canonicalises and strips the request, and a second one parses the server's
  untrusted error body.
- **Mutation testing**: coverage shows which lines ran; Stryker shows whether the tests would notice a
  bug. It mutates the validation and error-mapping code (`{5}` → `{4}`, a dropped `trim()`, a flipped
  condition): 100 %, no surviving mutants. Components are left out because `ng test` sets Vitest up
  inside the Angular builder, which Stryker's runner can't use; the component tests cover them.

## Built with AI assistance

An AI coding assistant helped with scaffolding, tests and review. Every decision in this README
was discussed, checked and accepted by me, and I can explain every line of the code.
