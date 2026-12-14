import { describe, expect, it } from 'vitest'
import { barRatios, sparkPoints } from './spark'

describe('sparkPoints', () => {
  it('maps min to the bottom and max to the top', () => {
    expect(sparkPoints([1, 3], 100, 30)).toBe('0.0,28.0 100.0,2.0')
  })
  it('handles flat and single values', () => {
    expect(sparkPoints([5, 5], 10, 10)).toBe('0.0,8.0 10.0,8.0')
    expect(sparkPoints([5], 10, 10)).toBe('5.0,8.0')
    expect(sparkPoints([], 10, 10)).toBe('')
  })
})

describe('barRatios', () => {
  it('scales to the largest value', () => {
    expect(barRatios([0, 50, 100])).toEqual([0, 0.5, 1])
  })
  it('returns zeros when nothing was sent', () => {
    expect(barRatios([0, 0])).toEqual([0, 0])
  })
})
