import { describe, expect, it } from 'vitest'
import { cleanDisplayName, MAX_NAME } from './onboarding'

describe('cleanDisplayName', () => {
  it('membuang spasi di tepi dan spasi ganda', () => {
    expect(cleanDisplayName('  Sari   Dewi ')).toBe('Sari Dewi')
  })
  it('memotong nama yang terlalu panjang', () => {
    expect(cleanDisplayName('a'.repeat(40))).toHaveLength(MAX_NAME)
  })
  it('nama kosong tetap kosong', () => {
    expect(cleanDisplayName('   ')).toBe('')
  })
})
