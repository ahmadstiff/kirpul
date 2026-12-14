# Backend

Satu app Hono 5.0.3 di Bun, tanpa database dan tanpa indexer. Semua kode di tab ini disalin dari repo `hackathon-longtail/kirpul` di project files (repo yang dibangun tiga thread kode pada 14 Des 2026), bukan dari kirpul-scaffold. Isi di bawah ini sama dengan `server/README.md` di repo, lalu kode lengkap.

Dicek 14 Des 2026 malam: `bun run test:api` (4 file, 79 tes lolos) dan `bun run typecheck:api` bersih.

Satu app Hono dengan `basePath('/api')`. Lokal: `bun run dev:api` (port 8787). Vercel: satu fungsi `api/server.ts` (Bun runtime). Tanpa database dan tanpa indexer. Kunci CoinGecko dan kunci relayer hanya di env server.

### Endpoint

| Method | Path | Query / body | Cache-Control |
| --- | --- | --- | --- |
| GET | /api/health | - | no-store |
| GET | /api/prices | `currency` = HKD, TWD, MYR, SGD, KRW, SAR, USD | public, s-maxage=60, swr=60 |
| GET | /api/chart | `days` = 7, 30 (default), 90; `asset` = usdc (default), usdt | public, s-maxage=3600, swr=600 |
| GET | /api/cashout | `asset` = usdc (default), usdt; `scope` = featured (default), all | public, s-maxage=300, swr=300 |
| GET | /api/portfolio | `owner` = pubkey wallet | no-store |
| GET | /api/analytics | `sender` = pubkey; `months` 1..12 (default 6); `tz` offset menit (default 420 = WIB) | no-store |
| POST | /api/claim/relay | JSON `{"tx":"<base64>"}`, maks 4 KB | no-store |

Semua respons yang berisi data CoinGecko membawa `source: "CoinGecko API"` dan `attribution: { text: "Data provided by CoinGecko", url: "https://www.coingecko.com" }` (teks dan link dari panduan atribusi brand CoinGecko). Tampilkan dekat data.

#### Kode error

- 400: INVALID\_CURRENCY, INVALID\_DAYS, INVALID\_ASSET, INVALID\_SCOPE, INVALID\_OWNER, INVALID\_SENDER, INVALID\_MONTHS, INVALID\_TZ, INVALID\_BODY, INVALID\_TX, WRONG\_FEE\_PAYER, FORBIDDEN\_INSTRUCTION, NOT\_OPEN, EXPIRED
- 404 NOT\_FOUND, 422 SIMULATION\_FAILED (+logs), 429 RATE\_LIMITED, 500 SERVER\_MISCONFIGURED / INTERNAL\_ERROR
- 502 UPSTREAM\_ERROR (CoinGecko), 502 RPC\_ERROR (Solana RPC, relay bisa membawa `signature`)

#### Catatan per endpoint

- **prices**: satu panggilan `/simple/price?ids=usd-coin,tether` untuk semua mata uang, cache 60 detik. `usdtInLocal` dan `usdtInIdr` null bila CoinGecko tidak mengirim harga tether.
- **cashout featured**: satu panggilan `/coins/{id}/tickers?exchange_ids=<id>` per exchange: Indodax (`indodax`) dan Tokocrypto (`toko_crypto`). `missing` berisi exchange featured yang saat itu tidak punya pasangan IDR aktif. Reku tidak terdaftar di CoinGecko (dicek di halaman exchange Indonesia CoinGecko, 14 Des 2026), jadi muncul di `notListed`, tanpa kurs live. `scope=all` memakai 2 halaman ticker global seperti sebelumnya.
- **portfolio**: satu `getMultipleAccountsInfo` untuk ATA USDC dan USDT, harga IDR dari cache `/simple/price`. Bila CoinGecko gagal, saldo tetap dikirim dengan `priceIdr`, `valueIdr`, `totalIdr` null dan `pricesAvailable: false`.
- **analytics**: `getProgramAccounts` (dataSize 130, discriminator Transfer, memcmp sender di offset 8). Kurs saat kirim = harga IDR per jam dari `/coins/{id}/market_chart?days=90` pada titik terakhir sebelum `created_at` (null bila lebih dari 90 hari). Alamat tujuan klaim dibaca dari transaksi klaim (`getSignaturesForAddress` + `getTransaction`, akun ke-3 instruksi claim), maksimal 25 transfer per permintaan, disimpan di memori karena tidak berubah. `perRecipient` dikelompokkan per alamat tujuan; nama penerima ada di store lokal frontend, gabungkan lewat `pda`. Rate limit 20 per menit per IP per instance.
- **relay**: aturan validasi seperti di SOT. Mint yang diizinkan: USDC\_MINT, plus USDT\_MINT bila diisi.

### Env server (Vercel Environment Variables, jangan pakai prefix VITE\_)

| Nama | Wajib untuk | Catatan |
| --- | --- | --- |
| CG\_DEMO\_API\_KEY | prices, chart, cashout, IDR di portfolio/analytics | Kunci Demo CoinGecko, dikirim lewat header |
| HELIUS\_RPC\_URL | portfolio, analytics, relay | URL RPC devnet (berisi kunci Helius) |
| PROGRAM\_ID | portfolio, analytics, relay | Program id kirpul\_escrow setelah deploy |
| USDC\_MINT | portfolio, analytics, relay | Default devnet USDC 4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU |
| USDT\_MINT | opsional | Mint USDT devnet buatan sendiri; kosong = hanya USDC |
| RELAYER\_SECRET\_KEY | relay | bs58 secret key 64 byte, wallet khusus relay dengan saldo devnet kecil |

Env dipisah per fitur: harga tetap jalan walau env chain atau relayer belum diisi.

### Tes

```
bun install
bun run test:api        # Vitest, 79 tes
bun run typecheck:api
bunx --bun vitest run -c vitest.server.config.ts   # sama, di runtime Bun
```

### Deploy ke Vercel (dilakukan Danu dengan akunnya sendiri)

1. Push repo ke GitHub, lalu di Vercel pilih Add New Project dan import repo itu. Framework terdeteksi Vite; `vercel.json` sudah mengatur `bunVersion` 1.4.x, install `bun install`, build `bun run build`, output `dist`, region `sin1`, dan `maxDuration` 60 detik untuk `api/server.ts` (relay menunggu konfirmasi sampai 30 detik).
2. Isi Environment Variables (Production dan Preview): semua env server di atas, plus env browser `VITE_SOLANA_RPC_URL`, `VITE_PROGRAM_ID`, `VITE_USDC_MINT`, `VITE_USDT_MINT`, `VITE_RELAYER_PUBKEY`.
3. Deploy, lalu cek (ganti `<domain>`):

- `curl -s https://<domain>/api/health                       # path harus /api/health\
curl -si "https://<domain>/api/prices?currency=HKD" | grep -iE "^HTTP|cache-control|x-vercel-cache"\
curl -s "https://<domain>/api/cashout?asset=usdt" | head -c 400\
curl -s "https://<domain>/api/portfolio?owner=<wallet devnet>"\
curl -s "https://<domain>/api/analytics?sender=<wallet devnet>" | head -c 400\
curl -si https://<domain>/c/11111111111111111111111111111111 | grep -iE "^HTTP|content-type"   # SPA 200 HTML`

4. Bila `/api/health` menunjukkan path `/api/server`, `server/vercel-path.ts` sudah memulihkannya lewat `__path`. Bila fungsi Bun gagal jalan, hapus `bunVersion` dari `vercel.json` (fungsi akan jalan di Node; entry hanya memakai Web fetch). Langkah cadangan ini belum dicoba.

## Kode lengkap

Semua file server dan test. Fixture test ikut dicantumkan karena test membacanya.

### `api/server.ts`

Entry Vercel Function (Bun runtime). Vercel mendeteksi panggilan Bun.serve() saat modul dimuat

```
// Entry Vercel Function (Bun runtime). Vercel mendeteksi panggilan Bun.serve() saat modul dimuat
// dan menyajikannya di /api/server. vercel.json me-rewrite /api/(.*) ke fungsi ini.
import { app } from '../server/app'
import { normalizeVercelRequest } from '../server/vercel-path'

Bun.serve({
  fetch: (req) => app.fetch(normalizeVercelRequest(req)),
})
```

### `server/app.ts`

```
import { Hono } from 'hono'
import bs58 from 'bs58'
import { Connection, Keypair, PublicKey } from '@solana/web3.js'
import { loadCgEnv, loadChainEnv, loadRelayEnv, EnvError } from './env'
import { createCoinGecko, type CoinGecko } from './lib/coingecko'
import type { RelayDeps } from './lib/relay'
import type { ChainDeps } from './lib/chain'
import { pricesRoute } from './routes/prices'
import { chartRoute } from './routes/chart'
import { cashoutRoute } from './routes/cashout'
import { relayRoute } from './routes/relay'
import { analyticsRoute, portfolioRoute } from './routes/chain'

export interface AppDeps {
  coingecko?: () => CoinGecko
  relay?: () => RelayDeps
  chain?: () => ChainDeps
  rateLimitMax?: number
  now?: () => number
}

// Dibuat malas (lazy) dan disimpan per instance: env baru dibaca saat endpoint pertama dipanggil.
function once<T>(fn: () => T): () => T {
  let v: T | undefined
  return () => (v ??= fn())
}

const defaultCoinGecko = once(() => createCoinGecko({ env: loadCgEnv() }))

// Satu Connection per instance, dipakai bersama oleh relay dan baca chain.
const connection = once(() => new Connection(loadChainEnv().HELIUS_RPC_URL, 'confirmed'))

const defaultChain = once((): ChainDeps => {
  const env = loadChainEnv()
  return {
    rpc: connection(),
    programId: new PublicKey(env.PROGRAM_ID),
    usdcMint: new PublicKey(env.USDC_MINT),
    usdtMint: env.USDT_MINT ? new PublicKey(env.USDT_MINT) : undefined,
  }
})

const defaultRelay = once((): RelayDeps => {
  const env = loadRelayEnv()
  return {
    rpc: connection(),
    relayer: Keypair.fromSecretKey(bs58.decode(env.RELAYER_SECRET_KEY)),
    programId: new PublicKey(env.PROGRAM_ID),
    usdcMint: new PublicKey(env.USDC_MINT),
    usdtMint: env.USDT_MINT ? new PublicKey(env.USDT_MINT) : undefined,
  }
})

export function createApp(deps: AppDeps = {}) {
  const cg = deps.coingecko ?? defaultCoinGecko
  const relay = deps.relay ?? defaultRelay
  const chain = deps.chain ?? defaultChain

  const app = new Hono()
    .basePath('/api')
    .get('/health', (c) => {
      // Dipakai saat deploy pertama untuk memastikan path asli sampai ke Hono setelah rewrite.
      c.header('Cache-Control', 'no-store')
      return c.json({ ok: true, path: new URL(c.req.url).pathname })
    })
    .route('/prices', pricesRoute(cg))
    .route('/chart', chartRoute(cg))
    .route('/cashout', cashoutRoute(cg))
    .route('/claim/relay', relayRoute(relay, { rateLimitMax: deps.rateLimitMax }))
    .route('/portfolio', portfolioRoute(chain, cg, { rateLimitMax: deps.rateLimitMax, now: deps.now }))
    .route('/analytics', analyticsRoute(chain, cg, { rateLimitMax: deps.rateLimitMax, now: deps.now }))

  app.notFound((c) => c.json({ error: 'NOT_FOUND' }, 404))
  app.onError((err, c) => {
    // Env yang salah tidak boleh membocorkan nilai; hanya nama variabel yang dicatat.
    console.error('[app]', err.message)
    c.header('Cache-Control', 'no-store')
    if (err instanceof EnvError) return c.json({ error: 'SERVER_MISCONFIGURED' }, 500)
    return c.json({ error: 'INTERNAL_ERROR' }, 500)
  })
  return app
}

export const app = createApp()
export type AppType = typeof app
```

### `server/dev.ts`

Server lokal: bun run dev:api. Vite dev server mem-proxy /api ke port ini.

```
// Server lokal: bun run dev:api. Vite dev server mem-proxy /api ke port ini.
import { app } from './app'

const server = Bun.serve({ port: Number(process.env.PORT ?? 8787), fetch: app.fetch })
console.log(`Kirpul API lokal di http://localhost:${server.port}/api`)
```

### `server/env.ts`

```
import { z } from 'zod'
import bs58 from 'bs58'
import { PublicKey } from '@solana/web3.js'

// Env dipisah per fitur: endpoint harga tetap jalan walau env relayer belum diisi.
type RawEnv = Record<string, string | undefined>

const pubkey = z.string().refine((v) => {
  try {
    new PublicKey(v)
    return true
  } catch {
    return false
  }
}, 'bukan public key base58 yang valid')

const CgEnvSchema = z.object({
  CG_DEMO_API_KEY: z.string().min(10, 'CG_DEMO_API_KEY wajib diisi'),
  CG_BASE_URL: z.url().default('https://api.coingecko.com/api/v3'),
})

// Env baca chain (saldo, analytics): tanpa kunci relayer, jadi Home dan Analytics tetap jalan
// walau RELAYER_SECRET_KEY belum diisi. USDT_MINT opsional; bila kosong, hanya USDC yang dipakai.
const ChainEnvSchema = z.object({
  HELIUS_RPC_URL: z.url(),
  PROGRAM_ID: pubkey,
  USDC_MINT: pubkey,
  USDT_MINT: z.preprocess((v) => (v === '' ? undefined : v), pubkey.optional()),
})

const RelayEnvSchema = ChainEnvSchema.extend({
  RELAYER_SECRET_KEY: z.string().refine((v) => {
    try {
      return bs58.decode(v).length === 64
    } catch {
      return false
    }
  }, 'RELAYER_SECRET_KEY harus bs58 dari 64 byte secret key'),
})

export type CgEnv = z.infer<typeof CgEnvSchema>
export type ChainEnv = z.infer<typeof ChainEnvSchema>
export type RelayEnv = z.infer<typeof RelayEnvSchema>

export class EnvError extends Error {}

function parse<T extends z.ZodType>(schema: T, raw: RawEnv, label: string): z.infer<T> {
  const result = schema.safeParse(raw)
  if (!result.success) {
    // Nama variabel saja yang dicatat, nilainya tidak pernah ditulis ke log.
    const fields = result.error.issues.map((i) => i.path.join('.')).join(', ')
    throw new EnvError(`Env ${label} tidak valid: ${fields}`)
  }
  return result.data
}

export const loadCgEnv = (raw: RawEnv = process.env): CgEnv => parse(CgEnvSchema, raw, 'CoinGecko')
export const loadChainEnv = (raw: RawEnv = process.env): ChainEnv => parse(ChainEnvSchema, raw, 'chain')
export const loadRelayEnv = (raw: RawEnv = process.env): RelayEnv => parse(RelayEnvSchema, raw, 'relayer')
```

### `server/lib/chain.ts`

```
import bs58 from 'bs58'
import { PublicKey, type Connection } from '@solana/web3.js'
import { getAssociatedTokenAddressSync } from '@solana/spl-token'
import {
  CLAIM_ACCOUNTS,
  CLAIM_IX_DISCRIMINATOR,
  TRANSFER_ACCOUNT_DISCRIMINATOR,
  TRANSFER_ACCOUNT_SIZE,
  TransferStatus,
  decodeTransferAccount,
} from './relay'
import { ATTRIBUTION, type Asset, type Attribution, type CoinGecko } from './coingecko'

// Baca data chain untuk Home (saldo) dan Analytics. Tanpa database dan tanpa indexer:
// semua dihitung dari RPC setiap kali diminta, dengan cache kecil di memori instance.

