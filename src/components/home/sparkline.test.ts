import { describe, expect, it } from 'vitest'
import { greetingKey, sparkArea, sparkPoints } from './sparkline'

describe('sparkPoints', () => {
  it('nilai terendah di bawah, tertinggi di atas', () => {
    expect(sparkPoints([1, 3, 2], 100, 50, 0)).toBe('0,50 50,0 100,25')
  })
  it('deret datar ada di tengah', () => {
    expect(sparkPoints([5, 5], 100, 40)).toBe('0,20 100,20')
  })
  it('kosong menghasilkan string kosong', () => {
    expect(sparkPoints([])).toBe('')
    expect(sparkArea('')).toBe('')
  })
  it('area ditutup ke dasar', () => {
    expect(sparkArea('0,10 100,20', 100, 50)).toBe('0,50 0,10 100,20 100,50')
  })
})

describe('greetingKey', () => {
  it('pagi, siang, malam', () => {
    expect(greetingKey(8)).toBe('morning')
    expect(greetingKey(13)).toBe('afternoon')
    expect(greetingKey(21)).toBe('evening')
    expect(greetingKey(2)).toBe('evening')
  })
})
