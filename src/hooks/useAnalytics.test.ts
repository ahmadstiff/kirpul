import { describe, expect, it } from 'vitest'
import {
  type AnalyticsItem,
  averageRate,
  bankFeeSaved,
  byRecipient,
  changePct,
  monthlyBuckets,
  periodBounds,
  summarize,
} from './useAnalytics'

const at = (y: number, m: number, d: number) => Math.floor(new Date(y, m, d, 12).getTime() / 1000)
const item = (over: Partial<AnalyticsItem>): AnalyticsItem => ({
  status: 'claimed',
  amountUi: 10,
  idr: 160_000,
  recipientName: 'Mom',
  createdAt: at(2026, 11, 5),
  ...over,
})
const NOW = new Date(2026, 11, 14, 10)

describe('periodBounds', () => {
  it('month covers the calendar month and the one before', () => {
    const b = periodBounds('month', NOW)
    expect(new Date(b.start * 1000)).toEqual(new Date(2026, 11, 1))
    expect(new Date(b.end * 1000)).toEqual(new Date(2027, 0, 1))
    expect(new Date(b.prevStart * 1000)).toEqual(new Date(2026, 10, 1))
    expect(b.prevEnd).toBe(b.start)
  })
  it('year covers the calendar year', () => {
    const b = periodBounds('year', NOW)
    expect(new Date(b.start * 1000)).toEqual(new Date(2026, 0, 1))
    expect(new Date(b.prevStart * 1000)).toEqual(new Date(2025, 0, 1))
  })
  it('january looks back to december', () => {
    const b = periodBounds('month', new Date(2027, 0, 3))
    expect(new Date(b.prevStart * 1000)).toEqual(new Date(2026, 11, 1))
  })
})

describe('small helpers', () => {
  it('changePct', () => {
    expect(changePct(155, 100)).toBeCloseTo(55)
    expect(changePct(50, 100)).toBeCloseTo(-50)
    expect(changePct(10, 0)).toBeNull()
  })
  it('averageRate is amount weighted with fallback', () => {
    expect(averageRate([{ amountUi: 10, idr: 160_000 }, { amountUi: 30, idr: 492_000 }], 1)).toBeCloseTo(16_300)
    expect(averageRate([], 16_200)).toBe(16_200)
  })
  it('bankFeeSaved uses 6.5 percent', () => {
    expect(bankFeeSaved(1_000_000)).toBeCloseTo(65_000)
    expect(bankFeeSaved(-5)).toBe(0)
  })
})

describe('byRecipient', () => {
  it('groups names case insensitively and sorts by rupiah', () => {
    const rows = byRecipient([
      item({ recipientName: 'Mom', idr: 600 }),
      item({ recipientName: 'mom ', idr: 200 }),
      item({ recipientName: 'Dad', idr: 200 }),
    ])
    expect(rows.map((r) => r.name)).toEqual(['Mom', 'Dad'])
    expect(rows[0].share).toBeCloseTo(0.8)
    expect(rows[0].count).toBe(2)
  })
  it('uses the address when there is no name, and folds the tail into others', () => {
    const rows = byRecipient(
      [
        item({ recipientName: '', toAddress: 'AAA', idr: 50 }),
        item({ recipientName: 'B', idr: 40 }),
        item({ recipientName: 'C', idr: 30 }),
        item({ recipientName: 'D', idr: 20 }),
      ],
      2,
    )
    expect(rows[0]).toMatchObject({ name: '', address: 'AAA' })
    expect(rows).toHaveLength(3)
    expect(rows[2]).toMatchObject({ others: true, idr: 50, count: 2 })
    expect(rows.reduce((s, r) => s + r.share, 0)).toBeCloseTo(1)
  })
})

describe('monthlyBuckets', () => {
  it('returns the last n months with the current one last', () => {
    const b = monthlyBuckets([item({ amountUi: 5 }), item({ amountUi: 7, createdAt: at(2026, 9, 2) })], 6, NOW)
    expect(b).toHaveLength(6)
    expect(new Date(b[0].start * 1000)).toEqual(new Date(2026, 6, 1))
    expect(b[5]).toMatchObject({ usd: 5, current: true })
    expect(b[3].usd).toBe(7)
  })
})

describe('summarize', () => {
  const items: AnalyticsItem[] = [
    item({ amountUi: 100, idr: 1_620_000, status: 'claimed' }),
    item({ amountUi: 55, idr: 891_000, status: 'waiting', recipientName: 'Dad', createdAt: at(2026, 11, 12) }),
    item({ amountUi: 40, idr: 640_000, status: 'refunded', createdAt: at(2026, 11, 13) }),
    item({ amountUi: 100, idr: 1_600_000, createdAt: at(2026, 10, 20) }),
  ]
  it('totals the month without refunds and compares with last month', () => {
    const s = summarize(items, 'month', NOW, 16_000)
    expect(s.totalUsd).toBe(155)
    expect(s.totalIdr).toBe(2_511_000)
    expect(s.count).toBe(2)
    expect(s.claimed).toBe(1)
    expect(s.waiting).toBe(1)
    expect(s.changePct).toBeCloseTo(55)
    expect(s.avgRate).toBeCloseTo(2_511_000 / 155)
    expect(s.avgRateIsFallback).toBe(false)
    expect(s.savedIdr).toBeCloseTo(2_511_000 * 0.065)
    expect(s.recipients.map((r) => r.name)).toEqual(['Mom', 'Dad'])
    expect(s.buckets).toHaveLength(6)
    expect(s.hasHistory).toBe(true)
  })
  it('year view has 12 buckets and no previous year', () => {
    const s = summarize(items, 'year', NOW, 16_000)
    expect(s.totalUsd).toBe(255)
    expect(s.changePct).toBeNull()
    expect(s.buckets).toHaveLength(12)
  })
  it('empty history falls back to the current rate', () => {
    const s = summarize([], 'month', NOW, 16_200)
    expect(s.hasHistory).toBe(false)
    expect(s.avgRate).toBe(16_200)
    expect(s.avgRateIsFallback).toBe(true)
    expect(s.recipients).toEqual([])
  })
})

describe('withRateAtSend', () => {
  it('uses backend rate at send for link items only', async () => {
    const { withRateAtSend } = await import('./useAnalytics')
    const items = [
      { id: 'pda1', kind: 'link' as const, amountUi: 10, idr: 1 },
      { id: 'sig1', kind: 'direct' as const, amountUi: 5, idr: 2 },
      { id: 'pda2', kind: 'link' as const, amountUi: 3, idr: 3 },
    ]
    const out = withRateAtSend(items, [
      { pda: 'pda1', amount: 10, rateIdrAtSend: 16_000 },
      { pda: 'pda2', amount: 3, rateIdrAtSend: null },
    ])
    expect(out.map((i) => i.idr)).toEqual([160_000, 2, 3])
  })
})
