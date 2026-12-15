import { describe, expect, it } from 'vitest'
import { formatLocal, parseLocalNumber, shortAddress, toBase } from './format'

describe('parseLocalNumber', () => {
  it('reads dot and comma decimals', () => {
    expect(parseLocalNumber('64.10')).toBe(64.1)
    expect(parseLocalNumber('64,10')).toBe(64.1)
  })
  it('reads mixed separators', () => {
    expect(parseLocalNumber('1.234,56')).toBe(1234.56)
    expect(parseLocalNumber('1,234.56')).toBe(1234.56)
  })
  it('reads repeated thousands', () => {
    expect(parseLocalNumber('1.000.000')).toBe(1000000)
  })
  it('returns 0 for junk', () => {
    expect(parseLocalNumber('')).toBe(0)
    expect(parseLocalNumber('abc')).toBe(0)
  })
})

describe('toBase', () => {
  it('avoids float drift', () => {
    expect(toBase(64.1)).toBe(64_100_000n)
    expect(toBase(0.29)).toBe(290_000n)
  })
})

describe('shortAddress', () => {
  it('shortens', () => {
    expect(shortAddress('7xKpAAAABBBBCCCC9f2A')).toBe('7xKp…9f2A')
  })
})

describe('formatLocal', () => {
  describe('positive cases', () => {
    it('keeps two decimals for SGD', () => {
      expect(formatLocal(1.3, 'SGD')).toBe('SGD 1.30')
    })
  })

  describe('negative cases', () => {
    it('shows no decimals for KRW', () => {
      expect(formatLocal(1338.45, 'KRW')).toBe('KRW 1,338')
    })
  })

  describe('edge cases', () => {
    it('pads a whole amount', () => {
      expect(formatLocal(500, 'HKD')).toBe('HKD 500.00')
    })

    it('formats zero', () => {
      expect(formatLocal(0, 'USD')).toBe('USD 0.00')
    })
  })
})
