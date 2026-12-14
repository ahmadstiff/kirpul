import { describe, expect, it } from 'vitest'
import { parseLocalNumber, toBase, shortAddress } from './format'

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
