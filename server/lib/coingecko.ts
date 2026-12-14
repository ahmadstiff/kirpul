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
