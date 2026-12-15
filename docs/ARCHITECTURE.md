# Architecture

## Layers

```
app  →  components  →  server  →  domain
                      mock-api  →  domain
```

Dependencies point one way. `domain` imports nothing from the others. The app reaches the bank only through `src/server`, over HTTP; `mock-api` is a separate process that shares nothing with the app but the domain rules.

| Folder                     | Role                                                                                           | May import                                                           |
| -------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `src/domain`               | Types and business rules as pure functions                                                     | nothing outside `domain`                                             |
| `mock-api`                 | The bank: accounts in memory, one HTTP route per operation, the domain rules applied to writes | `domain`                                                             |
| `src/server`               | `bankApi.ts`, the server-only client of the API; `actions.ts`, the Server Actions              | `domain`                                                             |
| `src/components/<feature>` | Interface of a feature (`accounts`, `transfer`, `dashboard`, `layout`), shared `form` and `ui` | `domain`, `server/actions`, `providers`, `hooks`, `routes`, `format` |
| `src/app`                  | Routes: metadata, the reads a page needs, one feature component                                | `components`, `server`, `domain`, `routes`                           |
| `src/providers`            | Theme, Emotion cache and snackbar context                                                      | —                                                                    |
| `src/routes.ts`            | Every URL and page title of the app                                                            | —                                                                    |
| `src/format.ts`            | How amounts and dates read on screen (en-US)                                                   | `domain` types                                                       |
| `src/hooks`                | Hooks shared by several features                                                               | —                                                                    |
| `src/theme.ts`             | The MUI theme: two colour schemes, type                                                        | —                                                                    |

## The mock API

`mock-api/api.ts` is the bank, as a function from a request to a response: it holds the accounts in memory, starts from the demo data, and applies the rules of `src/domain` to every write. `mock-api/main.ts` only puts it behind Node's HTTP server. Keeping the two apart lets the tests call the API as a function, without a network.

| Route                  | Answer                                                                                         |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| `GET /accounts`        | Every account, with its history                                                                |
| `POST /accounts`       | 201 and the account · 409 the owner already has an account in this currency · 422 invalid      |
| `GET /accounts/:id`    | 200 · 404                                                                                      |
| `PUT /accounts/:id`    | 200 and the account · 404 · 409 · 422                                                          |
| `DELETE /accounts/:id` | 204 · 404 · 422 while it holds money                                                           |
| `POST /transfers`      | 204 · 404 unknown account · 422 refused by the rules                                           |
| `POST /reset`          | 204: back to the demo data; only with `MOCK_API_ALLOW_RESET=1`, which the end-to-end tests set |

A refusal carries its code from the domain (`{ "error": "insufficient-funds" }`); a body of the wrong shape is a 400, and one over 64 KB a 413. The API has no authentication, so it listens on `127.0.0.1` only, and refuses any request carrying an `Origin` header (403): a browser sets it, the app's server never does, so a web page open on this machine cannot use the API. Each request is handled synchronously from start to end, so two transfers never interleave.

The API trusts nothing it receives: a body is checked for its shape by a Zod schema (`isNewAccount`, `isTransferRequest`), then the rules decide, with a reason the form can show. The time and the ids it gives the rules come from the real clock and `crypto.randomUUID()`.

## Reading: Server Components

Every page of the bank is an async Server Component. It reads what it needs through `src/server/bankApi.ts` and passes it to a feature component as props:

```tsx
export default async function Page() {
  return <AccountsGrid accounts={await getAccounts()} />;
}
```

`bankApi.ts` starts with `import "server-only"`: importing it from a client component fails the build, so the API's address and the code that calls it never reach the browser. What the API answers is input from outside: every answer passes a Zod schema (`accountSchema`, which the `Account` type is inferred from, so the check and the type cannot drift; for a refusal, the enum of the codes the operation can return) before anything renders it, and an unexpected one is an error, not a value.

The dashboard is worked out on the server (`summarize`): the browser receives a few figures and the latest transfers, not every account with its history. The grid and the transfer form receive the accounts without their history (`withoutHistory`, typed `AccountSummary`): they list and pick accounts, and a history grows with every transfer. The account page and the history are Server Components themselves; `"use client"` is kept for what is interactive: the grid, the forms, the drawer, the colour switch; and for the dashboard, whose links are MUI components over Next's `Link`.

### Cache Components and streaming

`cacheComponents` is on. Data is never cached unless a function asks for it with `'use cache'`, and reading data that is not cached must happen inside a `<Suspense>` boundary, or the build fails. Every page of the bank has a `loading.tsx` beside it, so each route has a static shell, prerendered at build time (the frame, the drawer, the outline of a page), and the page streams into it once the API has answered. The boundary sits beside each page rather than in the `(bank)` layout, because a navigation re-renders only below the shared layout: a boundary there would never show when moving between pages.

The year of the copyright, part of the shell, comes from a `'use cache'` function with `cacheLife("hours")`: reading the clock in a component would freeze the build's year.