/** Subset Connection yang dipakai, supaya mudah di-mock di test. */
export type ChainRpc = Pick<
  Connection,
  'getMultipleAccountsInfo' | 'getProgramAccounts' | 'getSignaturesForAddress' | 'getTransaction'
>

export interface ChainDeps {
  rpc: ChainRpc
  programId: PublicKey
  usdcMint: PublicKey
  usdtMint?: PublicKey
}

export class ChainError extends Error {}

const DECIMALS = 6
const BASE = 10 ** DECIMALS
const toUi = (base: bigint) => Number(base) / BASE
const round = (n: number, digits: number) => {
  const f = 10 ** digits
  return Math.round(n * f) / f
}

const rpcCall = async <T>(fn: () => Promise<T>): Promise<T> => {
  try {
    return await fn()
  } catch (e) {
    throw new ChainError((e as Error).message?.slice(0, 200) ?? 'rpc gagal')
  }
}

export function mintsOf(deps: ChainDeps): Array<{ asset: Asset; mint: PublicKey }> {
  const list: Array<{ asset: Asset; mint: PublicKey }> = [{ asset: 'usdc', mint: deps.usdcMint }]
  if (deps.usdtMint) list.push({ asset: 'usdt', mint: deps.usdtMint })
  return list
}

const assetOfMint = (deps: ChainDeps, mint: PublicKey): Asset | null =>
  mintsOf(deps).find((m) => m.mint.equals(mint))?.asset ?? null

// ---------- Saldo Home ----------

/** Field amount akun SPL Token (u64 LE) ada di offset 64: mint 32 | owner 32 | amount 8. */
export function tokenAmountOf(data: Uint8Array): bigint {
  if (data.length < 72) throw new ChainError('data akun token terlalu pendek')
  return Buffer.from(data).readBigUInt64LE(64)
}

export interface PortfolioToken {
  asset: Asset
  mint: string
  ata: string
  amountBase: string
  amount: number
  priceIdr: number | null
  valueIdr: number | null
}

export interface PortfolioResponse {
  owner: string
  tokens: PortfolioToken[]
  /** null bila harga CoinGecko sedang tidak tersedia; saldo token tetap benar. */
  totalIdr: number | null
  pricesAvailable: boolean
  priceUpdatedAt: number | null
  source: 'CoinGecko API'
  attribution: Attribution
}

export async function getPortfolio(owner: PublicKey, deps: ChainDeps, cg: CoinGecko): Promise<PortfolioResponse> {
  const mints = mintsOf(deps)
  const atas = mints.map((m) => getAssociatedTokenAddressSync(m.mint, owner, true))
  // Satu panggilan RPC untuk semua ATA; harga diambil bersamaan dan boleh gagal.
  const [infos, rates] = await Promise.all([
    rpcCall(() => deps.rpc.getMultipleAccountsInfo(atas, 'confirmed')),
    cg.idrRates().catch((e: unknown) => {
      console.error('[portfolio] harga gagal', e instanceof Error ? e.message : e)
      return null
    }),
  ])
  const tokens = mints.map(({ asset, mint }, i): PortfolioToken => {
    const info = infos[i]
    const base = info ? tokenAmountOf(info.data) : 0n
    const amount = toUi(base)
    const priceIdr = rates ? rates[asset] : null
    return {
      asset,
      mint: mint.toBase58(),
      ata: atas[i]!.toBase58(),
      amountBase: base.toString(),
      amount,
      priceIdr,
      valueIdr: priceIdr === null ? null : round(amount * priceIdr, 2),
    }
  })
  const pricesAvailable = tokens.every((t) => t.priceIdr !== null)
  return {
    owner: owner.toBase58(),
    tokens,
    totalIdr: pricesAvailable ? round(tokens.reduce((s, t) => s + (t.valueIdr ?? 0), 0), 2) : null,
    pricesAvailable,
    priceUpdatedAt: rates?.lastUpdatedAt ?? null,
    source: 'CoinGecko API',
    attribution: ATTRIBUTION,
  }
}

// ---------- Analytics ----------

export type DisplayStatus = 'waiting' | 'claimed' | 'expired' | 'refunded'

export interface SentTransfer {
  pda: string
  asset: Asset
  amountBase: string
  amount: number
  createdAt: number
  expiresAt: number
  status: DisplayStatus
  /** Harga 1 token dalam IDR (CoinGecko, per jam) saat transfer dibuat. null bila di luar 90 hari. */
  rateIdrAtSend: number | null
  /** Alamat tujuan klaim (wallet atau alamat deposit exchange). Hanya untuk transfer yang sudah diklaim. */
  recipient: string | null
}

export function displayStatus(status: number, expiresAt: number, nowSec: number): DisplayStatus {
  if (status === TransferStatus.Claimed) return 'claimed'
  if (status === TransferStatus.Refunded) return 'refunded'
  return nowSec >= expiresAt ? 'expired' : 'waiting'
}

/** Harga pada titik terakhir yang waktunya <= ts (ms). null bila ts sebelum titik pertama. */
export function priceAt(points: Array<[number, number]>, tsMs: number): number | null {
  let lo = 0
  let hi = points.length - 1
  let ans = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (points[mid]![0] <= tsMs) {
      ans = mid
      lo = mid + 1
    } else hi = mid - 1
  }
  return ans === -1 ? null : points[ans]![1]
}

/** Kunci bulan YYYY-MM pada zona waktu dengan offset menit (WIB = 420). */
export function monthKey(tsSec: number, tzOffsetMin: number): string {
  const d = new Date((tsSec + tzOffsetMin * 60) * 1000)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

/** Daftar `months` bulan terakhir (lama ke baru) yang berakhir di bulan `nowSec`. */
export function lastMonths(nowSec: number, months: number, tzOffsetMin: number): string[] {
  const d = new Date((nowSec + tzOffsetMin * 60) * 1000)
  const out: string[] = []
  for (let i = months - 1; i >= 0; i--) {
    const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1))
    out.push(`${m.getUTCFullYear()}-${String(m.getUTCMonth() + 1).padStart(2, '0')}`)
  }
  return out
}

export interface MonthBucket {
  month: string
  count: number
  /** Jumlah token (USDC + USDT, keduanya stablecoin dolar). */
  amount: number
  idrAtSend: number
}

export interface RateSummary {
  asset: Asset
  count: number
  amount: number
  /** Rata-rata kurs IDR saat kirim, ditimbang dengan jumlah. */
  avgRateIdr: number | null
  currentRateIdr: number | null
  /** Selisih kurs sekarang terhadap rata-rata kurs saat kirim, dalam persen. */
  diffPct: number | null
}

export interface RecipientSummary {
  recipient: string
  count: number
  amount: number
  idrAtSend: number
  lastAt: number
}

export interface AnalyticsResponse {
  sender: string
  generatedAt: number
  tzOffsetMinutes: number
  totals: { count: number; amount: number; idrAtSend: number; idrNow: number | null }
  statusCounts: Record<DisplayStatus, number>
  monthly: MonthBucket[]
  averageRate: RateSummary[]
  perRecipient: RecipientSummary[]
  /** Kiriman yang sudah diklaim tetapi alamat tujuannya belum terbaca (dibatasi per permintaan). */
  unresolvedClaims: number
  transfers: SentTransfer[]
  pricesAvailable: boolean
  source: 'CoinGecko API'
  attribution: Attribution
}

export function summarize(
  sender: string,
  transfers: SentTransfer[],
  current: Partial<Record<Asset, number | null>>,
  opts: { nowSec: number; months: number; tzOffsetMin: number; pricesAvailable: boolean },
): AnalyticsResponse {
  const statusCounts: Record<DisplayStatus, number> = { waiting: 0, claimed: 0, expired: 0, refunded: 0 }
  const keys = lastMonths(opts.nowSec, opts.months, opts.tzOffsetMin)
  const monthly = new Map<string, MonthBucket>(keys.map((k) => [k, { month: k, count: 0, amount: 0, idrAtSend: 0 }]))
  const rate = new Map<Asset, { count: number; amount: number; weighted: number; weightedAmount: number }>()
  const recips = new Map<string, RecipientSummary>()
  let amount = 0
  let idrAtSend = 0
  let idrNow = 0
  let idrNowOk = true

  for (const t of transfers) {
    statusCounts[t.status]++
    amount += t.amount
    const atSend = t.rateIdrAtSend === null ? 0 : t.amount * t.rateIdrAtSend
    idrAtSend += atSend
    const cur = current[t.asset] ?? null
    if (cur === null) idrNowOk = false
    else idrNow += t.amount * cur

    const b = monthly.get(monthKey(t.createdAt, opts.tzOffsetMin))
    if (b) {
      b.count++
      b.amount += t.amount
      b.idrAtSend += atSend
    }

    const r = rate.get(t.asset) ?? { count: 0, amount: 0, weighted: 0, weightedAmount: 0 }
    r.count++
    r.amount += t.amount
    if (t.rateIdrAtSend !== null) {
      r.weighted += t.amount * t.rateIdrAtSend
      r.weightedAmount += t.amount
    }
    rate.set(t.asset, r)

    if (t.recipient) {
      const p = recips.get(t.recipient) ?? { recipient: t.recipient, count: 0, amount: 0, idrAtSend: 0, lastAt: 0 }
      p.count++
      p.amount += t.amount
      p.idrAtSend += atSend
      p.lastAt = Math.max(p.lastAt, t.createdAt)
      recips.set(t.recipient, p)
    }
  }

  const averageRate: RateSummary[] = [...rate.entries()].map(([asset, r]) => {
    const avg = r.weightedAmount > 0 ? r.weighted / r.weightedAmount : null
    const cur = current[asset] ?? null
    return {
      asset,
      count: r.count,
      amount: round(r.amount, 6),
      avgRateIdr: avg === null ? null : round(avg, 2),
      currentRateIdr: cur,
      diffPct: avg === null || cur === null ? null : round(((cur - avg) / avg) * 100, 2),
    }
  })

  return {
    sender,
    generatedAt: opts.nowSec,
    tzOffsetMinutes: opts.tzOffsetMin,
    totals: {
      count: transfers.length,
      amount: round(amount, 6),
      idrAtSend: round(idrAtSend, 2),
      idrNow: idrNowOk ? round(idrNow, 2) : null,
    },
    statusCounts,
    monthly: [...monthly.values()].map((b) => ({ ...b, amount: round(b.amount, 6), idrAtSend: round(b.idrAtSend, 2) })),
    averageRate,
    perRecipient: [...recips.values()]
      .map((p) => ({ ...p, amount: round(p.amount, 6), idrAtSend: round(p.idrAtSend, 2) }))
      .sort((a, b) => b.amount - a.amount || b.lastAt - a.lastAt),
    unresolvedClaims: transfers.filter((t) => t.status === 'claimed' && !t.recipient).length,
    transfers,
    pricesAvailable: opts.pricesAvailable,
    source: 'CoinGecko API',
    attribution: ATTRIBUTION,
  }
}

/** Cari instruksi claim program di transaksi lalu ambil akun recipient (indeks 2). */
export function recipientFromTx(
  tx: Awaited<ReturnType<ChainRpc['getTransaction']>>,
  programId: PublicKey,
): string | null {
  if (!tx || tx.meta?.err) return null
  const msg = tx.transaction.message
  const keys = msg.getAccountKeys()
  for (const ix of msg.compiledInstructions) {
    if (!keys.get(ix.programIdIndex)?.equals(programId)) continue
    if (!Buffer.from(ix.data).equals(CLAIM_IX_DISCRIMINATOR)) continue
    const idx = ix.accountKeyIndexes[CLAIM_ACCOUNTS.recipient]
    const key = idx === undefined ? undefined : keys.get(idx)
    if (key) return key.toBase58()
  }
  return null
}

export const ANALYTICS_LIMITS = {
  /** Jumlah transfer diklaim yang alamat tujuannya dicari per permintaan (2 panggilan RPC per transfer). */
  maxRecipientLookups: 25,
  recipientConcurrency: 5,
  maxTransfers: 200,
} as const

// Transfer yang sudah diklaim tidak berubah lagi, jadi alamat tujuannya aman disimpan selamanya.
const recipientCache = new Map<string, string>()

async function resolveRecipient(pda: PublicKey, deps: ChainDeps): Promise<string | null> {
  const key = pda.toBase58()
  const hit = recipientCache.get(key)
  if (hit) return hit
  const sigs = await rpcCall(() => deps.rpc.getSignaturesForAddress(pda, { limit: 5 }, 'confirmed'))
  // Terbaru dulu: biasanya klaim adalah tanda tangan paling baru.
  for (const s of sigs) {
    if (s.err) continue
    const tx = await rpcCall(() =>
      deps.rpc.getTransaction(s.signature, { commitment: 'confirmed', maxSupportedTransactionVersion: 0 }),
    )
    const r = recipientFromTx(tx, deps.programId)
    if (r) {
      if (recipientCache.size > 5_000) recipientCache.clear()
      recipientCache.set(key, r)
      return r
    }
  }
  return null
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++
        out[i] = await fn(items[i]!)
      }
    }),
  )
  return out
}

export async function getAnalytics(
  sender: PublicKey,
  deps: ChainDeps,
  cg: CoinGecko,
  opts: { nowSec: number; months: number; tzOffsetMin: number },
): Promise<AnalyticsResponse> {
  const accounts = await rpcCall(() =>
    deps.rpc.getProgramAccounts(deps.programId, {
      commitment: 'confirmed',
      filters: [
        { dataSize: TRANSFER_ACCOUNT_SIZE },
        { memcmp: { offset: 0, bytes: bs58.encode(TRANSFER_ACCOUNT_DISCRIMINATOR) } },
        { memcmp: { offset: 8, bytes: sender.toBase58() } },
      ],
    }),
  )
  const list = accounts as ReadonlyArray<{ pubkey: PublicKey; account: { data: Uint8Array } }>

  const decoded = list
    .map(({ pubkey, account }) => {
      try {
        const t = decodeTransferAccount(account.data)
        const asset = assetOfMint(deps, t.mint)
        return asset && t.sender.equals(sender) ? { pubkey, t, asset } : null
      } catch {
        return null
      }
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => Number(b.t.createdAt - a.t.createdAt))
    .slice(0, ANALYTICS_LIMITS.maxTransfers)

  // Harga historis dan harga sekarang dari CoinGecko. Gagal = analytics tetap jalan tanpa kurs.
  const assets = [...new Set(decoded.map((d) => d.asset))]
  let pricesAvailable = true
  const history = new Map<Asset, Array<[number, number]>>()
  const [rates] = await Promise.all([
    cg.idrRates().catch(() => {
      pricesAvailable = false
      return null
    }),
    ...assets.map((a) =>
      cg
        .history(a)
        .then((p) => void history.set(a, p))
        .catch(() => {
          pricesAvailable = false
        }),
    ),
  ])

  const claimed = decoded.filter((d) => d.t.status === TransferStatus.Claimed).slice(0, ANALYTICS_LIMITS.maxRecipientLookups)
  const recipients = new Map<string, string | null>()
  await mapLimit(claimed, ANALYTICS_LIMITS.recipientConcurrency, async (d) => {
    // Satu transfer yang gagal dibaca tidak menggagalkan seluruh analytics.
    const r = await resolveRecipient(d.pubkey, deps).catch(() => null)
    recipients.set(d.pubkey.toBase58(), r)
  })

  const transfers: SentTransfer[] = decoded.map(({ pubkey, t, asset }) => {
    const createdAt = Number(t.createdAt)
    const points = history.get(asset)
    return {
      pda: pubkey.toBase58(),
      asset,
      amountBase: t.amount.toString(),
      amount: toUi(t.amount),
      createdAt,
      expiresAt: Number(t.expiresAt),
      status: displayStatus(t.status, Number(t.expiresAt), opts.nowSec),
      rateIdrAtSend: points ? priceAt(points, createdAt * 1000) : null,
      recipient: recipients.get(pubkey.toBase58()) ?? recipientCache.get(pubkey.toBase58()) ?? null,
    }
  })

  return summarize(sender.toBase58(), transfers, { usdc: rates?.usdc ?? null, usdt: rates?.usdt ?? null }, {
    ...opts,
    pricesAvailable,
  })
}
```

### `server/lib/coingecko.ts`

```
import type { CgEnv } from '../env'

// Mata uang yang didukung kontrak. Urutan ini juga dipakai untuk vs_currencies.
export const CURRENCIES = ['HKD', 'TWD', 'MYR', 'SGD', 'KRW', 'SAR', 'USD'] as const
export type Currency = (typeof CURRENCIES)[number]
export const ASSETS = ['usdc', 'usdt'] as const
export type Asset = (typeof ASSETS)[number]

const COIN_ID: Record<Asset, string> = { usdc: 'usd-coin', usdt: 'tether' }
const SOURCE = 'CoinGecko API' as const

/** Teks dan link atribusi sesuai panduan brand CoinGecko. Frontend menampilkannya di dekat data. */
export const ATTRIBUTION = { text: 'Data provided by CoinGecko', url: 'https://www.coingecko.com' } as const
export type Attribution = typeof ATTRIBUTION

/**
 * Exchange cair yang ditonjolkan di layar Cairkan. ID adalah `market.identifier` CoinGecko
 * (dicek di halaman exchange CoinGecko, 14 Des 2026). Tokocrypto memakai `toko_crypto`.
 */
export const FEATURED_EXCHANGES = [
  { id: 'indodax', name: 'Indodax' },
  { id: 'toko_crypto', name: 'Tokocrypto' },
] as const
/** Exchange yang diminta tetapi tidak terdaftar di CoinGecko, jadi tidak punya kurs live. */
export const NOT_LISTED_EXCHANGES = [{ id: 'reku', name: 'Reku', reason: 'NOT_ON_COINGECKO' as const }]
export const CASHOUT_SCOPES = ['featured', 'all'] as const
export type CashoutScope = (typeof CASHOUT_SCOPES)[number]

export class UpstreamError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message)
  }
}

