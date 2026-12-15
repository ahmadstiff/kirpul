import { currentLocale } from './i18n'

/**
 * Format angka mengikuti bahasa UI: EN "Rp 1,038,420" dan "$1,284.50", ID "Rp 1.038.420".
 * Pakai class `num` (tabular-nums) di tempat angka tampil.
 */
const cache = new Map<string, Intl.NumberFormat>()
function nf(key: string, opts: Intl.NumberFormatOptions) {
  const loc = currentLocale()
  const k = `${loc}|${key}`
  let f = cache.get(k)
  if (!f) {
    f = new Intl.NumberFormat(loc, opts)
    cache.set(k, f)
  }
  return f
}

/** "Rp 1,038,420" */
export const formatRp = (value: number) => `Rp ${nf('idr', { maximumFractionDigits: 0 }).format(Math.round(value))}`

/** "64.10 USDC" */
export const formatToken = (value: number, symbol = 'USDC') =>
  `${nf('t2', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} ${symbol}`

/** Nama lama, tetap dipakai beberapa layar. */
export const formatUsdc = formatToken

/** "1,284.50" tanpa simbol. */
export const formatAmount = (value: number) =>
  nf('t2', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)

/** "$1,284.50" (stablecoin dianggap 1 USD). */
export const formatUsd = (value: number) => `$${formatAmount(value)}`

/** Dari base unit (6 desimal) ke angka UI. */
export const fromBase = (base: bigint | number | string, decimals = 6) => Number(BigInt(base)) / 10 ** decimals

/** Dari angka UI ke base unit, dibulatkan ke bawah. */
export const toBase = (ui: number, decimals = 6) => BigInt(Math.floor(Math.round(ui * 10 ** (decimals + 2)) / 100))

/** "0.8%" */
export const formatPct = (value: number) =>
  `${nf('p1', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.abs(value))}%`

/** "SGD 1.30", "KRW 1,338": always the currency's own number of decimals. */
export function formatLocal(value: number, currency: string) {
  const digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits
  return `${currency} ${nf(`l${digits}`, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)}`
}

/** "123.5K" untuk volume 24 jam. */
export const formatCompact = (value: number) =>
  nf('c1', { notation: 'compact', maximumFractionDigits: 1 }).format(value)

/**
 * Parse input nominal. Koma atau titik dipakai sebagai desimal.
 * Bila keduanya ada, yang terakhir adalah desimal ("1.234,56" dan "1,234.56" = 1234.56).
 * Bila satu jenis muncul lebih dari sekali, itu pemisah ribuan ("1.000.000").
 */
export function parseLocalNumber(input: string): number {
  const clean = input.replace(/\s/g, '')
  if (!clean) return 0
  let normalized = clean
  const lastComma = clean.lastIndexOf(',')
  const lastDot = clean.lastIndexOf('.')
  if (lastComma >= 0 && lastDot >= 0) {
    const dec = lastComma > lastDot ? ',' : '.'
    const thou = dec === ',' ? '.' : ','
    normalized = clean.split(thou).join('').replace(dec, '.')
  } else {
    const sep = lastComma >= 0 ? ',' : lastDot >= 0 ? '.' : null
    if (sep) {
      const parts = clean.split(sep)
      normalized = parts.length > 2 ? parts.join('') : parts.join('.')
    }
  }
  const n = Number(normalized)
  return Number.isFinite(n) ? n : 0
}

/** "2 min ago" / "2 menit lalu" dari unix detik. */
export function timeAgo(unixSeconds: number, now = Date.now()): string {
  const diff = Math.max(0, Math.round(now / 1000 - unixSeconds))
  const rtf = new Intl.RelativeTimeFormat(currentLocale(), { numeric: 'auto' })
  if (diff < 60) return rtf.format(0, 'second')
  if (diff < 3600) return rtf.format(-Math.floor(diff / 60), 'minute')
  if (diff < 86400) return rtf.format(-Math.floor(diff / 3600), 'hour')
  return rtf.format(-Math.floor(diff / 86400), 'day')
}

/** "Dec 12" / "12 Des" */
export const formatShortDate = (unixSeconds: number) =>
  new Intl.DateTimeFormat(currentLocale(), { day: 'numeric', month: 'short' }).format(new Date(unixSeconds * 1000))

/** "Dec 12, 2026" / "12 Des 2026" */
export const formatDate = (unixSeconds: number) =>
  new Intl.DateTimeFormat(currentLocale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(unixSeconds * 1000),
  )

/** "7xKp…9f2A" */
export const shortAddress = (addr: string, head = 4, tail = 4) =>
  addr.length <= head + tail + 1 ? addr : `${addr.slice(0, head)}…${addr.slice(-tail)}`