Balances are never cached: they change with every write, and a cached balance is a wrong balance.

## Writing: Server Actions

`src/server/actions.ts` holds the writes the browser can ask for: create, update and delete an account, transfer funds. A form calls one like a function; it runs on the server, forwards the request to the API, and on success calls `revalidatePath("/", "layout")`, so every page is rendered afresh, including those the browser has already prefetched.

A Server Action is a public endpoint that anyone can call with anything, so it does not trust its arguments either: it only forwards them, and the API checks them against the rules.

A refusal comes back as a `Result` the form handles (an owner's second account in one currency, insufficient funds). A failure to reach the API throws; the form catches it and keeps what was typed. Without an answer, nobody knows whether the change was made, so the messages promise nothing: changing an account again is safe (a second account of an owner in one currency is refused), but a transfer sent again could move the money twice, so the transfer form asks to check the balances first. The confirmation of a deletion stays open until the bank has answered.

## Domain

### Money is an integer number of cents

`Cents` is a `number` holding minor units: `150000` is 1,500.00. Sums and comparisons are exact, and rounding happens in exactly one place: `convert`. No amount or balance goes past `MAX_CENTS`. Formatting (`formatAmount`, `formatMoney` in `src/format.ts`) and parsing (`parseAmountInput`, `parsePastedAmount`) are the only places that know about decimals. Formatting sits outside the domain because it is display: a second language would change it, not the rules.

_Limit:_ every currency has two decimals. A real system would use per-currency exponents and `bigint` or a decimal library.

### One table of rates around a pivot

`UNITS_PER_USD` gives how many ten-thousandths of each currency a dollar buys. Any conversion is `amount × rate[to] ÷ rate[from]`, computed in integers (`bigint`) and rounded once, to the nearest cent unless the caller asks for up or down: a floating-point rate such as 0.91 ÷ 1.3 is 0.6999…, which would round an exact half cent down. A full matrix of pairwise rates can contradict itself (A→B→A not returning the original amount, beyond rounding); a pivot table cannot.

### Expected refusals are values, not exceptions

`createAccount`, `updateAccount` and `transferFunds` return `Result<Account[], Error>`. The error is a string union drawn from a list (`ACCOUNT_ERRORS`, `TRANSFER_ERRORS`), so a caller that forgets a case does not compile, and the app can check that a code the API sends is one it knows. Exceptions are kept for bugs and failures.

The interface validates first, for a good experience; the API validates again with the domain, because it is the authority. A transfer is checked in the form, then again when it executes, since the accounts may have changed in between.

### Time and ids are injected

Rules take a `Context { now, newId }`. The API supplies the real clock and `crypto.randomUUID()`; tests and the seed supply fixed values, so results are reproducible without mocking globals.

### Transfers

A transfer names an amount and the currency it is expressed in. Each side is converted to its own account currency and rounded to the cent: the paying side up, the receiving side down (`debitOf`, `creditOf`). Rounded to the nearest on both sides, small transfers back and forth would create money: 0.01 EUR is worth 1.19 US cents, and the payer would give 1. The remainder, under a cent, goes to no account; a real ledger would book it to the bank's own account. An amount worth less than a cent to either account is refused (`amount-too-small`).

Both accounts are replaced in a single new array, so there is no state where only one side moved. Each side gets a transaction with its amount in its own currency, the resulting balance and the other party's name, so the history stays readable after a rename or a deletion. A converted transfer also keeps the ordered amount and the rate applied: rates change, and each line must still be explained.

`quoteTransfer` decides whether a transfer can happen and what each side moves, without making it. `transferFunds` executes that quote, and the form asks for the same quote as the user types, so the two cannot disagree.

### Dashboard figures

`summarize` computes the dashboard from the accounts alone: totals and the amount transferred (what the paying accounts lost) converted to the reporting currency at today's rates, the split by currency, and the transfers read from their debit side, the only one per transfer. Nothing is stored for it, so it can never disagree with the accounts.

### Product rules

- One account per owner ID (nine digits) and currency, so the label "name · owner ID · currency" names a single account.
- No amount or balance goes past `MAX_CENTS`: a transfer that would take a balance beyond it, as a conversion into roubles can, is refused (`balance-too-large`).
- Names hold at most 50 characters and a transfer description 100. The forms say so as the user types; the domain refuses longer ones, since a Server Action can be called without the form.
- The currency of an account cannot change after creation: converting a balance silently would be a transfer in disguise.
- Editing a balance by hand is allowed, but it is recorded as a "Balance adjustment" transaction so the history explains every change since the account was opened. An edit carries the balance it was made from: left as it was, the balance stays what it is now, so a transfer made while the form was open is kept; changed, it is refused if money moved meanwhile (`balance-changed`), rather than typed over that move.
- Only an account that holds no money can be deleted (`balance-not-zero`): its money would otherwise vanish with it. The interface asks the same rule (`canClose`) before opening the confirmation.
- Names are stored without the spaces around them.

### Seed data

`seed.ts` lists 100 opening accounts and 60 transfers, then replays the transfers through `transferFunds`. Balances and histories are therefore consistent by construction, and a seed the rules would refuse fails at start-up and in `seed.test.ts`. The data deliberately includes awkward cases: accented and hyphenated names, owner IDs starting with zero, empty accounts, a one-cent and a very large balance.

## Interface

### Routing

Routes follow the App Router's folders, and every URL is built by `routes.ts`: `/dashboard`, `/accounts`, `/accounts/new`, `/accounts/[id]`, `/accounts/[id]/edit`, `/transfer` (with `?to=` to fill in the destination). The pages of the bank share the `(bank)` route group, whose layout frames them with `AppShell`; the entry page stands outside it. An unknown account calls `notFound()`, which renders `accounts/[id]/not-found.tsx` inside the frame; `app/error.tsx` catches a page that failed, most likely an API that did not answer, and its "Try again" calls `retry`, which fetches the page again.

### Forms

react-hook-form holds form state (uncontrolled, few re-renders); a Zod schema per form defines validation and the form's value type; the API checks request shapes with Zod too, so one library validates every boundary. `FormTextField`, `AmountField` and `AccountPicker` (in `components/form`) bind MUI inputs to a form field once, so forms read as a list of fields. A form cannot be sent twice: its button is disabled while the action runs.

`AmountField` works like an ATM keypad: digits enter from the right and the value is always a whole number of cents, so there is no decimal separator to mistype. A pasted amount is read as written ("12.5", "1,000", "1.234,56").

### Transfer flow

The form asks who pays whom before how much, so the source's balance shows before the amount is typed. `TransferForm` moves through `editing → reviewing → processing`. The review sums up what each account pays or receives, in its own currency, and the request validated there is the one that executes, sent from the confirmation click rather than an effect, which React may run twice. While the bank answers, a modal covers the form with the rocket animation, for one whole flight at least. A refusal (the money moved since the review) reopens the form with the reason; no answer within ten seconds reopens it asking to check the balances before trying again.

### Layout

`AppShell` frames every page: navigation drawer, app bar with a breadcrumb trail, content card, footer. The server cannot know the width of the screen, so the stylesheet lays the frame out, not a script, and the first paint is the right one: the drawer is expanded from `lg`, a rail of icons below, an overlay on a phone.

With Cache Components, a page left is kept and shown again as it was (React's `<Activity>`): the grid keeps its search. A form does not: a form left is a form abandoned, so `FreshOnReturn` draws it anew each time its page is hidden (the cleanup of a `useLayoutEffect` runs then). The return finds the data of the moment, never a stale review, an old balance or old errors.

### Theme and colour schemes

`src/theme.ts` defines a light and a dark scheme with MUI's CSS theme variables, so changing scheme restyles the page without rendering React again. `InitColorSchemeScript` sets the scheme before the first paint, so there is no flash of the wrong one. A component never writes a colour: it names a palette token (`background.chrome`, `success.main`).

### Design system

The theme is the source of truth for colour, type and component defaults; this section names what to build a screen from, not the values.

- `PageHeading`: the `h1` of a page, with the actions that act on the whole page on its line.
- `SectionTitle`: the heading of a section of a form or of the account page.
- `FormTextField`, `AmountField`, `AccountPicker`: every form field, bound to react-hook-form once.
- `LinkButton`: a button that navigates, usable from a server component.
- `ConfirmationDialog`: the confirmation of an action that cannot be undone.
- `PageSkeleton`: the outline of a page while it loads.

Rules: one primary action per area; page actions on the heading line, form actions under the last field, "Cancel" first.

### Accessibility

Semantic landmarks, one `h1` per page at the top of its content, real links for navigation, labelled icon buttons, `aria-current` on the active menu entry, focus on the first invalid field, and a theme contrast threshold of 4.5:1 in both colour schemes. With `prefers-reduced-motion`, the two decorative animations (splash, transfer) are skipped along with their delay. axe checks every page in the e2e suite, once per colour scheme.

## Testing strategy

- **Domain: unit tests**, exhaustive on rules and edge cases (rounding, overdraft to the cent, same account, unknown account).
- **Mock API: unit tests** of every route and status, calling the API as a function.
- **API client: unit tests** of what it accepts, what it refuses, and what it says when the API is down.
- **Components: behaviour tests** through roles and labels with user-event. A form under test goes through its Server Action and the API client to the mock API itself, in the test's process (`src/test/bankApi.ts`): only `fetch` is replaced, and only `next/navigation`, `next/cache` and `server-only` are mocked.
- **End-to-end: journeys** on a production build in Chromium, Firefox and WebKit, against their own instance of the mock API. Each test starts by putting the bank back to the demo data, so the tests run one at a time. The axe audit runs in Chromium.

Timers are faked where an animation delays an effect, so no test waits for a real delay. Dates are shown in UTC, so the server and the browser format them alike. Coverage has a threshold of 90% that fails the run.