// ---------- Bentuk respons CoinGecko (hanya field yang dipakai) ----------

export type CgSimplePrice = Record<string, Record<string, number | undefined> | undefined>

export interface CgMarketChart {
  prices: Array<[number, number]>
}

export interface CgTicker {
  base: string
  target: string
  market: { name: string; identifier: string }
  last: number
  volume: number
  converted_volume?: { usd?: number }
  bid_ask_spread_percentage: number | null
  trust_score: string | null
  trade_url: string | null
  last_traded_at: string | null
  is_stale: boolean
  is_anomaly: boolean
}

export interface CgTickers {
  name: string
  tickers: CgTicker[]
}

// ---------- Bentuk respons API Kirpul (sesuai kontrak) ----------

export interface PricesResponse {
  currency: Currency
  usdcInLocal: number
  usdcInIdr: number
  /** null bila CoinGecko tidak mengirim harga tether untuk mata uang ini. */
  usdtInLocal: number | null
  usdtInIdr: number | null
  lastUpdatedAt: number
  source: typeof SOURCE
  attribution: Attribution
}

export interface ChartResponse {
  asset: Asset
  vsCurrency: 'idr'
  days: number
  points: Array<[number, number]>
  average: number
  latest: number
  deltaPct: number
  source: typeof SOURCE
  attribution: Attribution
}

export type TrustScore = 'green' | 'yellow' | 'red' | null

export interface CashoutRow {
  exchangeId: string
  exchangeName: string
  last: number
  volume24h: number
  spreadPct: number | null
  trustScore: TrustScore
  tradeUrl: string | null
  lastTradedAt: string | null
}

export interface CashoutResponse {
  asset: Asset
  target: 'IDR'
  scope: CashoutScope
  updatedAt: number
  rows: CashoutRow[]
  /** Exchange featured yang tidak punya pasangan IDR aktif untuk aset ini saat dicek. */
  missing: string[]
  notListed: typeof NOT_LISTED_EXCHANGES
  source: typeof SOURCE
  attribution: Attribution
}

// ---------- Mapping murni (dites dengan fixture) ----------

const round = (n: number, digits: number) => {
  const f = 10 ** digits
  return Math.round(n * f) / f
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

export function mapPrices(raw: CgSimplePrice, currency: Currency): PricesResponse {
  const coin = raw['usd-coin']
  const local = coin?.[currency.toLowerCase()]
  const idr = coin?.idr
  const updated = coin?.last_updated_at
  if (typeof local !== 'number' || typeof idr !== 'number' || typeof updated !== 'number') {
    throw new UpstreamError('simple/price tidak berisi field yang dibutuhkan')
  }
  // USDT pelengkap: bila tidak ada, respons USDC tetap dikirim dengan nilai null.
  const usdt = raw['tether']
  return {
    currency,
    usdcInLocal: local,
    usdcInIdr: idr,
    usdtInLocal: num(usdt?.[currency.toLowerCase()]),
    usdtInIdr: num(usdt?.idr),
    lastUpdatedAt: updated,
    source: SOURCE,
    attribution: ATTRIBUTION,
  }
}

/** Harga IDR per aset dari respons simple/price yang sama, untuk saldo Home. */
export function idrRates(raw: CgSimplePrice): { usdc: number | null; usdt: number | null; lastUpdatedAt: number | null } {
  return {
    usdc: num(raw['usd-coin']?.idr),
    usdt: num(raw['tether']?.idr),
    lastUpdatedAt: num(raw['usd-coin']?.last_updated_at) ?? num(raw['tether']?.last_updated_at),
  }
}

export function mapChart(raw: CgMarketChart, days: number, asset: Asset = 'usdc'): ChartResponse {
  const points = (raw.prices ?? []).filter(
    (p): p is [number, number] => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]),
  )
  if (points.length === 0) throw new UpstreamError('market_chart kosong')
  const average = points.reduce((s, p) => s + p[1], 0) / points.length
  const latest = points[points.length - 1]![1]
  return {
    asset,
    vsCurrency: 'idr',
    days,
    points,
    average: round(average, 2),
    latest,
    // deltaPct = selisih harga terakhir terhadap rata-rata periode, dalam persen.
    deltaPct: round(((latest - average) / average) * 100, 2),
    source: SOURCE,
    attribution: ATTRIBUTION,
  }
}

const TRUST_RANK: Record<string, number> = { green: 0, yellow: 1, red: 2 }
const trustRank = (t: TrustScore) => (t === null ? 3 : (TRUST_RANK[t] ?? 3))

const normalizeTrust = (t: string | null): TrustScore =>
  t === 'green' || t === 'yellow' || t === 'red' ? t : null

const toIsoSeconds = (s: string | null): string | null => {
  if (!s) return null
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? null : d.toISOString().replace(/\.\d{3}Z$/, 'Z')
}

// Urutan kontrak: last terbesar dulu (paling untung bagi penjual), lalu trust green dulu.
export function sortCashoutRows(rows: CashoutRow[]): CashoutRow[] {
  return [...rows].sort((a, b) => b.last - a.last || trustRank(a.trustScore) - trustRank(b.trustScore))
}

export function mapCashout(
  tickers: CgTicker[],
  asset: Asset,
  nowSec: number,
  scope: CashoutScope = 'all',
): CashoutResponse {
  const featuredIds = new Set<string>(FEATURED_EXCHANGES.map((e) => e.id))
  const best = new Map<string, CashoutRow>()
  for (const t of tickers) {
    if (t.target !== 'IDR' || t.is_stale || t.is_anomaly) continue
    if (!Number.isFinite(t.last) || t.last <= 0) continue
    if (scope === 'featured' && !featuredIds.has(t.market.identifier)) continue
    const row: CashoutRow = {
      exchangeId: t.market.identifier,
      exchangeName: t.market.name,
      last: t.last,
      // volume = volume 24 jam dalam satuan aset dasar (USDC atau USDT).
      volume24h: round(t.volume, 2),
      spreadPct: t.bid_ask_spread_percentage === null ? null : round(t.bid_ask_spread_percentage, 2),
      trustScore: normalizeTrust(t.trust_score),
      tradeUrl: t.trade_url,
      lastTradedAt: toIsoSeconds(t.last_traded_at),
    }
    // Satu baris per exchange: ambil pasangan dengan volume terbesar.
    const prev = best.get(row.exchangeId)
    if (!prev || row.volume24h > prev.volume24h) best.set(row.exchangeId, row)
  }
  const missing = scope === 'featured' ? FEATURED_EXCHANGES.filter((e) => !best.has(e.id)).map((e) => e.id) : []
  return {
    asset,
    target: 'IDR',
    scope,
    updatedAt: nowSec,
    rows: sortCashoutRows([...best.values()]),
    missing,
    notListed: NOT_LISTED_EXCHANGES,
    source: SOURCE,
    attribution: ATTRIBUTION,
  }
}

// ---------- Klien HTTP dengan timeout dan cache in-memory ----------

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export interface CoinGeckoDeps {
  env: CgEnv
  fetch?: FetchLike
  now?: () => number
  timeoutMs?: number
}

type CacheEntry = { expiresAt: number; value: Promise<unknown> }

export function createCoinGecko({ env, fetch: f = fetch, now = Date.now, timeoutMs = 8000 }: CoinGeckoDeps) {
  // Cache per instance serverless. Tidak dibagi antar instance; CDN Vercel (s-maxage) adalah lapisan utama.
  const cache = new Map<string, CacheEntry>()

  async function getJson<T>(path: string, params: Record<string, string>, ttlMs: number): Promise<T> {
    const url = new URL(env.CG_BASE_URL.replace(/\/$/, '') + path)
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
    const key = url.toString()
    const hit = cache.get(key)
    if (hit && hit.expiresAt > now()) return hit.value as Promise<T>

    const value = (async () => {
      let res: Response
      try {
        res = await f(key, {
          headers: { accept: 'application/json', 'x-cg-demo-api-key': env.CG_DEMO_API_KEY },
          signal: AbortSignal.timeout(timeoutMs),
        })
      } catch (e) {
        throw new UpstreamError(`fetch gagal: ${(e as Error).name}`)
      }
      if (!res.ok) throw new UpstreamError(`CoinGecko HTTP ${res.status}`, res.status)
      return (await res.json()) as T
    })()
    cache.set(key, { expiresAt: now() + ttlMs, value })
    // Respons gagal tidak disimpan supaya permintaan berikutnya mencoba lagi.
    value.catch(() => cache.delete(key))
    return value
  }

  const simplePrice = () =>
    // Satu panggilan untuk USDC dan USDT di semua mata uang; cache dipakai bersama oleh prices dan saldo.
    getJson<CgSimplePrice>(
      '/simple/price',
      {
        ids: 'usd-coin,tether',
        vs_currencies: 'idr,hkd,twd,myr,sgd,krw,sar,usd',
        include_last_updated_at: 'true',
      },
      60_000,
    )

  const marketChart = (asset: Asset, days: number) =>
    getJson<CgMarketChart>(`/coins/${COIN_ID[asset]}/market_chart`, { vs_currency: 'idr', days: String(days) }, 3_600_000)

  return {
    async prices(currency: Currency) {
      return mapPrices(await simplePrice(), currency)
    },
    async idrRates() {
      return idrRates(await simplePrice())
    },
    async chart(days: number, asset: Asset = 'usdc') {
      return mapChart(await marketChart(asset, days), days, asset)
    },
    /** Titik harga IDR per jam 90 hari terakhir, untuk kurs saat transfer dibuat (Analytics). */
    async history(asset: Asset) {
      return (await marketChart(asset, 90)).prices ?? []
    },
    async cashout(asset: Asset, scope: CashoutScope = 'featured') {
      const all: CgTicker[] = []
      if (scope === 'featured') {
        // Satu panggilan per exchange dengan exchange_ids, supaya pasangan IDR yang volumenya kecil
        // tidak terlewat di halaman ticker global.
        for (const ex of FEATURED_EXCHANGES) {
          const raw = await getJson<CgTickers>(`/coins/${COIN_ID[asset]}/tickers`, { exchange_ids: ex.id }, 300_000)
          all.push(...(raw.tickers ?? []))
        }
      } else {
        // Tickers berhalaman 100 item. Ambil maksimal 2 halaman, berhenti bila halaman pertama kurang dari 100.
        for (let page = 1; page <= 2; page++) {
          const raw = await getJson<CgTickers>(`/coins/${COIN_ID[asset]}/tickers`, { page: String(page) }, 300_000)
          all.push(...(raw.tickers ?? []))
          if ((raw.tickers ?? []).length < 100) break
        }
      }
      return mapCashout(all, asset, Math.floor(now() / 1000), scope)
    },
  }
}

export type CoinGecko = ReturnType<typeof createCoinGecko>
```

### `server/lib/rate-limit.ts`

```
import type { MiddlewareHandler } from 'hono'

// Batas per IP per instance (fixed window). Tanpa DB, hitungan tidak dibagi antar instance
// serverless, jadi ini hanya rem darurat, bukan rate limit global.
export function rateLimit(opts: { windowMs: number; max: number; now?: () => number }): MiddlewareHandler {
  const now = opts.now ?? Date.now
  const hits = new Map<string, { count: number; resetAt: number }>()
  return async (c, next) => {
    const ip =
      c.req.header('x-real-ip') ?? c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
    const t = now()
    if (hits.size > 10_000) {
      for (const [k, v] of hits) if (v.resetAt <= t) hits.delete(k)
    }
    const entry = hits.get(ip)
    if (!entry || entry.resetAt <= t) {
      hits.set(ip, { count: 1, resetAt: t + opts.windowMs })
    } else if (++entry.count > opts.max) {
      c.header('Retry-After', String(Math.ceil((entry.resetAt - t) / 1000)))
      c.header('Cache-Control', 'no-store')
      return c.json({ error: 'RATE_LIMITED' }, 429)
    }
    await next()
  }
}
```

### `server/lib/relay.ts`

```
import { createHash } from 'node:crypto'
import {
  ComputeBudgetInstruction,
  ComputeBudgetProgram,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  VersionedTransaction,
  type Connection,
} from '@solana/web3.js'
import { ASSOCIATED_TOKEN_PROGRAM_ID, TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync } from '@solana/spl-token'

// ---------- Discriminator Anchor ----------
// Anchor memakai 8 byte pertama sha256("<namespace>:<Nama>") sebagai discriminator.
// Dihitung saat modul dimuat, bukan ditulis sebagai angka.
export const anchorDiscriminator = (preimage: string): Buffer =>
  createHash('sha256').update(preimage).digest().subarray(0, 8)

/** sha256("account:Transfer")[0..8], prefix data akun Transfer. */
export const TRANSFER_ACCOUNT_DISCRIMINATOR = anchorDiscriminator('account:Transfer')
/** sha256("global:claim")[0..8], prefix data instruksi claim (claim tidak punya argumen). */
export const CLAIM_IX_DISCRIMINATOR = anchorDiscriminator('global:claim')

// ---------- Layout akun Transfer ----------
// discriminator 8 | sender 32 | claim_pubkey 32 | mint 32 | amount u64 LE | created_at i64 LE
// | expires_at i64 LE | status u8 | bump u8  => total 130 byte
export const TRANSFER_ACCOUNT_SIZE = 8 + 32 + 32 + 32 + 8 + 8 + 8 + 1 + 1
export const TransferStatus = { Open: 0, Claimed: 1, Refunded: 2 } as const

export interface TransferAccount {
  sender: PublicKey
  claimPubkey: PublicKey
  mint: PublicKey
  amount: bigint
  createdAt: bigint
  expiresAt: bigint
  status: number
  bump: number
}

