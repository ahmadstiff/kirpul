# Coding Standards

The rules for code in this repo. **Part 1** holds the rules whose violation causes lost funds, a leaked key, or a failed submission. **Part 2** holds the everyday conventions.

Each rule carries an **enforcement label**. The label says how the rule is checked, not how mandatory it is:

| Label | Meaning |
| --- | --- |
| `lint` | `bun run lint` (oxlint) reports it |
| `typecheck` | `bun run build` (`src/`) or `bun run typecheck:api` (`server/`, `api/`) fails |
| `test` | `bun run test`, `bun run test:api`, or `anchor test` fails |
| `review-only` | Nothing checks it automatically. The review before handover is its only guard |

A rule that is withdrawn is struck through and dated, never deleted.

---

# Part 1 — Critical rules

## 1. Funds and the on-chain contract

**1.1 The program is the authority.** `test`
Amount limits, expiry, status, signers, and the mint allowlist are enforced on-chain. Checks in the client or the relayer are extra, never a replacement.

**1.2 Token amounts that move are integers in base units.** `review-only`
Use `bigint` (or `BN` for Anchor) for anything that goes into a transaction. Parse user input with the existing helpers, which avoid float drift. A `number` is for display and estimates.

**1.3 The contract stays in sync.** `review-only`
A change to account order, the `Transfer` layout, a discriminator, a program id, or a mint updates the program, `src/idl/` (`bun run idl:copy`, never by hand), `src/lib/program.ts`, `server/lib/relay.ts`, `.env.example`, and the log in `COORDINATION.md`.

**1.4 No success before confirmation.** `review-only`
A sent signature is not a result. Success is shown after `confirmed`. Every transaction goes through `TxProgress` stages, so rejected, expired, and failed look different.

## 2. Security

The references are **OWASP Top 10:2025** and **OWASP WSTG 4.2**. A security finding names the category or test ID.

**2.1 Secrets stay on the server.** `review-only`
Only `VITE_*` variables reach the browser, and none of them may hold a secret. The CoinGecko key, the Helius URL, and the relayer key are server-only. `anchor/.keys/` is gitignored and never committed or shared.

**2.2 Validate at every trust boundary.** `test`
Query strings, request bodies, env, and RPC account data are validated before use, with Zod or an explicit check. Bad input gets a `400` with a stable code.

**2.3 The relayer signs only a Kirpul claim.** `test`
It pays fees, so it is the main abuse target. Fee payer, instruction allowlist, accounts, mint, signers, compute budget, and on-chain state are all checked, then the transaction is simulated, before it is sent. Loosening any check needs a negative test that still passes.

**2.4 Costly endpoints are rate limited.** `test`
Endpoints that spend relayer fees or make heavy RPC calls use `rateLimit`. It counts per instance, so it is a brake, not a global limit.

**2.5 Errors leak nothing.** `review-only`
A response carries a code (`{ error: "NOT_OPEN" }`), not an exception message or an upstream URL. Logs name a missing env variable, never its value. Errors and per-wallet data are `Cache-Control: no-store`.

**2.6 The claim secret never reaches the server.** `review-only`
It lives in the link's URL fragment and on the user's device. Never move it to a query string, a request body, or a log.

## 3. Writing code

**3.1 Code documents itself.** `review-only`
- A name says what the thing is or returns. If a block needs a comment to be understood, extract a well-named function or variable.
- A comment is allowed only for a non-obvious why: a hidden constraint, a number from outside, a choice that looks arbitrary but is not.
- New and edited comments are in English. Older Indonesian comments stay until their code changes.

**3.2 The simplest code that keeps every rule in Part 1.** `review-only`
Stop at the first step that works:
1. Does this need to exist at all? If the need is speculative, skip it.
2. Does something in this repo already do it? Reuse it.
3. Does the language or the platform do it? Use `Intl`, `URL`, native form behavior, or CSS.
4. Does an installed dependency do it? Use it rather than adding another.
5. Only then, write the minimum code that works.

