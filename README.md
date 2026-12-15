# Spockeess Bank

A bank account management app: list, create, edit and delete accounts, and transfer money between them across currencies. The bank behind it is a mock API that runs locally next to the app.

**Stack:** Next.js 16 (App Router, Server Components, Server Actions, Cache Components) · React 19 · TypeScript 7 (strict) · MUI 9 and MUI X Data Grid · react-hook-form with Zod · a Node mock API · Biome · Vitest and Testing Library · Playwright with axe.

## Getting started

Requires Node.js 22.12 or later (`.nvmrc` pins 22). No container and no external service.

```bash
npm install
npm run dev          # the mock API on :4000 and the app on http://localhost:3000
```

| Command                                     | What it does                                                      |
| ------------------------------------------- | ----------------------------------------------------------------- |
| `npm run dev`                               | The mock API and the app in development mode, together            |
| `npm run build` then `npm start`            | A production build of the app, served with the mock API           |
| `npm run lint` / `lint:fix`                 | Biome: lint, format and import order                              |
| `npm run typecheck`                         | Generates the route types, then `tsc --noEmit`                    |
| `npm test` / `test:watch` / `test:coverage` | Unit and component tests (Vitest)                                 |
| `npm run test:e2e`                          | End-to-end tests (Playwright: builds the app, starts its own API) |
| `npm run check`                             | Lint, types, unit tests and e2e, in that order                    |

The first e2e run needs the browsers: `npx playwright install`.

Optional: `MOCK_API_PORT` (4000) and `BANK_API_URL` (`http://127.0.0.1:4000`). `MOCK_API_DELAY_MS=800 npm run dev` slows the API, to see the pages stream in.

## Features

- **Entry page**, standing in for a sign-in.
- **Dashboard**: total assets, the number of accounts and transfers, the assets by currency, the latest transfers.
- **Accounts**: a data grid with search, sorting, filtering, CSV export and pagination. An account can be viewed, edited, chosen as a transfer destination, or deleted once empty.
- **Create and edit an account**, validated on submit, then as you type. A balance changed by hand is recorded in the history as an adjustment.
- **Account details** and the transaction history, each line in the account currency, with the rate when there was a conversion.
- **Transfer funds** between two different accounts, in any currency: an ATM-style amount field, a live preview of both balances, an insufficient-funds warning as you type, and a review step before the transfer runs.
- **Light and dark themes**, following the system until one is picked.

## Architecture

```
browser  ──►  Next.js server  ──►  mock API
              Server Components     mock-api/: the accounts in memory,
              read the API;         the rules of src/domain applied
              Server Actions        to every write
              write through it
```

```
mock-api/       The bank: a small Node HTTP server over the domain rules. Stands in for a real backend.
src/domain      Business rules. Pure TypeScript: no React, no browser, no clock.
src/server      The app's way to the bank: a server-only API client, and the Server Actions the forms call.
src/components  The interface, grouped by feature.
src/app         Routes: each page reads what it needs from the API and renders a feature component.
```

The decisions behind it, in short:

- **The pages are Server Components.** They read the API on the server and send the browser a page with its data; only the interactive parts (forms, grid, menu) and the dashboard, for its links, are client components.
- **Writes are Server Actions** that call the API, then have every page rendered afresh.
- **The rules live once, in `src/domain`.** The API applies them to every write; the forms ask the same functions to warn as the user types.
- **Money is an integer number of cents.** Floating-point amounts drift (`0.1 + 0.2`); cents do not.
- **One table of rates around a pivot currency**, so cross rates are always consistent.
- **Rules that can refuse return a `Result`**, not an exception: an overdraft is an expected outcome the interface must handle, and the compiler checks that it does.
- **Whatever crosses the network is checked** on arrival: a request by the API, an answer by the app.

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains each choice and its trade-offs.

## Assumptions

The specification leaves room for judgement; these are the calls made.

- **Owner ID**: nine digits. It is numeric, but kept as a string of digits because it is an identifier that may start with a zero.
- **Amounts** are integers of cents; every currency has two decimals.
- **Transfers** name an amount and the currency it is expressed in; each side is converted to its own account currency. An amount worth less than a cent on either side is refused.
- **One account per owner and currency**: an owner can hold USD and EUR accounts, and move money between them. The currency of an account never changes: converting a balance would be a transfer in disguise.
- **Editing a balance by hand is allowed**, and recorded in the history as an adjustment, so the history explains every change since the account was opened.
- **Only an empty account can be deleted**: deleting one that holds money would make that money vanish.
- **Exchange rates** are fixed demo values.

## Testing

| Level         | Tool                                   | Covers                                                                                               |
| ------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Unit          | Vitest                                 | The domain (money, conversion, account and transfer rules, the seed), the mock API, the API client   |
| Component     | Vitest, Testing Library, user-event    | Forms, grid, navigation, from the user's point of view, through their Server Actions to the mock API |
| End-to-end    | Playwright (Chromium, Firefox, WebKit) | Full journeys against a production build and its own mock API, plus the phone layout                 |
| Accessibility | axe, inside Playwright (Chromium)      | WCAG 2.1 A and AA rules on every page, in both colour schemes                                        |

Tests sit next to the code they cover (`*.test.ts(x)`); end-to-end specs are in `e2e/`. CI (`.github/workflows/ci.yml`) runs the same checks as `npm run check`, with coverage, on every push to `main` and every pull request.

## Not done, and known limits

- **The bank lives in memory**: stopping the API brings back the demo data.
- **No authentication**, as specified: every visitor sees every account.
- **No idempotency key on transfers**: a request retried by the network would move the money twice. When a transfer gets no answer, the form asks to check the balances before trying again. A production API would take an idempotency key with each transfer and run a key it has already seen only once.
- **Exchange rates are constants**, and the dashboard converts past transfers at today's rates.
- **English only**, with `en-US` formats; times are shown in UTC.

## How AI was used

The app was built with Claude Code as a pair. The architecture, the rules and the trade-offs were decided by hand and written into [AGENTS.md](AGENTS.md), which every change had to follow: layering, testing conventions, the definition of done (`npm run check` green). Each step was reviewed, and independent reviews of the code were run and their findings fixed. The tests and the CI are what make the result trustworthy, not the tool that typed it.
