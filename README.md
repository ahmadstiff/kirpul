# Kirpul

**Kirpul** ("Kirim Pulang", send home) sends USDC or USDT on Solana to family in Indonesia through a claim link, shows the value in rupiah, and points to the local exchange with the best rate to cash out.

- Live app: https://kirpul.vercel.app
- Demo video: https://youtu.be/pW4f8MOKF-k
- Track: Consumer Apps, Long Tail (CoinGecko API Hackathon on Solana)
- Repo: https://github.com/ahmadstiff/kirpul

> Kirpul runs on **Solana devnet only**. All funds are test tokens. Prices and rates are live CoinGecko data.

![Kirpul welcome screen, desktop](docs/screenshots/welcome-desktop.png)

## The problem

Indonesian migrant workers in Hong Kong, Taiwan, Malaysia, Singapore, South Korea and Saudi Arabia send money home every month. Remittance fees and exchange margins take a share, and the sender rarely sees the rupiah amount that will arrive. The family at home may not know crypto and has no wallet.

Kirpul lets the sender send a stablecoin through a link and see, before sending, what it is worth in their own currency and in rupiah. The family opens the link, sees the amount in rupiah, and is shown which Indonesian exchange pays the best USDC or USDT rate today.

## How it works

**Sender**

1. Connect a Solana wallet (Phantom, Solflare or Backpack).
2. Pick USDC or USDT, then a recipient: a claim link, or a direct transfer to a wallet address (typed or scanned from a QR code).
3. Enter the amount in USDC or USDT. For a claim link, Kirpul also shows its value in the sender's currency (HKD, TWD, MYR, SGD, KRW, SAR or USD) and in rupiah, and whether today's rate is above or below the 30-day average.
4. For a claim link, choose an expiry (1, 3, 7 or 30 days) and confirm. The tokens move into an escrow on Solana.
5. Share the link. The claim secret lives only in the link's URL fragment.
6. If the link is not claimed before it expires, the sender refunds the tokens from the Activity screen.

**Recipient**

1. Open the link. No app and no account are needed for this step. The page shows the amount in rupiah and the exchanges ranked by their IDR rate.
2. Choose where the money goes: an exchange deposit address (Indodax, Tokocrypto, or another) or their own wallet address.
3. Claim. The Kirpul relayer pays the network fee, so the recipient needs no SOL.

## How Kirpul uses CoinGecko

All calls go through the Hono backend (`server/lib/coingecko.ts`), which holds the API key and caches responses. The browser only calls `/api/*`.

| CoinGecko endpoint | What Kirpul does with it | Where it shows |
| --- | --- | --- |
| `/simple/price` (`usd-coin,tether` against `idr,hkd,twd,myr,sgd,krw,sar,usd`, with `include_last_updated_at`) | One call prices both stablecoins in every supported currency. Shows what the amount is worth in the sender's currency and in rupiah, and values wallet balances in rupiah. Cached 60 s. | Welcome, Send (token and amount), Claim, Claim success, Home balance (`/api/prices`, `/api/portfolio`) |
| `/coins/{usd-coin or tether}/market_chart` (`vs_currency=idr`, `days` 7, 30 or 90) | IDR rate history. Drives the rate chart and the "above or below the 30-day average" indicator. The 90-day hourly series also gives the rate at the moment each transfer was created. Cached 1 h. | Home rate card, Analytics rate chart and per-transfer rate (`/api/chart`, `/api/analytics`) |
| `/coins/{usd-coin or tether}/tickers` (`exchange_ids=indodax` and `exchange_ids=toko_crypto`; or the global ticker pages for `scope=all`) | Finds the IDR pairs, drops stale and anomalous tickers, keeps the highest-volume pair per exchange, and ranks exchanges by last price, then trust score. Shows volume, spread, trust score and a trade link. Cached 5 min. | Claim and Cash out screens (`/api/cashout`) |

Reku is not listed on CoinGecko, so Kirpul says so and shows no rate for it instead of guessing.

Every response that carries CoinGecko data includes `source` and an `attribution` object, and every screen that shows a price or a rupiah value renders the "Data by CoinGecko API" link to https://www.coingecko.com. The CoinGecko Demo API key (`CG_DEMO_API_KEY`) is a server-only variable, sent as a request header from the Hono proxy. It is never in a `VITE_*` variable or the browser bundle.