Use SOLID where it helps a reader or a test. No interface with one implementation, no factory for one product, no scaffolding "for later". If a shortcut has a known limit, mark it with a `// ponytail:` comment that names the limit and the upgrade path.

## 4. Product

**4.1 Prices carry CoinGecko attribution.** `review-only`
Every screen that shows a price or a rupiah value renders `<CoinGeckoFooter />` (or links the `attribution` next to the data). This is a hackathon requirement.
Known gap: Activity, Share claim link, and the mobile Home with no transfers show rupiah without it.

**4.2 Devnet is stated.** `review-only`
The UI and README say that funds are devnet and prices are live CoinGecko data.

---

# Part 2 — Conventions

## 5. Structure and naming

```
src/
├── routes/            one component per screen
├── components/        shared parts; <screen>/ for one screen's parts
├── hooks/             data and transaction hooks
├── lib/               api, env, format, i18n, program, queryKeys, useTxMutation
├── stores/            zustand stores
├── i18n/              one typed dictionary per screen
└── idl/               generated by anchor, copied with `bun run idl:copy`
server/
├── routes/            HTTP: validation, cache headers, status codes
├── lib/               chain, coingecko, relay, rate-limit
└── test/              backend tests and fixtures
anchor/programs/       the escrow program and its LiteSVM tests
```

- Components and routes are `PascalCase.tsx`, hooks are `useThing.ts`, other frontend modules are `camelCase.ts`, server files are `kebab-case.ts`. `review-only`
- No barrel `index.ts` files. Import from the file that defines the thing. `review-only`
- Hooks follow the rules of hooks. `lint`
- A `.tsx` file exports components only, for fast refresh. This is a warning; do not add new ones. `lint`
- Unused locals and parameters are errors in `src/`. `typecheck`

## 6. Data and state

- Server data goes through TanStack Query, with keys and stale times from `src/lib/queryKeys.ts`. `review-only`
- Every transaction invalidates the queries it changes. Use `useTxMutation`, which also refreshes the portfolio; `useClaim` is the one flow that does its own. `review-only`
- `/api` is called with `getJson` and `postJson` from `src/lib/api.ts`. `review-only`
- Local state that must survive a reload is a zustand store with `persist` and a `version`. The claim flow uses `sessionStorage`. `review-only`
- `VITE_*` variables are read only in `src/lib/env.ts`, server env only through `server/env.ts`. `review-only`
- Server routes take their dependencies through `createApp(deps)`, so tests run without a network. `test`

## 7. UI

- Mobile first. Mobile content is capped at `max-w-mobile` (480px); `lg:` adds the desktop layout. `review-only`
- Colors, radii, shadows, and fonts come from the `@theme` block in `src/index.css`. A new reusable value becomes a token there. `review-only`
- Numbers use the `num` class (`tabular-nums`). Format money and dates with `src/lib/format.ts`. `review-only`
- UI copy goes in `src/i18n/` through `defineDict` and `useT`. `review-only`
- Every English key has an Indonesian one. `typecheck`
- Data that is loading shows a skeleton; data that failed shows an error, never an empty list. `review-only`

## 8. Testing

- Frontend tests sit next to their code (`src/**/*.test.ts`), backend tests in `server/test/`, program tests in `anchor/programs/*/tests/` (LiteSVM). `test`
- New tests are `describe(<subject>)` with nested `positive cases`, `negative cases`, and `edge cases`, in English. Older flat tests stay until their subject changes. `review-only`
- Every validation branch has a negative test. `review-only`
- Test behavior through the public interface. An expected value comes from an independent source (a literal, the spec), never recomputed the way the code computes it. `review-only`
- Tests need no network and no wall clock: inject `now`, `sleep`, and the RPC. `review-only`
- A test lands in the same commit as the code it covers. `review-only`
