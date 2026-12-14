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
