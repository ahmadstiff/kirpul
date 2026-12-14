import type { ActivityItem } from '../../hooks/useActivity'

/** Logika murni layar Activity: filter chip dan pengelompokan per hari. */

export type ActivityFilter = 'all' | 'waiting' | 'claimed' | 'refunded'
export const ACTIVITY_FILTERS: ActivityFilter[] = ['all', 'waiting', 'claimed', 'refunded']

/** Nilai `?filter=` yang tidak dikenal kembali ke 'all'. */
export function parseFilter(value: string | null | undefined): ActivityFilter {
  const v = (value ?? '').toLowerCase()
  return (ACTIVITY_FILTERS as string[]).includes(v) ? (v as ActivityFilter) : 'all'
}

/**
 * Waiting juga memuat kiriman kedaluwarsa (uangnya masih di escrow, tinggal ditarik).
 * Claimed juga memuat kirim langsung ke wallet, karena uangnya sudah sampai.
 */
export function matchesFilter(item: Pick<ActivityItem, 'status'>, filter: ActivityFilter): boolean {
  switch (filter) {
    case 'all':
      return true
    case 'waiting':
      return item.status === 'waiting' || item.status === 'expired'
    case 'claimed':
      return item.status === 'claimed' || item.status === 'sent'
    case 'refunded':
      return item.status === 'refunded'
  }
}

/** Awal hari lokal (detik unix) untuk waktu tertentu. */
export function startOfDay(unixSeconds: number): number {
  const d = new Date(unixSeconds * 1000)
  d.setHours(0, 0, 0, 0)
  return Math.floor(d.getTime() / 1000)
}

export type DayGroup<T> = {
  /** Awal hari lokal, detik unix. */
  day: number
  kind: 'today' | 'yesterday' | 'date'
  items: T[]
}

/** Kelompokkan item (urutan dipertahankan) per hari lokal. */
export function groupByDay<T extends { createdAt: number }>(items: T[], nowMs = Date.now()): DayGroup<T>[] {
  const today = startOfDay(Math.floor(nowMs / 1000))
  const yesterdayDate = new Date(today * 1000)
  yesterdayDate.setDate(yesterdayDate.getDate() - 1)
  const yesterday = Math.floor(yesterdayDate.getTime() / 1000)

  const groups: DayGroup<T>[] = []
  const byDay = new Map<number, DayGroup<T>>()
  for (const item of items) {
    const day = startOfDay(item.createdAt)
    let g = byDay.get(day)
    if (!g) {
      g = { day, kind: day === today ? 'today' : day === yesterday ? 'yesterday' : 'date', items: [] }
      byDay.set(day, g)
      groups.push(g)
    }
    g.items.push(item)
  }
  return groups
}

/** Nama yang tampil: nama penerima, alamat pendek, atau teks cadangan. */
export function displayName(
  item: Pick<ActivityItem, 'recipientName' | 'toAddress'>,
  fallback: string,
  shorten: (addr: string) => string,
): string {
  const name = item.recipientName.trim()
  if (name) return name
  if (item.toAddress) return shorten(item.toAddress)
  return fallback
}
