# Spockeess Bank

Bank-account app: Next.js App Router (Server Components, Server Actions, Cache Components) over a mock bank API in `mock-api/`. Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing a business rule, the API, routing or the transfer flow: it holds the reason behind each design choice.

## Done means

`npm run check` passes (Biome, `tsc`, Vitest, Playwright). Fix a finding at its cause; the codebase has zero `biome-ignore`, `@ts-expect-error`, `any` and non-null `!`, and stays that way.

A change in behaviour comes with its test, and with the matching edit to `README.md` or `docs/ARCHITECTURE.md` when it changes what they state.

## Layering

`app → components → server → domain`, and `mock-api → domain`, one direction only.

- **A business rule goes in `src/domain`**, as a pure function: no React, no Node or browser API, no `Date.now()` or random id (they arrive through `Context`). A rule that can refuse returns a `Result` with a string-union error.
- **The mock API applies one domain rule per write** and stores the outcome. It holds no rule of its own.
- **The app reaches the bank only through `src/server/bankApi.ts`** (`server-only`): pages read with it, Server Actions in `src/server/actions.ts` write with it, then call `revalidatePath`.
- **Components validate for comfort, the domain for truth**: keep both. A form that must know whether the domain will accept asks the domain (`quoteTransfer`), it does not copy the rule.
- **What crosses the network is untrusted**: a request body passes its Zod schema in the API (`isNewAccount`, `isTransferRequest`…), an answer passes `accountSchema` or the schema of the refusal codes in `bankApi.ts`.
- **A page file** is an async Server Component: it exports `metadata`, reads what it needs, and renders one feature component. Add `"use client"` at the lowest component that needs it.
- **With Cache Components**, a page that reads the API or the URL has its own `loading.tsx` beside it (a boundary in a shared layout does not show on navigation), and so does a client component that calls `usePathname` or `useParams`. A component reads no clock: a value of the moment comes from a `'use cache'` function with a `cacheLife`.

## Conventions

- Amounts are integer `Cents` everywhere; convert with `convert`, display with `formatMoney` / `formatAmount` from `src/format.ts`.
- URLs and page titles come from `src/routes.ts`.
- A Server Action that cannot reach the API throws; the caller catches it and shows `BANK_UNREACHABLE`.
- Forms: react-hook-form, one Zod schema per form as the source of the value type, fields through `FormTextField` / `AmountField` / `AccountPicker`.
- MUI 9 API: `slotProps`, Grid `size`, one import per component (`@mui/material/Button`). Style with `sx` and the theme; there is no CSS file. A colour is always a palette token, never a literal: both colour schemes must work, so no `theme.palette.mode` test either (`theme.applyStyles("dark", …)` if a style must differ).
- Passing `component={Link}` needs a client component: use `LinkButton` from a server one.
- Comments say why, in one or two lines. Interface text and code are in English.

## Tests

- Next to the code as `*.test.ts(x)`; journeys in `e2e/`.
- Query by role and accessible name, act with `user-event`, assert what the user sees or what the bank holds.
- A component that writes goes through its real Server Action to the real mock API: call `installBankApi()` (`src/test/bankApi.ts`), which routes `fetch` to the API in the test's process. `src/test/setup.ts` mocks only `next/navigation`, `next/cache` and `server-only`, and resets them after each test; render through `renderWithProviders`. John and Jane Doe (`src/test/fixtures.ts`, ids `1` and `2`) are the fixtures: keep their seed balances and empty histories.
- Delays (`TRANSFER_ANIMATION_MS`, `ENTER_ANIMATION_MS`) are crossed with fake timers.
- e2e builds the app and serves it on port 3217, with its own mock API on port 4217; both must be free. Import `test` and `expect` from `e2e/helpers.ts`: each test resets the bank to the demo data first, so the tests run one at a time. `e2e/accessibility.spec.ts` must list every new page; it audits each one in the light and the dark scheme.

## Dependencies

Verify a library API against its current documentation before using it: Next 16, React 19, MUI 9, TypeScript 7, Biome 2 and lottie-react 3 all differ from older examples.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
