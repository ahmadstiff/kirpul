import { useWallet } from '@solana/wallet-adapter-react'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { getJson } from '../lib/api'
import { type ActivityItem, useActivity } from './useActivity'
import { usePrices } from './usePrices'

/**
 * Statistik pribadi dari riwayat kiriman (useActivity). Semua hitungan di fungsi murni
 * supaya mudah dites; hook di bawah hanya merangkai data.
 */

export type Period = 'month' | 'year'

/** Asumsi biaya transfer bank luar negeri biasa: 6.5% dari nominal. Hanya perkiraan. */
export const BANK_FEE_RATE = 0.065

/** Penerima teratas yang ditampilkan, sisanya digabung jadi "lainnya". */
export const TOP_RECIPIENTS = 4

export type AnalyticsItem = Pick<
  ActivityItem,
  'status' | 'amountUi' | 'idr' | 'recipientName' | 'toAddress' | 'createdAt'
>

/** Kiriman yang ditarik kembali tidak dihitung sebagai uang terkirim. */
export const countsAsSent = (i: Pick<AnalyticsItem, 'status'>) => i.status !== 'refunded'

const sec = (d: Date) => Math.floor(d.getTime() / 1000)

/** Batas periode berjalan dan periode sebelumnya (detik unix, akhir eksklusif), waktu lokal. */
export function periodBounds(period: Period, now: Date) {
  const y = now.getFullYear()
  const m = now.getMonth()
  if (period === 'month') {
    return {
      start: sec(new Date(y, m, 1)),
      end: sec(new Date(y, m + 1, 1)),
      prevStart: sec(new Date(y, m - 1, 1)),
      prevEnd: sec(new Date(y, m, 1)),
    }
  }
  return {
    start: sec(new Date(y, 0, 1)),
    end: sec(new Date(y + 1, 0, 1)),
    prevStart: sec(new Date(y - 1, 0, 1)),
    prevEnd: sec(new Date(y, 0, 1)),
  }
}

export function inRange<T extends Pick<AnalyticsItem, 'createdAt'>>(items: T[], start: number, end: number): T[] {
  return items.filter((i) => i.createdAt >= start && i.createdAt < end)
}

/** Stablecoin dihitung 1:1 dengan USD. */
export function totals(items: Pick<AnalyticsItem, 'amountUi' | 'idr'>[]) {
  let usd = 0
  let idr = 0
  for (const i of items) {
    usd += i.amountUi
    idr += i.idr
  }
  return { usd, idr, count: items.length }
}

/** Perubahan persen terhadap periode sebelumnya. null bila periode sebelumnya kosong. */
export function changePct(current: number, previous: number): number | null {
  if (previous <= 0) return null
  return ((current - previous) / previous) * 100
}

/** Rata-rata rupiah per token, ditimbang nominal. Tanpa data: pakai kurs sekarang. */
export function averageRate(items: Pick<AnalyticsItem, 'amountUi' | 'idr'>[], fallback: number): number {
  const { usd, idr } = totals(items)
  return usd > 0 && idr > 0 ? idr / usd : fallback
}

/** Perkiraan biaya bank yang tidak dibayar (biaya jaringan Solana dianggap nol). */
export const bankFeeSaved = (idr: number, rate = BANK_FEE_RATE) => Math.max(0, idr * rate)

export type RecipientStat = {
  key: string
  /** Kosong untuk penerima tanpa nama dan untuk "lainnya"; label diisi di UI. */
  name: string
  address?: string
  usd: number
  idr: number
  count: number
  /** 0..1 dari total rupiah. */
  share: number
  others?: boolean
}

/** Kelompokkan per penerima (nama tanpa beda huruf besar, atau alamat wallet). */
export function byRecipient(items: AnalyticsItem[], top = TOP_RECIPIENTS): RecipientStat[] {
  const map = new Map<string, RecipientStat>()
  for (const i of items) {
    const name = i.recipientName.trim()
    const key = name ? `n:${name.toLowerCase()}` : i.toAddress ? `a:${i.toAddress}` : 'none'
    let r = map.get(key)
    if (!r) {
      r = { key, name, address: name ? undefined : i.toAddress, usd: 0, idr: 0, count: 0, share: 0 }
      map.set(key, r)
    }
    r.usd += i.amountUi
    r.idr += i.idr
    r.count += 1
  }
  const total = [...map.values()].reduce((s, r) => s + r.idr, 0)
  const rows = [...map.values()]
    .map((r) => ({ ...r, share: total > 0 ? r.idr / total : 0 }))
    .sort((a, b) => b.idr - a.idr || b.usd - a.usd)
  if (rows.length <= top) return rows
  const rest = rows.slice(top)
  const others: RecipientStat = {
    key: 'others',
    name: '',
    usd: rest.reduce((s, r) => s + r.usd, 0),
    idr: rest.reduce((s, r) => s + r.idr, 0),
    count: rest.reduce((s, r) => s + r.count, 0),
    share: rest.reduce((s, r) => s + r.share, 0),
    others: true,
  }
  return [...rows.slice(0, top), others]
}

