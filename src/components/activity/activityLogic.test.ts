import { describe, expect, it } from 'vitest'
import { groupByDay, matchesFilter, parseFilter } from './activityLogic'

const sec = (d: Date) => Math.floor(d.getTime() / 1000)

describe('parseFilter', () => {
  it('reads known values, case insensitive', () => {
    expect(parseFilter('waiting')).toBe('waiting')
    expect(parseFilter('Claimed')).toBe('claimed')
    expect(parseFilter('refunded')).toBe('refunded')
  })
  it('falls back to all', () => {
    expect(parseFilter(null)).toBe('all')
    expect(parseFilter('expired')).toBe('all')
    expect(parseFilter('')).toBe('all')
  })
})

describe('matchesFilter', () => {
  it('puts expired under waiting', () => {
    expect(matchesFilter({ status: 'expired' }, 'waiting')).toBe(true)
    expect(matchesFilter({ status: 'waiting' }, 'waiting')).toBe(true)
    expect(matchesFilter({ status: 'claimed' }, 'waiting')).toBe(false)
  })
  it('puts direct sends under claimed', () => {
    expect(matchesFilter({ status: 'sent' }, 'claimed')).toBe(true)
    expect(matchesFilter({ status: 'refunded' }, 'claimed')).toBe(false)
  })
  it('all matches everything', () => {
    for (const s of ['waiting', 'expired', 'claimed', 'refunded', 'sent'] as const) {
      expect(matchesFilter({ status: s }, 'all')).toBe(true)
    }
  })
})

describe('groupByDay', () => {
  const now = new Date(2026, 11, 14, 15, 0, 0)
  it('labels today, yesterday and older days', () => {
    const items = [
      { id: 'a', createdAt: sec(new Date(2026, 11, 14, 9, 0)) },
      { id: 'b', createdAt: sec(new Date(2026, 11, 14, 1, 0)) },
      { id: 'c', createdAt: sec(new Date(2026, 11, 13, 23, 59)) },
      { id: 'd', createdAt: sec(new Date(2026, 11, 10, 12, 0)) },
    ]
    const groups = groupByDay(items, now.getTime())
    expect(groups.map((g) => g.kind)).toEqual(['today', 'yesterday', 'date'])
    expect(groups[0].items.map((i) => i.id)).toEqual(['a', 'b'])
    expect(groups[1].items.map((i) => i.id)).toEqual(['c'])
    expect(groups[2].day).toBe(sec(new Date(2026, 11, 10)))
  })
  it('handles yesterday across a month boundary', () => {
    const groups = groupByDay([{ createdAt: sec(new Date(2026, 10, 30, 8)) }], new Date(2026, 11, 1, 8).getTime())
    expect(groups[0].kind).toBe('yesterday')
  })
  it('returns nothing for no items', () => {
    expect(groupByDay([], now.getTime())).toEqual([])
  })
})