export function decodeTransferAccount(data: Uint8Array): TransferAccount {
  const buf = Buffer.from(data)
  if (buf.length < TRANSFER_ACCOUNT_SIZE) throw new RelayError('INVALID_TX', 400, 'ukuran akun Transfer salah')
  if (!buf.subarray(0, 8).equals(TRANSFER_ACCOUNT_DISCRIMINATOR)) {
    throw new RelayError('INVALID_TX', 400, 'discriminator akun bukan Transfer')
  }
  let o = 8
  const key = () => {
    const k = new PublicKey(buf.subarray(o, o + 32))
    o += 32
    return k
  }
  const sender = key()
  const claimPubkey = key()
  const mint = key()
  const amount = buf.readBigUInt64LE(o)
  const createdAt = buf.readBigInt64LE(o + 8)
  const expiresAt = buf.readBigInt64LE(o + 16)
  const status = buf.readUInt8(o + 24)
  const bump = buf.readUInt8(o + 25)
  return { sender, claimPubkey, mint, amount, createdAt, expiresAt, status, bump }
}

/** Dipakai test dan skrip untuk membuat data akun Transfer tiruan. */
export function encodeTransferAccount(a: TransferAccount): Buffer {
  const buf = Buffer.alloc(TRANSFER_ACCOUNT_SIZE)
  TRANSFER_ACCOUNT_DISCRIMINATOR.copy(buf, 0)
  a.sender.toBuffer().copy(buf, 8)
  a.claimPubkey.toBuffer().copy(buf, 40)
  a.mint.toBuffer().copy(buf, 72)
  buf.writeBigUInt64LE(a.amount, 104)
  buf.writeBigInt64LE(a.createdAt, 112)
  buf.writeBigInt64LE(a.expiresAt, 120)
  buf.writeUInt8(a.status, 128)
  buf.writeUInt8(a.bump, 129)
  return buf
}

// ---------- Error ----------
export type RelayErrorCode =
  | 'INVALID_TX'
  | 'WRONG_FEE_PAYER'
  | 'FORBIDDEN_INSTRUCTION'
  | 'NOT_OPEN'
  | 'EXPIRED'
  | 'SIMULATION_FAILED'
  | 'RPC_ERROR'

export class RelayError extends Error {
  constructor(
    readonly code: RelayErrorCode,
    readonly status: 400 | 422 | 502,
    readonly detail?: string,
    readonly logs?: string[],
    readonly signature?: string,
  ) {
    super(`${code}${detail ? `: ${detail}` : ''}`)
  }
}

// ---------- Batas keamanan ----------
export const LIMITS = {
  /** Transaksi Solana maksimal 1232 byte, base64 sekitar 1644 karakter. */
  maxTxBase64Length: 1700,
  maxComputeUnitLimit: 400_000,
  /** Relayer yang membayar priority fee, jadi harga per CU dibatasi. */
  maxComputeUnitPriceMicroLamports: 50_000n,
  confirmTimeoutMs: 30_000,
  confirmPollMs: 1_000,
} as const

// Urutan akun instruksi claim. Harus sama dengan urutan field struct Claim di program
// (cocokkan dengan src/idl/kirpul_escrow.json setelah anchor build).
export const CLAIM_ACCOUNTS = {
  claim: 0,
  payer: 1,
  recipient: 2,
  transfer: 3,
  sender: 4,
  mint: 5,
  vault: 6,
  recipientToken: 7,
  tokenProgram: 8,
  associatedTokenProgram: 9,
  systemProgram: 10,
} as const
const CLAIM_ACCOUNT_COUNT = 11

/** Data instruksi CreateIdempotent milik Associated Token Program adalah satu byte bernilai 1. */
const ATA_CREATE_IDEMPOTENT = 1

export interface RelayConfig {
  relayer: PublicKey
  programId: PublicKey
  /** Mint yang boleh diklaim lewat relayer: USDC dan, bila diisi, USDT. */
  mints: PublicKey[]
}

export interface ClaimTxInfo {
  claim: PublicKey
  recipient: PublicKey
  transfer: PublicKey
  sender: PublicKey
  mint: PublicKey
}

export function decodeTxBase64(b64: string): Transaction {
  if (b64.length === 0 || b64.length > LIMITS.maxTxBase64Length || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) {
    throw new RelayError('INVALID_TX', 400, 'bukan base64 atau terlalu panjang')
  }
  const raw = Buffer.from(b64, 'base64')
  let version: ReturnType<typeof VersionedTransaction.deserialize>['version']
  try {
    version = VersionedTransaction.deserialize(raw).version
  } catch {
    throw new RelayError('INVALID_TX', 400, 'gagal decode transaksi')
  }
  if (version !== 'legacy') throw new RelayError('INVALID_TX', 400, 'hanya transaksi legacy yang diterima')
  try {
    return Transaction.from(raw)
  } catch {
    throw new RelayError('INVALID_TX', 400, 'gagal decode transaksi legacy')
  }
}

const eq = (a: PublicKey | undefined, b: PublicKey) => !!a && a.equals(b)

function checkComputeBudget(ix: TransactionInstruction, seen: Set<string>) {
  let type: string
  try {
    type = ComputeBudgetInstruction.decodeInstructionType(ix)
  } catch {
    throw new RelayError('FORBIDDEN_INSTRUCTION', 400, 'instruksi ComputeBudget tidak dikenal')
  }
  if (seen.has(type)) throw new RelayError('FORBIDDEN_INSTRUCTION', 400, `${type} ganda`)
  seen.add(type)
  if (type === 'SetComputeUnitLimit') {
    const { units } = ComputeBudgetInstruction.decodeSetComputeUnitLimit(ix)
    if (units > LIMITS.maxComputeUnitLimit) throw new RelayError('FORBIDDEN_INSTRUCTION', 400, 'compute unit limit terlalu besar')
  } else if (type === 'SetComputeUnitPrice') {
    const { microLamports } = ComputeBudgetInstruction.decodeSetComputeUnitPrice(ix)
    if (BigInt(microLamports) > LIMITS.maxComputeUnitPriceMicroLamports) {
      throw new RelayError('FORBIDDEN_INSTRUCTION', 400, 'priority fee terlalu besar')
    }
  } else {
    throw new RelayError('FORBIDDEN_INSTRUCTION', 400, `ComputeBudget ${type} tidak diizinkan`)
  }
}

/**
 * Pemeriksaan statis tanpa RPC: fee payer, daftar instruksi yang diizinkan, dan akun claim.
 * Program on-chain tetap menjadi penjaga utama; pemeriksaan ini mencegah relayer membayar fee
 * untuk transaksi yang bukan klaim Kirpul.
 */
export function validateClaimTx(tx: Transaction, cfg: RelayConfig): ClaimTxInfo {
  if (!eq(tx.feePayer, cfg.relayer)) throw new RelayError('WRONG_FEE_PAYER', 400)
  if (!tx.recentBlockhash) throw new RelayError('INVALID_TX', 400, 'recentBlockhash kosong')

  const claimIxs = tx.instructions.filter((ix) => ix.programId.equals(cfg.programId))
  if (claimIxs.length !== 1) throw new RelayError('INVALID_TX', 400, 'harus tepat satu instruksi claim')
  const claimIx = claimIxs[0]!
  if (!Buffer.from(claimIx.data).equals(CLAIM_IX_DISCRIMINATOR)) {
    throw new RelayError('FORBIDDEN_INSTRUCTION', 400, 'instruksi program bukan claim')
  }
  if (claimIx.keys.length !== CLAIM_ACCOUNT_COUNT) throw new RelayError('INVALID_TX', 400, 'jumlah akun claim salah')
  const k = (i: number) => claimIx.keys[i]!
  const A = CLAIM_ACCOUNTS
  const claim = k(A.claim).pubkey
  const recipient = k(A.recipient).pubkey
  const transfer = k(A.transfer).pubkey
  const sender = k(A.sender).pubkey
  const mint = k(A.mint).pubkey

  if (!k(A.claim).isSigner) throw new RelayError('INVALID_TX', 400, 'akun claim harus signer')
  if (!eq(k(A.payer).pubkey, cfg.relayer) || !k(A.payer).isSigner) {
    throw new RelayError('WRONG_FEE_PAYER', 400, 'payer claim harus relayer')
  }
  if (!cfg.mints.some((m) => m.equals(mint))) throw new RelayError('INVALID_TX', 400, 'mint tidak diizinkan')
  const [pda] = PublicKey.findProgramAddressSync([Buffer.from('transfer'), claim.toBuffer()], cfg.programId)
  if (!transfer.equals(pda)) throw new RelayError('INVALID_TX', 400, 'PDA transfer tidak cocok dengan claim')
  const vault = getAssociatedTokenAddressSync(mint, transfer, true)
  if (!k(A.vault).pubkey.equals(vault)) throw new RelayError('INVALID_TX', 400, 'vault salah')
  const recipientAta = getAssociatedTokenAddressSync(mint, recipient, true)
  if (!k(A.recipientToken).pubkey.equals(recipientAta)) throw new RelayError('INVALID_TX', 400, 'ATA penerima salah')
  if (
    !k(A.tokenProgram).pubkey.equals(TOKEN_PROGRAM_ID) ||
    !k(A.associatedTokenProgram).pubkey.equals(ASSOCIATED_TOKEN_PROGRAM_ID) ||
    !k(A.systemProgram).pubkey.equals(SystemProgram.programId)
  ) {
    throw new RelayError('INVALID_TX', 400, 'program token, ATA, atau system salah')
  }

  const budgetSeen = new Set<string>()
  let ataCount = 0
  for (const ix of tx.instructions) {
    if (ix === claimIx) continue
    if (ix.programId.equals(ComputeBudgetProgram.programId)) {
      checkComputeBudget(ix, budgetSeen)
      continue
    }
    if (ix.programId.equals(ASSOCIATED_TOKEN_PROGRAM_ID)) {
      // Hanya CreateIdempotent untuk ATA penerima yang sama dengan instruksi claim.
      const data = Buffer.from(ix.data)
      if (data.length !== 1 || data[0] !== ATA_CREATE_IDEMPOTENT || ix.keys.length !== 6 || ++ataCount > 1) {
        throw new RelayError('FORBIDDEN_INSTRUCTION', 400, 'instruksi ATA tidak diizinkan')
      }
      const [payer, ata, owner, ataMint, sys, tok] = ix.keys.map((m) => m.pubkey)
      if (
        !eq(payer, cfg.relayer) ||
        !eq(ata, recipientAta) ||
        !eq(owner, recipient) ||
        !eq(ataMint, mint) ||
        !eq(sys, SystemProgram.programId) ||
        !eq(tok, TOKEN_PROGRAM_ID)
      ) {
        throw new RelayError('FORBIDDEN_INSTRUCTION', 400, 'akun instruksi ATA tidak cocok')
      }
      continue
    }
    throw new RelayError('FORBIDDEN_INSTRUCTION', 400, `program ${ix.programId.toBase58()} tidak diizinkan`)
  }

  // Hanya dua penanda tangan: relayer (fee payer) dan kunci klaim.
  const signers = tx.signatures.map((s) => s.publicKey)
  if (signers.length !== 2 || !signers.some((s) => s.equals(claim))) {
    throw new RelayError('INVALID_TX', 400, 'penanda tangan harus relayer dan kunci klaim saja')
  }
  const claimSig = tx.signatures.find((s) => s.publicKey.equals(claim))
  if (!claimSig?.signature) throw new RelayError('INVALID_TX', 400, 'tanda tangan kunci klaim tidak ada')
  if (!tx.verifySignatures(false)) throw new RelayError('INVALID_TX', 400, 'tanda tangan tidak valid')

  return { claim, recipient, transfer, sender, mint }
}

export function checkTransferState(
  owner: PublicKey,
  data: Uint8Array,
  info: ClaimTxInfo,
  cfg: RelayConfig,
  nowSec: number,
): TransferAccount {
  if (!owner.equals(cfg.programId)) throw new RelayError('INVALID_TX', 400, 'akun Transfer bukan milik program')
  const t = decodeTransferAccount(data)
  if (!t.claimPubkey.equals(info.claim)) throw new RelayError('INVALID_TX', 400, 'claim_pubkey tidak cocok')
  if (!t.mint.equals(info.mint) || !cfg.mints.some((m) => m.equals(t.mint))) throw new RelayError('INVALID_TX', 400, 'mint akun tidak cocok')
  if (!t.sender.equals(info.sender)) throw new RelayError('INVALID_TX', 400, 'akun sender tidak cocok')
  if (t.status !== TransferStatus.Open) throw new RelayError('NOT_OPEN', 400)
  if (t.expiresAt <= BigInt(nowSec)) throw new RelayError('EXPIRED', 400)
  return t
}

// ---------- Alur lengkap ----------

/** Subset Connection yang dipakai, supaya mudah di-mock di test. */
export type RelayRpc = Pick<
  Connection,
  'getAccountInfo' | 'simulateTransaction' | 'sendRawTransaction' | 'getSignatureStatuses'
>

export interface RelayDeps {
  rpc: RelayRpc
  relayer: Keypair
  programId: PublicKey
  usdcMint: PublicKey
  /** Opsional. Bila ada, klaim transfer USDT juga diterima. */
  usdtMint?: PublicKey
  now?: () => number
  sleep?: (ms: number) => Promise<void>
}

// Kunci per transfer PDA yang sedang diproses di instance ini, mencegah klaim ganda bersamaan.
const inFlight = new Set<string>()

const rpcCall = async <T>(fn: () => Promise<T>): Promise<T> => {
  try {
    return await fn()
  } catch (e) {
    if (e instanceof RelayError) throw e
    throw new RelayError('RPC_ERROR', 502, (e as Error).message?.slice(0, 200))
  }
}

export async function relayClaim(txBase64: string, deps: RelayDeps): Promise<{ signature: string }> {
  const now = deps.now ?? Date.now
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)))
  const cfg: RelayConfig = {
    relayer: deps.relayer.publicKey,
    programId: deps.programId,
    mints: deps.usdtMint ? [deps.usdcMint, deps.usdtMint] : [deps.usdcMint],
  }

  const tx = decodeTxBase64(txBase64)
  const originalMessage = tx.serializeMessage()
  const info = validateClaimTx(tx, cfg)

  const lockKey = info.transfer.toBase58()
  if (inFlight.has(lockKey)) throw new RelayError('NOT_OPEN', 400, 'klaim sedang diproses')
  inFlight.add(lockKey)
  try {
    const acc = await rpcCall(() => deps.rpc.getAccountInfo(info.transfer, 'confirmed'))
    if (!acc) throw new RelayError('INVALID_TX', 400, 'akun Transfer tidak ditemukan')
    checkTransferState(acc.owner, acc.data, info, cfg, Math.floor(now() / 1000))

    tx.partialSign(deps.relayer)
    // partialSign tidak boleh mengubah isi pesan yang sudah ditandatangani klien.
    if (!tx.serializeMessage().equals(originalMessage)) throw new RelayError('INVALID_TX', 400, 'pesan berubah saat ditandatangani')
    const raw = tx.serialize({ requireAllSignatures: true, verifySignatures: true })

    // Simulasi dengan sigVerify agar tanda tangan ikut dicek; blockhash klien tidak diganti.
    const sim = await rpcCall(() =>
      deps.rpc.simulateTransaction(VersionedTransaction.deserialize(raw), {
        sigVerify: true,
        replaceRecentBlockhash: false,
        commitment: 'confirmed',
      }),
    )
    if (sim.value.err) {
      throw new RelayError('SIMULATION_FAILED', 422, JSON.stringify(sim.value.err), (sim.value.logs ?? []).slice(-30))
    }

    const signature = await rpcCall(() => deps.rpc.sendRawTransaction(raw, { skipPreflight: true, maxRetries: 5 }))

    // Konfirmasi tingkat 'confirmed' dengan polling, batas waktu 30 detik.
    const maxPolls = Math.ceil(LIMITS.confirmTimeoutMs / LIMITS.confirmPollMs)
    for (let i = 0; i < maxPolls; i++) {
      const { value } = await rpcCall(() => deps.rpc.getSignatureStatuses([signature]))
      const st = value[0]
      if (st?.err) throw new RelayError('RPC_ERROR', 502, 'transaksi gagal on-chain', undefined, signature)
      if (st?.confirmationStatus === 'confirmed' || st?.confirmationStatus === 'finalized') return { signature }
      await sleep(LIMITS.confirmPollMs)
    }
    throw new RelayError('RPC_ERROR', 502, 'batas waktu konfirmasi', undefined, signature)
  } finally {
    inFlight.delete(lockKey)
  }
}
```

### `server/routes/cashout.ts`

```
import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { ASSETS, CASHOUT_SCOPES, type CoinGecko } from '../lib/coingecko'
import { upstreamFail } from './shared'