export type MonthBucket = {
  /** Awal bulan lokal, detik unix. */
  start: number
  usd: number
  current: boolean
}

/** Total USD per bulan untuk `months` bulan terakhir, bulan ini paling kanan. */
export function monthlyBuckets(items: Pick<AnalyticsItem, 'createdAt' | 'amountUi'>[], months: number, now: Date): MonthBucket[] {
  const y = now.getFullYear()
  const m = now.getMonth()
  const out: MonthBucket[] = []
  for (let k = months - 1; k >= 0; k--) {
    const start = sec(new Date(y, m - k, 1))
    const end = sec(new Date(y, m - k + 1, 1))
    const usd = inRange(items, start, end).reduce((s, i) => s + i.amountUi, 0)
    out.push({ start, usd, current: k === 0 })
  }
  return out
}

export type AnalyticsSummary = {
  period: Period
  /** Awal periode berjalan, untuk label "Sent in December" / "Sent in 2026". */
  periodStart: number
  totalUsd: number
  totalIdr: number
  count: number
  claimed: number
  waiting: number
  changePct: number | null
  avgRate: number
  /** true bila avgRate dari kurs sekarang karena belum ada kiriman di periode ini. */
  avgRateIsFallback: boolean
  savedIdr: number
  recipients: RecipientStat[]
  buckets: MonthBucket[]
  /** Ada kiriman (selain yang ditarik) kapan pun. */
  hasHistory: boolean
}

export function summarize(items: AnalyticsItem[], period: Period, now: Date, currentRate: number): AnalyticsSummary {
  const sent = items.filter(countsAsSent)
  const b = periodBounds(period, now)
  const cur = inRange(sent, b.start, b.end)
  const prev = inRange(sent, b.prevStart, b.prevEnd)
  const t = totals(cur)
  const p = totals(prev)
  return {
    period,
    periodStart: b.start,
    totalUsd: t.usd,
    totalIdr: t.idr,
    count: t.count,
    claimed: cur.filter((i) => i.status === 'claimed' || i.status === 'sent').length,
    waiting: cur.filter((i) => i.status === 'waiting' || i.status === 'expired').length,
    changePct: changePct(t.usd, p.usd),
    avgRate: averageRate(cur, currentRate),
    avgRateIsFallback: !(t.usd > 0 && t.idr > 0),
    savedIdr: bankFeeSaved(t.idr),
    recipients: byRecipient(cur),
    buckets: monthlyBuckets(sent, period === 'month' ? 6 : 12, now),
    hasHistory: sent.length > 0,
  }
}

/** Statistik pribadi untuk layar Analytics. */
export function useAnalytics(period: Period) {
  const act = useActivity()
  const prices = usePrices('USD')
  const rate = prices.data?.usdcInIdr ?? 0
  // Waktu acuan diambil sekali saat layar dibuka, supaya render tetap murni.
  const [now] = useState(() => new Date())
  const api = useAnalyticsApi()
  // Kurs saat kirim dari backend (CoinGecko per jam) lebih tepat dan sama di semua perangkat.
  const items = useMemo(() => withRateAtSend(act.items, api.data?.transfers), [act.items, api.data])
  const summary = useMemo(() => summarize(items, period, now, rate), [items, period, now, rate])
  return {
    ...summary,
    currentRate: rate,
    isLoading: act.isLoading,
    isError: act.isError,
    refetch: act.refetch,
    connected: act.connected,
  }
}

type ApiTransfer = { pda: string; amount: number; rateIdrAtSend: number | null }
type AnalyticsApiResponse = { transfers: ApiTransfer[]; pricesAvailable: boolean }

/** Ganti perkiraan rupiah kiriman link dengan kurs saat kirim dari backend, bila ada. */
export function withRateAtSend<T extends Pick<ActivityItem, 'id' | 'kind' | 'amountUi' | 'idr'>>(
  items: T[],
  transfers: ApiTransfer[] | undefined,
): T[] {
  if (!transfers?.length) return items
  const byPda = new Map(transfers.map((t) => [t.pda, t.rateIdrAtSend]))
  return items.map((i) => {
    const r = i.kind === 'link' ? byPda.get(i.id) : null
    return r ? { ...i, idr: i.amountUi * r } : i
  })
}

/** GET /api/analytics?sender=. Tidak wajib: bila gagal, hitungan memakai data lokal. */
function useAnalyticsApi() {
  const { publicKey } = useWallet()
  const sender = publicKey?.toBase58() ?? ''
  return useQuery({
    queryKey: ['analytics', sender],
    enabled: !!publicKey,
    staleTime: 60_000,
    retry: 0,
    queryFn: ({ signal }) =>
      getJson<AnalyticsApiResponse>(`/api/analytics?sender=${encodeURIComponent(sender)}&months=12&tz=${-new Date().getTimezoneOffset()}`, signal),
  })
}
