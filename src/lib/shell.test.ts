import { describe, expect, it } from 'vitest'
import { shellOf } from './shell'

describe('shellOf', () => {
  describe('positive cases', () => {
    it('returns flow when the matched child route declares it', () => {
      expect(shellOf([{}, { handle: { shell: 'flow' } }])).toBe('flow')
    })
  })

  describe('negative cases', () => {
    it('returns app when no match has a handle', () => {
      expect(shellOf([{}, { handle: undefined }])).toBe('app')
    })

    it('returns app for an unknown shell value', () => {
      expect(shellOf([{ handle: { shell: 'wide' } }])).toBe('app')
    })
  })

  describe('edge cases', () => {
    it('returns app for no matches', () => {
      expect(shellOf([])).toBe('app')
    })

    it('ignores a handle without a shell', () => {
      expect(shellOf([{ handle: null }, { handle: 'flow' }, { handle: {} }])).toBe('app')
    })
  })
})