export const CashoutQuery = z.object({
  asset: z
    .string()
    .default('usdc')
    .transform((v) => v.toLowerCase())
    .pipe(z.enum(ASSETS)),
  // featured = Indodax dan Tokocrypto (default); all = semua exchange dengan pasangan IDR.
  scope: z.enum(CASHOUT_SCOPES).default('featured'),
})

export function cashoutRoute(getCg: () => CoinGecko) {
  return new Hono().get(
    '/',
    zValidator('query', CashoutQuery, (r, c) => {
      if (!r.success) {
        const bad = r.error.issues.some((i) => i.path[0] === 'scope')
        return c.json({ error: bad ? 'INVALID_SCOPE' : 'INVALID_ASSET' }, 400)
      }
    }),
    async (c) => {
      const { asset, scope } = c.req.valid('query')
      // getCg() di luar try: env yang salah diteruskan ke onError (500 SERVER_MISCONFIGURED).
      const cg = getCg()
      try {
        const body = await cg.cashout(asset, scope)
        c.header('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=300')
        return c.json(body, 200)
      } catch (e) {
        return upstreamFail(c, e)
      }
    },
  )
}
```

### `server/routes/chain.ts`

```
import { Hono, type Context } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { PublicKey } from '@solana/web3.js'
import type { CoinGecko } from '../lib/coingecko'
import { ChainError, getAnalytics, getPortfolio, type ChainDeps } from '../lib/chain'
import { rateLimit } from '../lib/rate-limit'

const pubkey = z.string().transform((v, ctx) => {
  try {
    return new PublicKey(v)
  } catch {
    ctx.addIssue({ code: 'custom', message: 'bukan public key' })
    return z.NEVER
  }
})

export const PortfolioQuery = z.object({ owner: pubkey })

export const AnalyticsQuery = z.object({
  sender: pubkey,
  months: z.coerce.number().int().min(1).max(12).default(6),
  // Offset zona waktu dalam menit untuk pengelompokan bulan. Default WIB (UTC+7).
  tz: z.coerce.number().int().min(-720).max(840).default(420),
})

function chainFail(c: Context, e: unknown) {
  c.header('Cache-Control', 'no-store')
  if (e instanceof ChainError) {
    console.error('[chain]', e.message)
    return c.json({ error: 'RPC_ERROR' as const }, 502)
  }
  throw e
}

export interface ChainRouteOpts {
  rateLimitMax?: number
  now?: () => number
}

/** GET /api/portfolio: saldo USDC dan USDT satu wallet dalam IDR, untuk kartu saldo Home. */
export function portfolioRoute(getDeps: () => ChainDeps, getCg: () => CoinGecko, opts: ChainRouteOpts = {}) {
  return new Hono().get(
    '/',
    rateLimit({ windowMs: 60_000, max: opts.rateLimitMax ?? 60 }),
    zValidator('query', PortfolioQuery, (r, c) => {
      if (!r.success) return c.json({ error: 'INVALID_OWNER' }, 400)
    }),
    async (c) => {
      const { owner } = c.req.valid('query')
      // Saldo berubah setelah tiap transaksi; frontend meng-invalidate query ini, jadi CDN tidak boleh menyimpan.
      c.header('Cache-Control', 'no-store')
      const deps = getDeps()
      const cg = getCg()
      try {
        return c.json(await getPortfolio(owner, deps, cg), 200)
      } catch (e) {
        return chainFail(c, e)
      }
    },
  )
}

/** GET /api/analytics: ringkasan kiriman satu pengirim, dihitung dari akun Transfer di chain. */
export function analyticsRoute(getDeps: () => ChainDeps, getCg: () => CoinGecko, opts: ChainRouteOpts = {}) {
  const now = opts.now ?? Date.now
  return new Hono().get(
    '/',
    // Lebih mahal (getProgramAccounts + baca transaksi klaim), jadi batasnya lebih ketat.
    rateLimit({ windowMs: 60_000, max: opts.rateLimitMax ?? 20 }),
    zValidator('query', AnalyticsQuery, (r, c) => {
      if (!r.success) {
        const field = r.error.issues[0]?.path[0]
        const error = field === 'months' ? 'INVALID_MONTHS' : field === 'tz' ? 'INVALID_TZ' : 'INVALID_SENDER'
        return c.json({ error }, 400)
      }
    }),
    async (c) => {
      const { sender, months, tz } = c.req.valid('query')
      c.header('Cache-Control', 'no-store')
      const deps = getDeps()
      const cg = getCg()
      try {
        const body = await getAnalytics(sender, deps, cg, {
          nowSec: Math.floor(now() / 1000),
          months,
          tzOffsetMin: tz,
        })
        return c.json(body, 200)
      } catch (e) {
        return chainFail(c, e)
      }
    },
  )
}
```

### `server/routes/chart.ts`

```
import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { ASSETS, type CoinGecko } from '../lib/coingecko'
import { upstreamFail } from './shared'

// Kontrak memakai days=30. 7 dan 90 diizinkan untuk eksperimen, default 30.
export const ChartQuery = z.object({
  days: z.enum(['7', '30', '90']).default('30').transform(Number),
  asset: z
    .string()
    .default('usdc')
    .transform((v) => v.toLowerCase())
    .pipe(z.enum(ASSETS)),
})

export function chartRoute(getCg: () => CoinGecko) {
  return new Hono().get(
    '/',
    zValidator('query', ChartQuery, (r, c) => {
      if (!r.success) {
        const bad = r.error.issues.some((i) => i.path[0] === 'asset')
        return c.json({ error: bad ? 'INVALID_ASSET' : 'INVALID_DAYS' }, 400)
      }
    }),
    async (c) => {
      const { days, asset } = c.req.valid('query')
      // getCg() di luar try: env yang salah diteruskan ke onError (500 SERVER_MISCONFIGURED).
      const cg = getCg()
      try {
        const body = await cg.chart(days, asset)
        c.header('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=600')
        return c.json(body, 200)
      } catch (e) {
        return upstreamFail(c, e)
      }
    },
  )
}
```

### `server/routes/prices.ts`

```
import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { CURRENCIES, type CoinGecko } from '../lib/coingecko'
import { upstreamFail } from './shared'

export const PricesQuery = z.object({
  // Huruf kecil diterima lalu dinormalisasi ke huruf besar.
  currency: z
    .string()
    .transform((v) => v.toUpperCase())
    .pipe(z.enum(CURRENCIES)),
})

export function pricesRoute(getCg: () => CoinGecko) {
  return new Hono().get(
    '/',
    zValidator('query', PricesQuery, (r, c) => {
      if (!r.success) return c.json({ error: 'INVALID_CURRENCY' }, 400)
    }),
    async (c) => {
      const { currency } = c.req.valid('query')
      // getCg() di luar try: env yang salah diteruskan ke onError (500 SERVER_MISCONFIGURED).
      const cg = getCg()
      try {
        const body = await cg.prices(currency)
        c.header('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=60')
        return c.json(body, 200)
      } catch (e) {
        return upstreamFail(c, e)
      }
    },
  )
}
```

### `server/routes/relay.ts`

```
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { z } from 'zod'
import { LIMITS, RelayError, relayClaim, type RelayDeps } from '../lib/relay'
import { rateLimit } from '../lib/rate-limit'

export const RelayBody = z.strictObject({
  tx: z.string().min(1).max(LIMITS.maxTxBase64Length),
})

const invalidBody = { error: 'INVALID_BODY' as const }

export function relayRoute(getDeps: () => RelayDeps, opts: { rateLimitMax?: number } = {}) {
  return new Hono().post(
    '/',
    // Body JSON berisi satu transaksi base64; 4 KB sudah longgar.
    bodyLimit({ maxSize: 4 * 1024, onError: (c) => c.json(invalidBody, 400) }),
    rateLimit({ windowMs: 60_000, max: opts.rateLimitMax ?? 10 }),
    async (c) => {
      c.header('Cache-Control', 'no-store')
      let parsed: z.infer<typeof RelayBody>
      try {
        const r = RelayBody.safeParse(await c.req.json())
        if (!r.success) return c.json(invalidBody, 400)
        parsed = r.data
      } catch {
        return c.json(invalidBody, 400)
      }

      // getDeps() di luar try: env relayer yang salah menjadi 500 SERVER_MISCONFIGURED lewat onError.
      const deps = getDeps()
      try {
        const result = await relayClaim(parsed.tx, deps)
        return c.json(result, 200)
      } catch (e) {
        if (e instanceof RelayError) {
          if (e.status >= 500) console.error('[relay]', e.message)
          if (e.code === 'SIMULATION_FAILED') return c.json({ error: e.code, logs: e.logs ?? [] }, 422)
          if (e.status === 502) {
            return c.json(e.signature ? { error: e.code, signature: e.signature } : { error: e.code }, 502)
          }
          return c.json({ error: e.code }, 400)
        }
        console.error('[relay] tak terduga', e instanceof Error ? e.message : e)
        return c.json({ error: 'RPC_ERROR' as const }, 502)
      }
    },
  )
}
```

### `server/routes/shared.ts`

```
import type { Context } from 'hono'

