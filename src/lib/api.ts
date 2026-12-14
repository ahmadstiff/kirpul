import type { CashoutAsset, Currency } from './queryKeys'

/** Bentuk respons /api sesuai kontrak. */
export type PricesResponse = {
  currency: Currency
  usdcInLocal: number
  usdcInIdr: number
  /** null bila CoinGecko tidak mengirim harga tether. */
  usdtInLocal: number | null
  usdtInIdr: number | null
  lastUpdatedAt: number
  source: 'CoinGecko API'
  attribution?: Attribution
}

/** Atribusi dari backend, tampilkan dekat data. */
export type Attribution = { text: string; url: string }
export type ChartResponse = {
  vsCurrency: 'idr'
  days: 30
  points: [number, number][]
  average: number
  latest: number
  deltaPct: number
  source: 'CoinGecko API'
}
export type CashoutRow = {
  exchangeId: string
  exchangeName: string
  last: number
  volume24h: number
  spreadPct: number | null
  trustScore: 'green' | 'yellow' | 'red' | null
  tradeUrl: string | null
  lastTradedAt: string | null
}
/** Exchange yang tidak terdaftar di CoinGecko (mis. Reku): tanpa kurs live. */
export type NotListedExchange = { id: string; name: string; reason: 'NOT_ON_COINGECKO' }
export type CashoutResponse = {
  asset: CashoutAsset
  target: 'IDR'
  updatedAt: number
  rows: CashoutRow[]
  /** Exchange featured yang saat ini tanpa pasangan IDR aktif. */
  missing?: string[]
  notListed?: NotListedExchange[]
  source: 'CoinGecko API'
}

export type PortfolioResponse = {
  owner: string
  tokens: { asset: CashoutAsset; mint: string; ata: string; amountBase: string; amount: number; priceIdr: number | null; valueIdr: number | null }[]
  totalIdr: number | null
  pricesAvailable: boolean
  priceUpdatedAt: number | null
  source: 'CoinGecko API'
}
export type RelayError =
  | 'INVALID_BODY'
  | 'INVALID_TX'
  | 'WRONG_FEE_PAYER'
  | 'FORBIDDEN_INSTRUCTION'
  | 'NOT_OPEN'
  | 'EXPIRED'
  | 'SIMULATION_FAILED'
  | 'RPC_ERROR'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly body: unknown
  constructor(status: number, code: string, body: unknown) {
    super(code)
    this.status = status
    this.code = code
    this.body = body
  }
}

export async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(path, { signal, headers: { accept: 'application/json' } })
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, (body as { error?: string } | null)?.error ?? 'HTTP_ERROR', body)
  return body as T
}

export async function postJson<T>(path: string, data: unknown): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(data),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, (body as { error?: string } | null)?.error ?? 'HTTP_ERROR', body)
  return body as T
}

/** Pesan ramah untuk kode error relay. */
export const relayErrorMessage: Record<RelayError | 'HTTP_ERROR', string> = {
  INVALID_BODY: 'Permintaan klaim tidak lengkap.',
  INVALID_TX: 'Transaksi klaim tidak valid.',
  WRONG_FEE_PAYER: 'Konfigurasi relayer tidak cocok. Coba muat ulang halaman.',
  FORBIDDEN_INSTRUCTION: 'Transaksi berisi instruksi yang tidak diizinkan.',
  NOT_OPEN: 'Kiriman ini sudah diklaim atau ditarik kembali.',
  EXPIRED: 'Masa klaim sudah lewat.',
  SIMULATION_FAILED: 'Simulasi transaksi gagal. Coba lagi sebentar.',
  RPC_ERROR: 'Jaringan Solana sedang sibuk. Coba lagi.',
  HTTP_ERROR: 'Terjadi kesalahan. Coba lagi.',
}