## How Kirpul uses Solana

### Escrow program

An Anchor 1.2.2 program, `kirpul_escrow`, in `anchor/programs/kirpul_escrow/src/lib.rs`.

- Program id (devnet): [`FEg5M4YFSTv49ReEYcy2pRhg4KvEAPugkZ18wui5w8gV`](https://explorer.solana.com/address/FEg5M4YFSTv49ReEYcy2pRhg4KvEAPugkZ18wui5w8gV?cluster=devnet)

| Instruction | What it does |
| --- | --- |
| `create_transfer(amount, expires_at)` | The sender locks tokens in a vault (an associated token account owned by the transfer PDA). Rejects zero amounts, amounts above 100 tokens, an expiry outside 1 to 30 days (with 60 s clock tolerance), and any mint outside the allowlist. |
| `claim` | Signed by the claim key, with the relayer as fee payer. Moves the full amount from the vault to the recipient's token account (created if missing, rent paid by the relayer), closes the vault, returns its rent to the sender, and marks the transfer `Claimed`. Fails if the transfer is not open or has expired. |
| `refund` | Signed by the sender. Only after expiry and only while the transfer is open. Returns the tokens to the sender, closes the vault, and marks the transfer `Refunded`. |

Design notes:

- **Claim-key design.** The link carries a random 32-byte seed in its URL fragment. The seed derives a keypair; its public key is stored in the transfer, and the transfer PDA is derived from it (`["transfer", claim_pubkey]`). Whoever holds the link can sign the claim, and the secret is never sent to the server (browsers do not send the fragment).
- **Mint allowlist.** Only USDC (Circle devnet) and the USDT test mint, both with 6 decimals, are accepted. The program enforces this on-chain.
- **Any destination.** The claim recipient can be any address, so it works for a personal wallet or an exchange deposit address.
- **Expiry and refund.** Funds never stay locked: after the expiry the sender can always take them back.
- The `Transfer` account is 130 bytes with `sender` at offset 8, which lets the backend list a sender's history with a single `getProgramAccounts` memcmp.

### Relayer

`POST /api/claim/relay` (`server/lib/relay.ts`) pays the transaction fee so the recipient needs no SOL. The browser builds and signs the claim with the claim key; the relayer adds its signature as fee payer. Before signing it checks, without trusting the client:

- legacy transaction only, at most 1,700 base64 characters, relayer is the fee payer;
- exactly one instruction to the Kirpul program, and it is `claim` (discriminator check) with the expected 11 accounts in order;
- the transfer PDA, vault and recipient token account match what the claim key and mint imply; token, associated-token and system programs are the real ones;
- only two signers: the relayer and the claim key, with valid signatures;
- other instructions are limited to compute-budget (unit limit at most 400,000, price at most 50,000 micro-lamports) and a single idempotent create of the recipient's token account paid by the relayer;
- on-chain state: the account is owned by the program, its claim key and mint match, it is open and not expired, and the mint is on the allowlist;
- only one in-flight claim per transfer, then a simulation with signature verification, then send, then polling until `confirmed` (30 s timeout).

The on-chain program stays the authority; these checks stop the relayer from paying fees for anything that is not a Kirpul claim.

### Wallet

Phantom, Solflare and Backpack (Wallet Standard) through `@solana/wallet-adapter`, on devnet. The sender signs `create_transfer`, `refund` and direct transfers in their wallet. The recipient does not need a wallet for the link step.

## Architecture

```
Browser (Vite + React SPA)
   |  /api/*                                      |  wallet adapter (Phantom, Solflare)
   v                                              v
Hono API on Bun (one Vercel function)         kirpul_escrow program (Solana devnet)
   |-- CoinGecko API  (key server side)            ^
   |-- Solana RPC     (portfolio, analytics)       |
   '-- relayer: signs and sends claim txs ---------'
```

```
src/       React 19 SPA: routes, components, hooks, i18n (English and Indonesian), stores
server/    Hono app: routes, CoinGecko client, chain reads, relayer, tests
api/       Vercel function entry (api/server.ts)
anchor/    Escrow program, LiteSVM tests, deploy and mint scripts
docs/      Coding standards, handoff notes, design, screenshots
```

The server has no database and no indexer. Everything it returns comes from CoinGecko or from Solana accounts.

## Run it locally

Prerequisites:

- Bun 1.4.x
- Only to build or test the program: Anchor 1.2.2 and Agave (Solana CLI) 4.1.2

```bash
bun install
cp .env.example .env.local   # then fill in the server-only values below
bun run dev:all              # Vite on :5173, API on :8787
```

Environment variables (`.env.example`):

| Variable | Side | Purpose |
| --- | --- | --- |
| `VITE_SOLANA_RPC_URL` | browser | Solana RPC for the wallet and transactions (default devnet) |
| `VITE_PROGRAM_ID` | browser | Escrow program id |
| `VITE_USDC_MINT` | browser | USDC mint |
| `VITE_USDT_MINT` | browser | USDT test mint; empty means USDC only |
| `VITE_RELAYER_PUBKEY` | browser | Public key of the relayer, used as claim fee payer |
| `CG_DEMO_API_KEY` | **server only** | CoinGecko Demo API key |
| `RELAYER_SECRET_KEY` | **server only** | Relayer secret key (bs58, 64 bytes); a dedicated wallet with a small devnet balance |
| `HELIUS_RPC_URL` | **server only** | Devnet RPC URL used by the backend (contains a provider key) |
| `PROGRAM_ID` | server | Escrow program id |
| `USDC_MINT` | server | USDC mint |
| `USDT_MINT` | server | Optional, must match `VITE_USDT_MINT` |

Checks:

```bash
bun run lint
bun run test            # frontend, Vitest: 99 tests passing
bun run test:api        # backend, Vitest: 79 tests passing
bun run typecheck:api
bun run build
cd anchor && anchor test   # program, LiteSVM: 16 tests passing
```

Test tokens on devnet:

- **USDC:** get devnet USDC (mint `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`) from https://faucet.circle.com, network Solana Devnet. Also get a little devnet SOL for the sender's own transactions.
- **USDT:** the USDT mint `3htdmesY6qHBe129oo6NGvAPHdyVGg9GxkXJQKzSM8Na` is a test token made for this demo. It is minted with `anchor/scripts/mint-usdt.sh <wallet>`, which needs the mint authority key, so only the maintainers can run it.

## Deploy

Deployed on Vercel as static files plus one function (`api/server.ts`). `vercel.json` sets the build command `bun run build && bun run bundle:api`, output `dist`, and region `sin1`.

`bun run bundle:api` replaces `api/server.ts` with a single bundle built by `bun build`, because Vercel's file tracing follows the CommonJS branch of some dependencies while Bun loads the ESM one, which breaks the function otherwise.

Set the server variables and the `VITE_*` variables from the table above in the Vercel project. Details and smoke-test commands are in [`server/README.md`](server/README.md).

## Security notes

- No keys in the repo. `.env*` files (except `.env.example`) and `anchor/.keys/` are gitignored.
- Only `VITE_*` variables reach the browser, and none holds a secret. The CoinGecko key, the backend RPC URL and the relayer key are server only.
- The claim secret stays in the URL fragment and on the user's device. It is never in a query string, a request body or a log.
- The program enforces amount limits (at most 100 tokens per transfer), expiry, status, signers and the mint allowlist. The client and relayer checks are extra.
- The relayer signs only a well-formed Kirpul claim (see above) and caps compute-unit limit and price.
- Rate limits per IP per instance: 10 requests a minute on `/api/claim/relay`, 20 on `/api/analytics`, 60 on `/api/portfolio`. They count per serverless instance, so they are a brake, not a global limit.
- Inputs are validated with Zod and bad input gets a `400` with a stable error code. Error responses carry a code, not an exception message.
- Devnet only. Do not send real funds.

## Screenshots

Analytics, desktop:

![Analytics, desktop](docs/screenshots/analytics-desktop.png)

Welcome, mobile:

![Welcome, mobile](docs/screenshots/welcome-mobile.png)

## Credits

<p>
  <img src="public/brand/solana.png" alt="" width="20" height="20" align="absmiddle"> Built on <a href="https://solana.com">Solana</a>
  &nbsp;&nbsp;
  <img src="public/brand/coingecko.png" alt="" width="20" height="20" align="absmiddle"> Powered by <a href="https://www.coingecko.com">CoinGecko API</a>
</p>

Price, rate history and exchange data by [CoinGecko API](https://www.coingecko.com). Built for the CoinGecko API Hackathon on Solana.