// Error upstream tidak pernah di-cache CDN dan tidak membocorkan detail (termasuk URL berisi kunci).
export function upstreamFail(c: Context, e: unknown) {
  console.error('[upstream]', e instanceof Error ? e.message : e)
  c.header('Cache-Control', 'no-store')
  return c.json({ error: 'UPSTREAM_ERROR' as const }, 502)
}
```

### `server/test/chain.test.ts`

```
import { describe, expect, it, vi } from 'vitest'
import {
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from '@solana/web3.js'
import { ASSOCIATED_TOKEN_PROGRAM_ID, TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync } from '@solana/spl-token'
import {
  ChainError,
  getAnalytics,
  getPortfolio,
  lastMonths,
  monthKey,
  priceAt,
  recipientFromTx,
  summarize,
  tokenAmountOf,
  type ChainDeps,
  type ChainRpc,
} from '../lib/chain'
import { CLAIM_IX_DISCRIMINATOR, TransferStatus, encodeTransferAccount } from '../lib/relay'
import type { CoinGecko } from '../lib/coingecko'
import { createApp } from '../app'

const programId = Keypair.generate().publicKey
const usdcMint = Keypair.generate().publicKey
const usdtMint = Keypair.generate().publicKey
const relayer = Keypair.generate()
const sender = Keypair.generate().publicKey
// 14 Des 2026 12:00 UTC
const NOW_SEC = 1_797_249_600
const HOUR = 3_600_000

/** Data akun SPL Token minimal: mint 32 | owner 32 | amount u64 LE. */
function tokenAccountData(amount: bigint) {
  const buf = Buffer.alloc(165)
  buf.writeBigUInt64LE(amount, 64)
  return buf
}

function fakeCg(opts: { fail?: boolean } = {}): CoinGecko {
  const history = (base: number): Array<[number, number]> =>
    Array.from({ length: 90 * 24 }, (_, i) => [NOW_SEC * 1000 - (90 * 24 - i) * HOUR, base + i * 0.01] as [number, number])
  return {
    idrRates: vi.fn(async () => {
      if (opts.fail) throw new Error('CoinGecko HTTP 429')
      return { usdc: 16_200, usdt: 16_250, lastUpdatedAt: NOW_SEC - 30 }
    }),
    history: vi.fn(async (asset: 'usdc' | 'usdt') => {
      if (opts.fail) throw new Error('CoinGecko HTTP 429')
      return history(asset === 'usdc' ? 16_000 : 16_100)
    }),
  } as unknown as CoinGecko
}

function claimTx(claim: Keypair, recipient: PublicKey, transfer: PublicKey) {
  const ix = new TransactionInstruction({
    programId,
    data: CLAIM_IX_DISCRIMINATOR,
    keys: [
      { pubkey: claim.publicKey, isSigner: true, isWritable: false },
      { pubkey: relayer.publicKey, isSigner: true, isWritable: true },
      { pubkey: recipient, isSigner: false, isWritable: false },
      { pubkey: transfer, isSigner: false, isWritable: true },
      { pubkey: sender, isSigner: false, isWritable: true },
      { pubkey: usdcMint, isSigner: false, isWritable: false },
      { pubkey: getAssociatedTokenAddressSync(usdcMint, transfer, true), isSigner: false, isWritable: true },
      { pubkey: getAssociatedTokenAddressSync(usdcMint, recipient, true), isSigner: false, isWritable: true },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
  })
  const tx = new Transaction({ feePayer: relayer.publicKey, recentBlockhash: 'EETubP5AKHgjPAhzPAFcb8BAY1hMH639CWCFTqi3hq1k' })
  tx.add(ix)
  // Bentuk yang dikembalikan getTransaction: message hasil compile, meta tanpa error.
  return { slot: 1, blockTime: NOW_SEC, transaction: { message: tx.compileMessage(), signatures: [] }, meta: { err: null } }
}

function transferAccount(opts: { mint: PublicKey; amount: bigint; createdAt: number; expiresAt: number; status: number }) {
  const claim = Keypair.generate()
  const [pda] = PublicKey.findProgramAddressSync([Buffer.from('transfer'), claim.publicKey.toBuffer()], programId)
  const data = encodeTransferAccount({
    sender,
    claimPubkey: claim.publicKey,
    mint: opts.mint,
    amount: opts.amount,
    createdAt: BigInt(opts.createdAt),
    expiresAt: BigInt(opts.expiresAt),
    status: opts.status,
    bump: 254,
  })
  return { claim, pda, entry: { pubkey: pda, account: { data, owner: programId, lamports: 1, executable: false } } }
}

describe('helper murni', () => {
  it('tokenAmountOf membaca u64 di offset 64', () => {
    expect(tokenAmountOf(tokenAccountData(12_345_678n))).toBe(12_345_678n)
    expect(() => tokenAmountOf(new Uint8Array(10))).toThrow(ChainError)
  })

  it('priceAt mengambil titik terakhir sebelum waktu, null bila sebelum titik pertama', () => {
    const pts: Array<[number, number]> = [
      [1000, 1],
      [2000, 2],
      [3000, 3],
    ]
    expect(priceAt(pts, 999)).toBeNull()
    expect(priceAt(pts, 1000)).toBe(1)
    expect(priceAt(pts, 2999)).toBe(2)
    expect(priceAt(pts, 9999)).toBe(3)
    expect(priceAt([], 5)).toBeNull()
  })

  it('monthKey memakai offset zona waktu (31 Des 20:00 UTC = Januari di WIB)', () => {
    const t = Date.UTC(2026, 11, 31, 20) / 1000
    expect(monthKey(t, 0)).toBe('2026-12')
    expect(monthKey(t, 420)).toBe('2027-01')
  })

  it('lastMonths berurutan lama ke baru dan melewati batas tahun', () => {
    expect(lastMonths(Date.UTC(2027, 1, 10) / 1000, 4, 420)).toEqual(['2026-11', '2026-12', '2027-01', '2027-02'])
  })

  it('summarize: rata-rata kurs ditimbang jumlah, per penerima, dan idrNow null bila harga tidak ada', () => {
    const base = { expiresAt: NOW_SEC + 86_400, amountBase: '0' }
    const r = summarize(
      'S',
      [
        { ...base, pda: 'a', asset: 'usdc', amount: 10, createdAt: NOW_SEC - 100, status: 'claimed', rateIdrAtSend: 16_000, recipient: 'R1' },
        { ...base, pda: 'b', asset: 'usdc', amount: 30, createdAt: NOW_SEC - 50, status: 'claimed', rateIdrAtSend: 16_400, recipient: 'R1' },
        { ...base, pda: 'c', asset: 'usdt', amount: 5, createdAt: NOW_SEC - 10, status: 'waiting', rateIdrAtSend: null, recipient: null },
      ],
      { usdc: 16_500, usdt: null },
      { nowSec: NOW_SEC, months: 3, tzOffsetMin: 420, pricesAvailable: false },
    )
    const usdc = r.averageRate.find((x) => x.asset === 'usdc')!
    // (10*16000 + 30*16400) / 40 = 16300
    expect(usdc.avgRateIdr).toBe(16_300)
    expect(usdc.diffPct).toBe(1.23)
    expect(r.averageRate.find((x) => x.asset === 'usdt')!.avgRateIdr).toBeNull()
    expect(r.perRecipient).toEqual([{ recipient: 'R1', count: 2, amount: 40, idrAtSend: 652_000, lastAt: NOW_SEC - 50 }])
    expect(r.totals).toEqual({ count: 3, amount: 45, idrAtSend: 652_000, idrNow: null })
    expect(r.monthly.map((m) => m.month)).toEqual(['2026-10', '2026-11', '2026-12'])
    expect(r.monthly[2]).toMatchObject({ count: 3, amount: 45 })
  })
})

describe('getPortfolio', () => {
  const deps = (rpc: Partial<ChainRpc>): ChainDeps => ({
    rpc: rpc as ChainRpc,
    programId,
    usdcMint,
    usdtMint,
  })

  it('saldo USDC dan USDT dalam IDR, ATA yang belum ada dianggap 0', async () => {
    const owner = Keypair.generate().publicKey
    const getMultipleAccountsInfo = vi.fn(async () => [{ data: tokenAccountData(25_500_000n) }, null])
    const r = await getPortfolio(owner, deps({ getMultipleAccountsInfo } as never), fakeCg())
    const [atas] = getMultipleAccountsInfo.mock.calls[0] as unknown as [PublicKey[]]
    expect(atas.map((a) => a.toBase58())).toEqual([
      getAssociatedTokenAddressSync(usdcMint, owner, true).toBase58(),
      getAssociatedTokenAddressSync(usdtMint, owner, true).toBase58(),
    ])
    expect(r.tokens).toMatchObject([
      { asset: 'usdc', amountBase: '25500000', amount: 25.5, priceIdr: 16_200, valueIdr: 413_100 },
      { asset: 'usdt', amountBase: '0', amount: 0, priceIdr: 16_250, valueIdr: 0 },
    ])
    expect(r.totalIdr).toBe(413_100)
    expect(r.pricesAvailable).toBe(true)
    expect(r.attribution.text).toBe('Data provided by CoinGecko')
  })

  it('tanpa USDT_MINT hanya USDC; CoinGecko gagal tetap kirim saldo dengan IDR null', async () => {
    const getMultipleAccountsInfo = vi.fn(async () => [{ data: tokenAccountData(1_000_000n) }])
    const r = await getPortfolio(
      Keypair.generate().publicKey,
      { ...deps({ getMultipleAccountsInfo } as never), usdtMint: undefined },
      fakeCg({ fail: true }),
    )
    expect(r.tokens).toHaveLength(1)
    expect(r.tokens[0]).toMatchObject({ amount: 1, priceIdr: null, valueIdr: null })
    expect(r.totalIdr).toBeNull()
    expect(r.pricesAvailable).toBe(false)
  })

  it('RPC gagal menjadi ChainError', async () => {
    const rpc = { getMultipleAccountsInfo: vi.fn(async () => Promise.reject(new Error('503'))) }
    await expect(getPortfolio(Keypair.generate().publicKey, deps(rpc as never), fakeCg())).rejects.toBeInstanceOf(
      ChainError,
    )
  })
})

describe('getAnalytics', () => {
  it('hitung dari akun Transfer: status, bulanan, kurs saat kirim, dan alamat tujuan klaim', async () => {
    const recipient = Keypair.generate().publicKey
    const claimed = transferAccount({
      mint: usdcMint,
      amount: 20_000_000n,
      createdAt: NOW_SEC - 2 * 86_400,
      expiresAt: NOW_SEC + 86_400,
      status: TransferStatus.Claimed,
    })
    const expired = transferAccount({
      mint: usdcMint,
      amount: 10_000_000n,
      createdAt: NOW_SEC - 40 * 86_400,
      expiresAt: NOW_SEC - 30 * 86_400,
      status: TransferStatus.Open,
    })
    const waiting = transferAccount({
      mint: usdtMint,
      amount: 5_000_000n,
      createdAt: NOW_SEC - 3600,
      expiresAt: NOW_SEC + 86_400,
      status: TransferStatus.Open,
    })
    const foreign = transferAccount({
      mint: Keypair.generate().publicKey,
      amount: 1n,
      createdAt: NOW_SEC,
      expiresAt: NOW_SEC + 1,
      status: TransferStatus.Open,
    })

    const rpc = {
      getProgramAccounts: vi.fn(async () => [claimed.entry, expired.entry, waiting.entry, foreign.entry]),
      getSignaturesForAddress: vi.fn(async () => [{ signature: 'SIGCLAIM', err: null }, { signature: 'SIGCREATE', err: null }]),
      getTransaction: vi.fn(async () => claimTx(claimed.claim, recipient, claimed.pda)),
    }
    const r = await getAnalytics(sender, { rpc: rpc as unknown as ChainRpc, programId, usdcMint, usdtMint }, fakeCg(), {
      nowSec: NOW_SEC,
      months: 3,
      tzOffsetMin: 420,
    })

    const [pid, cfg] = rpc.getProgramAccounts.mock.calls[0] as unknown as [PublicKey, { filters: unknown[] }]
    expect(pid.equals(programId)).toBe(true)
    expect(cfg.filters).toContainEqual({ dataSize: 130 })
    expect(cfg.filters).toContainEqual({ memcmp: { offset: 8, bytes: sender.toBase58() } })

    expect(r.transfers.map((t) => [t.asset, t.status])).toEqual([
      ['usdt', 'waiting'],
      ['usdc', 'claimed'],
      ['usdc', 'expired'],
    ])
    expect(r.statusCounts).toEqual({ waiting: 1, claimed: 1, expired: 1, refunded: 0 })
    expect(r.transfers[1]!.recipient).toBe(recipient.toBase58())
    // Hanya transfer yang diklaim yang dicari alamat tujuannya; klaim ditemukan di tanda tangan terbaru.
    expect(rpc.getSignaturesForAddress).toHaveBeenCalledOnce()
    expect(rpc.getTransaction).toHaveBeenCalledOnce()
    expect(r.perRecipient).toMatchObject([{ recipient: recipient.toBase58(), count: 1, amount: 20 }])
    expect(r.unresolvedClaims).toBe(0)
    for (const t of r.transfers) expect(t.rateIdrAtSend).toBeGreaterThan(16_000)
    expect(r.totals.count).toBe(3)
    expect(r.totals.amount).toBe(35)
    expect(r.totals.idrNow).toBe(20 * 16_200 + 10 * 16_200 + 5 * 16_250)
    expect(r.monthly).toHaveLength(3)
    expect(r.monthly.reduce((s, m) => s + m.count, 0)).toBe(3)
    expect(r.pricesAvailable).toBe(true)
  })

  it('CoinGecko gagal: analytics tetap jalan tanpa kurs', async () => {
    const t = transferAccount({
      mint: usdcMint,
      amount: 1_000_000n,
      createdAt: NOW_SEC - 10,
      expiresAt: NOW_SEC + 86_400,
      status: TransferStatus.Open,
    })
    const rpc = { getProgramAccounts: vi.fn(async () => [t.entry]) }
    const r = await getAnalytics(sender, { rpc: rpc as unknown as ChainRpc, programId, usdcMint }, fakeCg({ fail: true }), {
      nowSec: NOW_SEC,
      months: 6,
      tzOffsetMin: 420,
    })
    expect(r.pricesAvailable).toBe(false)
    expect(r.transfers[0]!.rateIdrAtSend).toBeNull()
    expect(r.totals.idrNow).toBeNull()
  })

  it('recipientFromTx mengabaikan transaksi gagal dan instruksi lain', () => {
    const claim = Keypair.generate()
    const recipient = Keypair.generate().publicKey
    const tx = claimTx(claim, recipient, Keypair.generate().publicKey)
    expect(recipientFromTx(tx as never, programId)).toBe(recipient.toBase58())
    expect(recipientFromTx({ ...tx, meta: { err: { InstructionError: [0, 'x'] } } } as never, programId)).toBeNull()
    expect(recipientFromTx(tx as never, Keypair.generate().publicKey)).toBeNull()
    expect(recipientFromTx(null, programId)).toBeNull()
  })
})

describe('GET /api/portfolio dan /api/analytics', () => {
  const chain = (rpc: Partial<ChainRpc>) => () => ({ rpc: rpc as ChainRpc, programId, usdcMint, usdtMint })
  const app = (rpc: Partial<ChainRpc>, max?: number) =>
    createApp({ coingecko: () => fakeCg(), chain: chain(rpc), rateLimitMax: max, now: () => NOW_SEC * 1000 })

  it('portfolio 200 dengan no-store', async () => {
    const rpc = { getMultipleAccountsInfo: vi.fn(async () => [null, null]) }
    const res = await app(rpc as never).request(`/api/portfolio?owner=${Keypair.generate().publicKey.toBase58()}`)
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toMatchObject({ totalIdr: 0, pricesAvailable: true })
  })

  it.each(['', 'bukan-pubkey', '0OIl'])('owner %s ditolak INVALID_OWNER', async (o) => {
    const res = await app({}).request(`/api/portfolio?owner=${o}`)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'INVALID_OWNER' })
  })

  it('RPC gagal menjadi 502 RPC_ERROR', async () => {
    const rpc = { getMultipleAccountsInfo: vi.fn(async () => Promise.reject(new Error('down'))) }
    const res = await app(rpc as never).request(`/api/portfolio?owner=${sender.toBase58()}`)
    expect(res.status).toBe(502)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toEqual({ error: 'RPC_ERROR' })
  })

  it('analytics validasi sender, months, dan tz', async () => {
    const a = app({})
    expect(await (await a.request('/api/analytics?sender=x')).json()).toEqual({ error: 'INVALID_SENDER' })
    expect(await (await a.request(`/api/analytics?sender=${sender.toBase58()}&months=13`)).json()).toEqual({
      error: 'INVALID_MONTHS',
    })
    expect(await (await a.request(`/api/analytics?sender=${sender.toBase58()}&tz=9999`)).json()).toEqual({
      error: 'INVALID_TZ',
    })
  })

  it('analytics 200 kosong untuk pengirim tanpa kiriman', async () => {
    const rpc = { getProgramAccounts: vi.fn(async () => []) }
    const res = await app(rpc as never).request(`/api/analytics?sender=${sender.toBase58()}&months=2`)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { totals: { count: number }; monthly: unknown[] }
    expect(body.totals.count).toBe(0)
    expect(body.monthly).toHaveLength(2)
  })

  it('analytics punya rate limit sendiri', async () => {
    const rpc = { getProgramAccounts: vi.fn(async () => []) }
    const a = app(rpc as never, 2)
    const url = `/api/analytics?sender=${sender.toBase58()}`
    const statuses = []
    for (let i = 0; i < 3; i++) statuses.push((await a.request(url, { headers: { 'x-real-ip': '9.9.9.9' } })).status)
    expect(statuses).toEqual([200, 200, 429])
  })

  it('env chain kosong menjadi 500 SERVER_MISCONFIGURED tanpa membocorkan nilai', async () => {
    const saved = process.env.HELIUS_RPC_URL
    delete process.env.HELIUS_RPC_URL
    const res = await createApp({ coingecko: () => fakeCg() }).request(`/api/portfolio?owner=${sender.toBase58()}`)
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'SERVER_MISCONFIGURED' })
    if (saved !== undefined) process.env.HELIUS_RPC_URL = saved
  })
})
```

### `server/test/coingecko.test.ts`

```
import { describe, expect, it, vi } from 'vitest'
import simplePrice from './fixtures/simple-price.json'
import marketChart from './fixtures/market-chart.json'
import tickersUsdc from './fixtures/tickers-usdc.json'
import {
  createCoinGecko,
  mapCashout,
  mapChart,
  mapPrices,
  sortCashoutRows,
  UpstreamError,
  type CashoutRow,
  type CgMarketChart,
  type CgTicker,
} from '../lib/coingecko'

const env = { CG_DEMO_API_KEY: 'CG-test-key-bukan-asli', CG_BASE_URL: 'https://cg.test/api/v3' }

describe('mapping CoinGecko', () => {
  it('simple/price ke bentuk kontrak /api/prices', () => {
    expect(mapPrices(simplePrice, 'HKD')).toEqual({
      currency: 'HKD',
      usdcInLocal: 7.79,
      usdcInIdr: 16212.5,
      usdtInLocal: 7.8,
      usdtInIdr: 16240,
      lastUpdatedAt: 1765700000,
      source: 'CoinGecko API',
      attribution: { text: 'Data provided by CoinGecko', url: 'https://www.coingecko.com' },
    })
  })

  it('simple/price tanpa tether: USDC tetap terkirim, USDT null', () => {
    const r = mapPrices({ 'usd-coin': simplePrice['usd-coin'] }, 'SGD')
    expect(r.usdcInLocal).toBe(1.35)
    expect(r.usdtInLocal).toBeNull()
    expect(r.usdtInIdr).toBeNull()
  })

  it('simple/price tanpa field yang dibutuhkan dianggap error upstream', () => {
    expect(() => mapPrices({ 'usd-coin': { idr: 1 } }, 'HKD')).toThrow(UpstreamError)
  })

  it('market_chart: rata-rata, harga terakhir, dan deltaPct terhadap rata-rata', () => {
    const r = mapChart(marketChart as unknown as CgMarketChart, 30)
    expect(r.vsCurrency).toBe('idr')
    expect(r.points).toHaveLength(5)
    expect(r.latest).toBe(16212.5)
    // (16050.1 + 16080.4 + 16120.0 + 16095.7 + 16212.5) / 5 = 16111.74
    expect(r.average).toBe(16111.74)
    expect(r.deltaPct).toBe(0.63)
    expect(r.source).toBe('CoinGecko API')
  })

  it('tickers: hanya IDR, tanpa stale/anomaly, urut last terbesar lalu trust green', () => {
    const r = mapCashout(tickersUsdc.tickers as CgTicker[], 'usdc', 1765700000)
    expect(r.target).toBe('IDR')
    expect(r.rows.map((x) => x.exchangeId)).toEqual(['pasar_kecil', 'toko_crypto', 'indodax'])
    expect(r.rows[2]).toEqual({
      exchangeId: 'indodax',
      exchangeName: 'Indodax',
      last: 16180,
      volume24h: 123456.7,
      spreadPct: 0.4,
      trustScore: 'green',
      tradeUrl: 'https://indodax.com/market/USDCIDR',
      lastTradedAt: '2026-12-14T08:00:00Z',
    })
    expect(r.rows[1]!.lastTradedAt).toBe('2026-12-14T07:58:30Z')
    expect(r.rows[0]!.spreadPct).toBeNull()
  })
})

