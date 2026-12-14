# Kirpul scaffold

Kerangka repo Kirpul yang mengikuti "Kirpul: source of truth" (https://claude.ai/artifact/6VrzsHoN4JtDfdhY6x5jRU).
Dicek 14 Des 2026: `bun install`, `bun run build`, `bun run test` (5), `bun run test:api` (49), `bun run typecheck:api`, dan `cargo check --tests` di anchor/ lolos.
Belum dicek: `anchor build` SBF, `anchor test`, deploy devnet, deploy Vercel.

Mulai: `bun install`, salin `.env.example` ke `.env.local`, lalu `bun run dev:all`.
Program: `cd anchor && anchor keys sync && anchor build && anchor test`, lalu `bun run idl:copy` di root.
Cargo.lock di anchor/ wajib ikut di-commit.
