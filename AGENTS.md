# Kirpul

Kirpul (Kirim Pulang) sends USDC or USDT on Solana to family in Indonesia through a claim link, shows the value in rupiah, and points to the local exchange with the best rate. It is an entry in the CoinGecko API Hackathon on Solana (Consumer Apps track) and runs on **devnet only**.

## What this app is, and what it is not

| Is | Is not |
| --- | --- |
| A Vite + React 19 SPA (`src/`) with a small Hono backend on Bun (`server/`, `api/`) | A Next.js or server-rendered app |
| An Anchor 1.2.2 escrow program (`anchor/`), deployed to devnet | A mainnet product |
| Stateless on the server: no database, no indexer | A custodian of user keys or fiat |
| Deployed to Vercel: static files plus one function (`api/server.ts`) | Several services |

The MVP scope is in [`docs/sot/01-ringkasan-dan-rencana.md`](docs/sot/01-ringkasan-dan-rencana.md). What it lists as out of scope is not built.

## The contract

- **Code and [`COORDINATION.md`](COORDINATION.md) win over the SOT** (`docs/sot/`) when they disagree.
- **On-chain:** account order `create_transfer` 9, `claim` 11, `refund` 8. The `Transfer` account is 130 bytes, `sender` at offset 8. A change here updates `server/lib/relay.ts` and `src/idl/` in the same branch and is logged in `COORDINATION.md`.
- **HTTP API:** documented in [`server/README.md`](server/README.md). A change that the frontend can see is logged in `COORDINATION.md`.

## Ownership

| Area | Paths |
| --- | --- |
| Program | `anchor/**`, `src/idl/**`, `src/lib/program.ts` and its test |
| Backend | `server/**`, `api/**`, `vitest.server.config.ts`, `tsconfig.server.json`, `vercel.json` |
| Frontend | the rest of `src/**`, `index.html`, `public/**`, `vite.config.ts`, `tsconfig.app.json` |
| Shared | `package.json`, `bun.lock`: re-read before editing, keep edits small |

A thread that owns one area does not edit another's files. It makes its own change and logs what it needs in `COORDINATION.md`.

## Language

- **English** for code, comments, commit messages, branch names, PR bodies, this file, and `docs/coding-standards.md`.
- **Indonesian** is fine for `docs/sot/` and `docs/HANDOFF.md`.
- **UI copy** is English and Indonesian, both, in `src/i18n/`.

## Git

- **Author:** only `ahmadstiff <122146544+ahmadstiff@users.noreply.github.com>`, set with `git config --local`.
- **No trailers:** no `Co-Authored-By`, no tooling attribution, and no "Generated with" line in commits, PR bodies, or comments.
- **Branches:** English, lowercase, hyphenated, with a kind prefix: `feat/`, `fix/`, `chore/`, `docs/`, `test/`.
- **Commits:** Conventional Commits, `type(scope): subject`, small.
- **Flow:** branch → small commits → PR into `main`. Commit or push only when asked.
- **Every commit passes** the commands under "Before handing over". No CI or git hooks check this yet.

## Working rules

These bind people and agents alike.

- **Before writing, read:** [`docs/coding-standards.md`](docs/coding-standards.md), [`docs/HANDOFF.md`](docs/HANDOFF.md), `COORDINATION.md`, and the code around the change. A pattern already used in one place is followed in the next.
- **When rules collide:** security rules in the coding standards win over habit and over brevity. Never bend a rule, or reword code, just to get past a check. If a rule blocks the right change, say so and propose a change to the rule.
- **This repo only.** Never change sibling repos or folders.
- **Bun only:** `bun install`, `bun add --exact`, `bun run`. No npm, yarn, or pnpm. Versions are pinned, and `@solana/web3.js` stays at `1.99.0`.
- **Don't create files nobody asked for:** no README per folder, no barrel `index.ts`, no summary documents.
- **Code explains itself and stays simple** (coding standards §3).
- **Tests go in the same commit** as the code they cover.
- **Report** what changed and why, any assumption in one line, and any rule that was nearly broken. Never call work done with a failing test or a partial implementation.
- **Never commit** `.env*` files (except `.env.example`), `anchor/.keys/`, or anything that holds a key.

## Commands

```
bun install
bun run dev:all        # Vite on 5173 and the API on 8787
```

Before handing over:

```
bun run lint
bun run test           # frontend, Vitest
bun run test:api       # backend, Vitest
bun run typecheck:api
bun run build          # typechecks src/, then builds
cd anchor && anchor build && anchor test   # only when anchor/ changes
```

After changing the program, run `bun run idl:copy`. Then review the change against every `review-only` rule in the coding standards.