describe('sort cashout', () => {
  const row = (id: string, last: number, trust: CashoutRow['trustScore']): CashoutRow => ({
    exchangeId: id,
    exchangeName: id,
    last,
    volume24h: 1,
    spreadPct: null,
    trustScore: trust,
    tradeUrl: null,
    lastTradedAt: null,
  })
  it('last terbesar dulu; bila sama, green lalu yellow lalu red lalu null', () => {
    const sorted = sortCashoutRows([
      row('a', 100, null),
      row('b', 100, 'red'),
      row('c', 200, 'yellow'),
      row('d', 100, 'green'),
      row('e', 100, 'yellow'),
    ])
    expect(sorted.map((r) => r.exchangeId)).toEqual(['c', 'd', 'e', 'b', 'a'])
  })
  it('tidak mengubah array input', () => {
    const input = [row('a', 1, 'green'), row('b', 2, 'green')]
    sortCashoutRows(input)
    expect(input[0]!.exchangeId).toBe('a')
  })
})

describe('klien CoinGecko', () => {
  const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 })

  it('mengirim header x-cg-demo-api-key dan memakai cache in-memory', async () => {
    const f = vi.fn(async (_url: string, _init?: RequestInit) => ok(simplePrice))
    const cg = createCoinGecko({ env, fetch: f })
    await cg.prices('HKD')
    await cg.prices('SGD')
    expect(f).toHaveBeenCalledTimes(1)
    const [url, init] = f.mock.calls[0]!
    expect(url).toBe(
      'https://cg.test/api/v3/simple/price?ids=usd-coin%2Ctether&vs_currencies=idr%2Chkd%2Ctwd%2Cmyr%2Csgd%2Ckrw%2Csar%2Cusd&include_last_updated_at=true',
    )
    expect(new Headers(init?.headers).get('x-cg-demo-api-key')).toBe(env.CG_DEMO_API_KEY)
    expect(init?.signal).toBeInstanceOf(AbortSignal)
  })

  it('cache kedaluwarsa setelah TTL', async () => {
    let t = 0
    const f = vi.fn(async () => ok(simplePrice))
    const cg = createCoinGecko({ env, fetch: f, now: () => t })
    await cg.prices('HKD')
    t = 61_000
    await cg.prices('HKD')
    expect(f).toHaveBeenCalledTimes(2)
  })

  it('HTTP 429 menjadi UpstreamError dan tidak disimpan di cache', async () => {
    const f = vi
      .fn<(u: string, i?: RequestInit) => Promise<Response>>()
      .mockResolvedValueOnce(new Response('{}', { status: 429 }))
      .mockResolvedValueOnce(ok(simplePrice))
    const cg = createCoinGecko({ env, fetch: f })
    await expect(cg.prices('HKD')).rejects.toBeInstanceOf(UpstreamError)
    await expect(cg.prices('HKD')).resolves.toMatchObject({ usdcInLocal: 7.79 })
  })

  it('timeout atau error jaringan menjadi UpstreamError', async () => {
    const f = vi.fn(async () => {
      throw new DOMException('aborted', 'TimeoutError')
    })
    const cg = createCoinGecko({ env, fetch: f })
    await expect(cg.chart(30)).rejects.toBeInstanceOf(UpstreamError)
  })

  it('cashout featured: satu panggilan exchange_ids per exchange, hanya Indodax dan Tokocrypto', async () => {
    const f = vi.fn(async (url: string) => {
      const id = new URL(url).searchParams.get('exchange_ids')
      return ok({ ...tickersUsdc, tickers: tickersUsdc.tickers.filter((t) => t.market.identifier === id) })
    })
    const cg = createCoinGecko({ env, fetch: f })
    const r = await cg.cashout('usdt')
    expect(f).toHaveBeenCalledTimes(2)
    expect(f.mock.calls.map((c) => new URL(c[0]).searchParams.get('exchange_ids'))).toEqual(['indodax', 'toko_crypto'])
    expect(f.mock.calls[0]![0]).toContain('/coins/tether/tickers')
    expect(r.scope).toBe('featured')
    expect(r.rows.map((x) => x.exchangeId)).toEqual(['toko_crypto', 'indodax'])
    expect(r.missing).toEqual([])
    expect(r.notListed.map((x) => x.id)).toEqual(['reku'])
  })

  it('cashout featured mencatat exchange tanpa pasangan IDR di missing', () => {
    const only = (tickersUsdc.tickers as CgTicker[]).filter((t) => t.market.identifier === 'indodax')
    expect(mapCashout(only, 'usdc', 1, 'featured').missing).toEqual(['toko_crypto'])
  })

  it('chart usdt memakai coin id tether', async () => {
    const f = vi.fn(async (_url: string) => ok(marketChart))
    const cg = createCoinGecko({ env, fetch: f })
    const r = await cg.chart(30, 'usdt')
    expect(f.mock.calls[0]![0]).toContain('/coins/tether/market_chart?vs_currency=idr&days=30')
    expect(r.asset).toBe('usdt')
  })

  it('cashout all berhenti di halaman 1 bila isinya kurang dari 100', async () => {
    const f = vi.fn(async (_url: string) => ok(tickersUsdc))
    const cg = createCoinGecko({ env, fetch: f })
    const r = await cg.cashout('usdc', 'all')
    expect(f).toHaveBeenCalledTimes(1)
    expect(f.mock.calls[0]![0]).toContain('/coins/usd-coin/tickers?page=1')
    expect(r.rows).toHaveLength(3)
  })
})
```

### `server/test/fixtures/market-chart.json`

```
{
  "prices": [
    [1763164800000, 16050.1],
    [1763251200000, 16080.4],
    [1763337600000, 16120.0],
    [1763424000000, 16095.7],
    [1765699200000, 16212.5]
  ],
  "market_caps": [[1763164800000, 1.2e15]],
  "total_volumes": [[1763164800000, 3.4e14]]
}
```

### `server/test/fixtures/simple-price.json`

```
{
  "usd-coin": {
    "idr": 16212.5,
    "hkd": 7.79,
    "twd": 32.41,
    "myr": 4.47,
    "sgd": 1.35,
    "krw": 1452.3,
    "sar": 3.75,
    "usd": 0.999912,
    "last_updated_at": 1765700000
  },
  "tether": {
    "idr": 16240.0,
    "hkd": 7.8,
    "twd": 32.45,
    "myr": 4.48,
    "sgd": 1.35,
    "krw": 1454.1,
    "sar": 3.75,
    "usd": 1.0002,
    "last_updated_at": 1765700000
  }
}
```

### `server/test/fixtures/tickers-usdc.json`

```
{
  "name": "USDC",
  "tickers": [
    {
      "base": "USDC", "target": "USDT",
      "market": { "name": "Binance", "identifier": "binance", "has_trading_incentive": false },
      "last": 1.0001, "volume": 512345678.12,
      "converted_last": { "btc": 0.0000101, "eth": 0.00028, "usd": 1.0001 },
      "converted_volume": { "btc": 5174.2, "eth": 143456.1, "usd": 512396912.3 },
      "trust_score": "green", "bid_ask_spread_percentage": 0.010001,
      "timestamp": "2026-12-14T08:01:12+00:00", "last_traded_at": "2026-12-14T08:01:12+00:00",
      "last_fetch_at": "2026-12-14T08:02:00+00:00", "is_anomaly": false, "is_stale": false,
      "trade_url": "https://www.binance.com/en/trade/USDC_USDT", "token_info_url": null,
      "coin_id": "usd-coin", "target_coin_id": "tether"
    },
    {
      "base": "USDC", "target": "IDR",
      "market": { "name": "Indodax", "identifier": "indodax", "has_trading_incentive": false },
      "last": 16180, "volume": 123456.7,
      "converted_last": { "btc": 0.0000101, "eth": 0.00028, "usd": 0.998 },
      "converted_volume": { "btc": 1.24, "eth": 34.5, "usd": 123210.3 },
      "trust_score": "green", "bid_ask_spread_percentage": 0.4012,
      "timestamp": "2026-12-14T08:00:00+00:00", "last_traded_at": "2026-12-14T08:00:00+00:00",
      "last_fetch_at": "2026-12-14T08:02:00+00:00", "is_anomaly": false, "is_stale": false,
      "trade_url": "https://indodax.com/market/USDCIDR", "token_info_url": null,
      "coin_id": "usd-coin"
    },
    {
      "base": "USDC", "target": "IDR",
      "market": { "name": "Tokocrypto", "identifier": "toko_crypto", "has_trading_incentive": false },
      "last": 16195, "volume": 45678.9,
      "converted_last": { "usd": 0.999 },
      "converted_volume": { "usd": 45633.2 },
      "trust_score": "yellow", "bid_ask_spread_percentage": 0.62,
      "timestamp": "2026-12-14T07:58:30+00:00", "last_traded_at": "2026-12-14T07:58:30.512+00:00",
      "last_fetch_at": "2026-12-14T08:02:00+00:00", "is_anomaly": false, "is_stale": false,
      "trade_url": "https://www.tokocrypto.com/trade/USDC_IDR", "token_info_url": null,
      "coin_id": "usd-coin"
    },
    {
      "base": "USDC", "target": "IDR",
      "market": { "name": "Pasar Kecil", "identifier": "pasar_kecil", "has_trading_incentive": false },
      "last": 16195, "volume": 800.0,
      "converted_last": { "usd": 0.999 },
      "converted_volume": { "usd": 799.2 },
      "trust_score": "green", "bid_ask_spread_percentage": null,
      "timestamp": "2026-12-14T07:40:00+00:00", "last_traded_at": "2026-12-14T07:40:00+00:00",
      "last_fetch_at": "2026-12-14T08:02:00+00:00", "is_anomaly": false, "is_stale": false,
      "trade_url": null, "token_info_url": null, "coin_id": "usd-coin"
    },
    {
      "base": "USDC", "target": "IDR",
      "market": { "name": "Bursa Basi", "identifier": "bursa_basi", "has_trading_incentive": false },
      "last": 17000, "volume": 10.0,
      "converted_last": { "usd": 1.05 },
      "converted_volume": { "usd": 10.5 },
      "trust_score": "red", "bid_ask_spread_percentage": 3.2,
      "timestamp": "2026-12-10T01:00:00+00:00", "last_traded_at": "2026-12-10T01:00:00+00:00",
      "last_fetch_at": "2026-12-14T08:02:00+00:00", "is_anomaly": false, "is_stale": true,
      "trade_url": null, "token_info_url": null, "coin_id": "usd-coin"
    }
  ]
}
```

### `server/test/relay.test.ts`

```
import { createHash } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import {
  ComputeBudgetProgram,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
} from '@solana/web3.js'
import { ASSOCIATED_TOKEN_PROGRAM_ID, TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync } from '@solana/spl-token'
import {
  CLAIM_IX_DISCRIMINATOR,
  TRANSFER_ACCOUNT_DISCRIMINATOR,
  TRANSFER_ACCOUNT_SIZE,
  TransferStatus,
  decodeTransferAccount,
  encodeTransferAccount,
  relayClaim,
  RelayError,
  type RelayDeps,
  type RelayRpc,
} from '../lib/relay'
import { createApp } from '../app'

const relayer = Keypair.generate()
const programId = Keypair.generate().publicKey
const usdcMint = Keypair.generate().publicKey
const usdtMint = Keypair.generate().publicKey
const sender = Keypair.generate().publicKey
const BLOCKHASH = 'EETubP5AKHgjPAhzPAFcb8BAY1hMH639CWCFTqi3hq1k'
const NOW_MS = 1_765_700_000_000

function setup(mint: PublicKey = usdcMint) {
  const claim = Keypair.generate()
  const recipient = Keypair.generate().publicKey
  const [transfer] = PublicKey.findProgramAddressSync([Buffer.from('transfer'), claim.publicKey.toBuffer()], programId)
  const vault = getAssociatedTokenAddressSync(mint, transfer, true)
  const recipientToken = getAssociatedTokenAddressSync(mint, recipient, true)
  const claimIx = new TransactionInstruction({
    programId,
    data: CLAIM_IX_DISCRIMINATOR,
    keys: [
      { pubkey: claim.publicKey, isSigner: true, isWritable: false },
      { pubkey: relayer.publicKey, isSigner: true, isWritable: true },
      { pubkey: recipient, isSigner: false, isWritable: false },
      { pubkey: transfer, isSigner: false, isWritable: true },
      { pubkey: sender, isSigner: false, isWritable: true },
      { pubkey: mint, isSigner: false, isWritable: false },
      { pubkey: vault, isSigner: false, isWritable: true },
      { pubkey: recipientToken, isSigner: false, isWritable: true },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
  })
  const account = (status: number, expiresAt: bigint) => ({
    owner: programId,
    lamports: 2_000_000,
    executable: false,
    rentEpoch: 0,
    data: encodeTransferAccount({
      sender,
      claimPubkey: claim.publicKey,
      mint: mint,
      amount: 25_000_000n,
      createdAt: BigInt(NOW_MS / 1000 - 3600),
      expiresAt,
      status,
      bump: 255,
    }),
  })
  return { claim, recipient, transfer, claimIx, account }
}

// Meniru alur klien: feePayer relayer, partialSign kunci klaim, serialize tanpa semua tanda tangan.
function buildTx(ixs: TransactionInstruction[], claim: Keypair, feePayer = relayer.publicKey) {
  const tx = new Transaction({ feePayer, recentBlockhash: BLOCKHASH })
  tx.add(...ixs)
  tx.partialSign(claim)
  return tx.serialize({ requireAllSignatures: false }).toString('base64')
}

function mockRpc(acc: unknown, simErr: unknown = null) {
  const rpc = {
    getAccountInfo: vi.fn(async () => acc),
    simulateTransaction: vi.fn(async () => ({ context: { slot: 1 }, value: { err: simErr, logs: ['Program log: ok'] } })),
    sendRawTransaction: vi.fn(async () => 'SIG111'),
    getSignatureStatuses: vi.fn(async () => ({
      context: { slot: 2 },
      value: [{ slot: 2, confirmations: 1, err: null, confirmationStatus: 'confirmed' }],
    })),
  }
  return rpc
}

const deps = (rpc: ReturnType<typeof mockRpc>): RelayDeps => ({
  rpc: rpc as unknown as RelayRpc,
  relayer,
  programId,
  usdcMint,
  now: () => NOW_MS,
  sleep: async () => {},
})

const code = async (p: Promise<unknown>) => {
  try {
    await p
    return 'OK'
  } catch (e) {
    return e instanceof RelayError ? e.code : String(e)
  }
}

describe('discriminator Anchor dan layout akun', () => {
  it('dihitung dari sha256 namespace:Nama, 8 byte', () => {
    expect(CLAIM_IX_DISCRIMINATOR).toEqual(createHash('sha256').update('global:claim').digest().subarray(0, 8))
    expect(TRANSFER_ACCOUNT_DISCRIMINATOR).toEqual(
      createHash('sha256').update('account:Transfer').digest().subarray(0, 8),
    )
    expect(TRANSFER_ACCOUNT_SIZE).toBe(130)
  })
  it('encode lalu decode akun Transfer bolak-balik', () => {
    const { account } = setup()
    const t = decodeTransferAccount(account(TransferStatus.Open, 99n).data)
    expect(t.sender.equals(sender)).toBe(true)
    expect(t.amount).toBe(25_000_000n)
    expect(t.expiresAt).toBe(99n)
    expect(t.status).toBe(0)
    expect(t.bump).toBe(255)
  })
})

describe('validator relay', () => {
  const future = BigInt(NOW_MS / 1000 + 86_400)

  it('tx valid lolos sampai simulate, lalu dikirim dan dikonfirmasi', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const tx = buildTx(
      [ComputeBudgetProgram.setComputeUnitLimit({ units: 200_000 }), s.claimIx],
      s.claim,
    )
    await expect(relayClaim(tx, deps(rpc))).resolves.toEqual({ signature: 'SIG111' })
    expect(rpc.getAccountInfo).toHaveBeenCalledWith(s.transfer, 'confirmed')
    expect(rpc.simulateTransaction).toHaveBeenCalledTimes(1)
    const [simTx, simCfg] = rpc.simulateTransaction.mock.calls[0] as unknown as [VersionedTransaction, object]
    expect(simCfg).toMatchObject({ sigVerify: true, replaceRecentBlockhash: false })
    // Kedua tanda tangan (relayer dan kunci klaim) sudah ada di tx yang disimulasikan.
    expect(simTx.signatures.every((sig) => sig.some((b) => b !== 0))).toBe(true)
    expect(rpc.sendRawTransaction).toHaveBeenCalledTimes(1)
  })

  it('tx valid dengan ATA create idempotent untuk penerima yang sama lolos', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const ata = new TransactionInstruction({
      programId: ASSOCIATED_TOKEN_PROGRAM_ID,
      data: Buffer.from([1]),
      keys: [
        { pubkey: relayer.publicKey, isSigner: true, isWritable: true },
        { pubkey: getAssociatedTokenAddressSync(usdcMint, s.recipient, true), isSigner: false, isWritable: true },
        { pubkey: s.recipient, isSigner: false, isWritable: false },
        { pubkey: usdcMint, isSigner: false, isWritable: false },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
        { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      ],
    })
    expect(await code(relayClaim(buildTx([ata, s.claimIx], s.claim), deps(rpc)))).toBe('OK')
  })

  it('feePayer bukan relayer ditolak WRONG_FEE_PAYER tanpa memanggil RPC', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const other = Keypair.generate().publicKey
    expect(await code(relayClaim(buildTx([s.claimIx], s.claim, other), deps(rpc)))).toBe('WRONG_FEE_PAYER')
    expect(rpc.getAccountInfo).not.toHaveBeenCalled()
  })

  it('instruksi asing (SystemProgram.transfer dari relayer) ditolak FORBIDDEN_INSTRUCTION', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const steal = SystemProgram.transfer({ fromPubkey: relayer.publicKey, toPubkey: s.recipient, lamports: 1_000_000_000 })
    expect(await code(relayClaim(buildTx([s.claimIx, steal], s.claim), deps(rpc)))).toBe('FORBIDDEN_INSTRUCTION')
    expect(rpc.simulateTransaction).not.toHaveBeenCalled()
  })

  it('instruksi program dengan discriminator selain claim ditolak', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const refundLike = new TransactionInstruction({ ...s.claimIx, data: Buffer.alloc(8, 7) })
    expect(await code(relayClaim(buildTx([refundLike], s.claim), deps(rpc)))).toBe('FORBIDDEN_INSTRUCTION')
  })

  it('priority fee di atas batas ditolak', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const fee = ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 10_000_000 })
    expect(await code(relayClaim(buildTx([fee, s.claimIx], s.claim), deps(rpc)))).toBe('FORBIDDEN_INSTRUCTION')
  })

  it('klaim USDT lolos bila USDT_MINT diisi', async () => {
    const s = setup(usdtMint)
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const tx = buildTx([s.claimIx], s.claim)
    expect(await code(relayClaim(tx, { ...deps(rpc), usdtMint }))).toBe('OK')
    expect(rpc.sendRawTransaction).toHaveBeenCalledOnce()
  })

  it('klaim USDT ditolak INVALID_TX bila USDT_MINT kosong', async () => {
    const s = setup(usdtMint)
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    expect(await code(relayClaim(buildTx([s.claimIx], s.claim), deps(rpc)))).toBe('INVALID_TX')
    expect(rpc.getAccountInfo).not.toHaveBeenCalled()
  })

  it('mint asing ditolak INVALID_TX walau PDA dan ATA cocok', async () => {
    const other = Keypair.generate().publicKey
    const s = setup(other)
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    expect(await code(relayClaim(buildTx([s.claimIx], s.claim), { ...deps(rpc), usdtMint }))).toBe('INVALID_TX')
  })

  it('akun transfer berstatus Claimed ditolak NOT_OPEN', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Claimed, future))
    expect(await code(relayClaim(buildTx([s.claimIx], s.claim), deps(rpc)))).toBe('NOT_OPEN')
  })

  it('expires_at sudah lewat ditolak EXPIRED', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, BigInt(NOW_MS / 1000 - 1)))
    expect(await code(relayClaim(buildTx([s.claimIx], s.claim), deps(rpc)))).toBe('EXPIRED')
  })

  it('akun bukan milik PROGRAM_ID ditolak INVALID_TX', async () => {
    const s = setup()
    const rpc = mockRpc({ ...s.account(TransferStatus.Open, future), owner: SystemProgram.programId })
    expect(await code(relayClaim(buildTx([s.claimIx], s.claim), deps(rpc)))).toBe('INVALID_TX')
  })

  it('tx tanpa tanda tangan kunci klaim ditolak INVALID_TX', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const tx = new Transaction({ feePayer: relayer.publicKey, recentBlockhash: BLOCKHASH }).add(s.claimIx)
    const b64 = tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString('base64')
    expect(await code(relayClaim(b64, deps(rpc)))).toBe('INVALID_TX')
  })

  it('transaksi versioned (v0) ditolak INVALID_TX', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const msg = new TransactionMessage({
      payerKey: relayer.publicKey,
      recentBlockhash: BLOCKHASH,
      instructions: [s.claimIx],
    }).compileToV0Message()
    const vtx = new VersionedTransaction(msg)
    vtx.sign([s.claim])
    expect(await code(relayClaim(Buffer.from(vtx.serialize()).toString('base64'), deps(rpc)))).toBe('INVALID_TX')
  })

  it('tidak terkonfirmasi dalam batas waktu menjadi RPC_ERROR dengan signature', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    rpc.getSignatureStatuses.mockResolvedValue({ context: { slot: 2 }, value: [null] } as never)
    const err = await relayClaim(buildTx([s.claimIx], s.claim), deps(rpc)).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(RelayError)
    expect((err as RelayError).code).toBe('RPC_ERROR')
    expect((err as RelayError).signature).toBe('SIG111')
    expect(rpc.getSignatureStatuses).toHaveBeenCalledTimes(30)
  })

  it('base64 rusak ditolak INVALID_TX', async () => {
    expect(await code(relayClaim('bukan base64!!', deps(mockRpc(null))))).toBe('INVALID_TX')
  })
})

describe('POST /api/claim/relay', () => {
  const future = BigInt(NOW_MS / 1000 + 86_400)
  const appFor = (rpc: ReturnType<typeof mockRpc>, rateLimitMax?: number) =>
    createApp({ coingecko: () => { throw new Error('tidak dipakai') }, relay: () => deps(rpc), rateLimitMax })
  const post = (app: ReturnType<typeof appFor>, body: string) =>
    app.request('/api/claim/relay', { method: 'POST', headers: { 'content-type': 'application/json' }, body })

  it('200 dengan signature dan no-store', async () => {
    const s = setup()
    const res = await post(appFor(mockRpc(s.account(0, future))), JSON.stringify({ tx: buildTx([s.claimIx], s.claim) }))
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toEqual({ signature: 'SIG111' })
  })

  it('simulasi gagal menjadi 422 dengan logs', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(0, future), { InstructionError: [0, { Custom: 6004 }] })
    const res = await post(appFor(rpc), JSON.stringify({ tx: buildTx([s.claimIx], s.claim) }))
    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({ error: 'SIMULATION_FAILED', logs: ['Program log: ok'] })
    expect(rpc.sendRawTransaction).not.toHaveBeenCalled()
  })

  it('RPC melempar error menjadi 502 RPC_ERROR', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(0, future))
    rpc.getAccountInfo.mockRejectedValueOnce(new Error('fetch failed'))
    const res = await post(appFor(rpc), JSON.stringify({ tx: buildTx([s.claimIx], s.claim) }))
    expect(res.status).toBe(502)
    expect(await res.json()).toEqual({ error: 'RPC_ERROR' })
  })

  it.each([
    ['JSON rusak', '{tx:'],
    ['field tambahan', JSON.stringify({ tx: 'AAAA', extra: 1 })],
    ['tx bukan string', JSON.stringify({ tx: 123 })],
    ['body terlalu besar', JSON.stringify({ tx: 'A'.repeat(5000) })],
  ])('%s menjadi 400 INVALID_BODY', async (_label, body) => {
    const res = await post(appFor(mockRpc(null)), body)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'INVALID_BODY' })
  })

  it('rate limit per instance menjawab 429 setelah batas', async () => {
    const app = appFor(mockRpc(null), 2)
    const statuses = []
    for (let i = 0; i < 3; i++) statuses.push((await post(app, '{}')).status)
    expect(statuses).toEqual([400, 400, 429])
  })
})
```

### `server/test/routes.test.ts`

```
import { describe, expect, it } from 'vitest'
import simplePrice from './fixtures/simple-price.json'
import marketChart from './fixtures/market-chart.json'
import tickersUsdc from './fixtures/tickers-usdc.json'
import { createApp } from '../app'
import { createCoinGecko } from '../lib/coingecko'
import { normalizeVercelRequest } from '../vercel-path'

const env = { CG_DEMO_API_KEY: 'CG-test-key-bukan-asli', CG_BASE_URL: 'https://cg.test/api/v3' }

function appWith(fetchImpl: (url: string) => Promise<Response>) {
  const cg = createCoinGecko({ env, fetch: fetchImpl })
  return createApp({ coingecko: () => cg, relay: () => { throw new Error('tidak dipakai') } })
}

const router = async (url: string) => {
  const body = url.includes('/simple/price') ? simplePrice : url.includes('market_chart') ? marketChart : tickersUsdc
  return new Response(JSON.stringify(body), { status: 200 })
}

describe('GET /api/prices', () => {
  it('currency valid (huruf kecil diterima) dan header Cache-Control sesuai kontrak', async () => {
    const res = await appWith(router).request('/api/prices?currency=hkd')
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('public, s-maxage=60, stale-while-revalidate=60')
    expect(await res.json()).toMatchObject({ currency: 'HKD', usdcInLocal: 7.79, usdcInIdr: 16212.5 })
  })

  it.each(['EUR', '', 'HKD%00', 'idr'])('currency %s ditolak INVALID_CURRENCY', async (cur) => {
    const res = await appWith(router).request(`/api/prices?currency=${cur}`)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'INVALID_CURRENCY' })
  })

  it('tanpa currency ditolak INVALID_CURRENCY', async () => {
    const res = await appWith(router).request('/api/prices')
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'INVALID_CURRENCY' })
  })

  it('upstream gagal menjadi 502 UPSTREAM_ERROR dengan no-store', async () => {
    const res = await appWith(async () => new Response('x', { status: 500 })).request('/api/prices?currency=USD')
    expect(res.status).toBe(502)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toEqual({ error: 'UPSTREAM_ERROR' })
  })
})

describe('GET /api/chart dan /api/cashout', () => {
  it('chart default days=30 dengan s-maxage=3600', async () => {
    const res = await appWith(router).request('/api/chart')
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toContain('s-maxage=3600')
    expect(await res.json()).toMatchObject({ vsCurrency: 'idr', days: 30, latest: 16212.5 })
  })

  it('cashout usdc terurut dan s-maxage=300', async () => {
    const res = await appWith(router).request('/api/cashout?asset=usdc')
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toContain('s-maxage=300')
    const body = (await res.json()) as { rows: Array<{ exchangeId: string }> }
    expect(body.rows.map((r) => r.exchangeId)).toEqual(['toko_crypto', 'indodax'])
  })

  it('asset tidak dikenal ditolak', async () => {
    const res = await appWith(router).request('/api/cashout?asset=btc')
    expect(res.status).toBe(400)
  })

  it('cashout scope=all memuat semua exchange IDR', async () => {
    const res = await appWith(router).request('/api/cashout?asset=usdc&scope=all')
    const body = (await res.json()) as { rows: Array<{ exchangeId: string }>; scope: string }
    expect(body.scope).toBe('all')
    expect(body.rows.map((r) => r.exchangeId)).toEqual(['pasar_kecil', 'toko_crypto', 'indodax'])
  })

  it('cashout scope tidak dikenal ditolak INVALID_SCOPE', async () => {
    const res = await appWith(router).request('/api/cashout?scope=semua')
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'INVALID_SCOPE' })
  })

  it('chart asset=usdt diterima, asset asing ditolak INVALID_ASSET', async () => {
    const ok = await appWith(router).request('/api/chart?asset=USDT')
    expect(ok.status).toBe(200)
    expect(await ok.json()).toMatchObject({ asset: 'usdt', days: 30 })
    const bad = await appWith(router).request('/api/chart?asset=btc')
    expect(bad.status).toBe(400)
    expect(await bad.json()).toEqual({ error: 'INVALID_ASSET' })
  })

  it('rute tak dikenal 404 JSON', async () => {
    const res = await appWith(router).request('/api/nope')
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'NOT_FOUND' })
  })
})

describe('normalisasi path Vercel', () => {
  const app = appWith(router)
  const pathOf = async (url: string) => {
    const res = await app.fetch(normalizeVercelRequest(new Request(url)))
    return ((await res.json()) as { path: string }).path
  }
  it('path asli dipertahankan', async () => {
    expect(await pathOf('https://x.vercel.app/api/health?__path=health')).toBe('/api/health')
  })
  it('path dipulihkan dari __path bila fungsi menerima /api/server', async () => {
    expect(await pathOf('https://x.vercel.app/api/server?__path=health')).toBe('/api/health')
  })
  it('query asli tetap ada dan __path dibuang', () => {
    const r = normalizeVercelRequest(new Request('https://x/api/server?currency=HKD&__path=prices'))
    expect(r.url).toBe('https://x/api/prices?currency=HKD')
  })
  it('__path dengan traversal ditolak', () => {
    const r = normalizeVercelRequest(new Request('https://x/api/server?__path=..%2F..%2Fetc'))
    expect(new URL(r.url).pathname).toBe('/api/__invalid')
  })
})
```

### `server/vercel-path.ts`

Rewrite Vercel biasanya mempertahankan path asli (/api/prices) di request.url.

```
// Rewrite Vercel biasanya mempertahankan path asli (/api/prices) di request.url.
// Bila ternyata fungsi menerima /api/server?__path=prices, path dipulihkan dari parameter
// __path yang ditambahkan oleh rewrite di vercel.json. Dengan begitu rute Hono tetap cocok.
export function normalizeVercelRequest(req: Request): Request {
  const url = new URL(req.url)
  const raw = url.searchParams.get('__path')
  url.searchParams.delete('__path')
  if (url.pathname === '/api/server' || url.pathname.startsWith('/api/server/')) {
    if (raw === null) {
      url.pathname = '/api' + url.pathname.slice('/api/server'.length)
    } else {
      const clean = raw.replace(/^\/+/, '')
      // Tolak traversal; segmen path hanya huruf, angka, '-', '_' dan '/'.
      if (!/^[A-Za-z0-9/_-]*$/.test(clean)) url.pathname = '/api/__invalid'
      else url.pathname = '/api/' + clean
    }
  } else if (raw === null) {
    return req
  }
  return new Request(url, req)
}
```
