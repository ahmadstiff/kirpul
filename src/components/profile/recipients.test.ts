import { describe, expect, it } from 'vitest'
import type { SentEntry } from '../../stores/sent'
import { savedRecipients } from './recipients'

const entry = (recipientName: string, createdAt: number): SentEntry => ({
  link: '',
  currency: 'HKD',
  localAmount: 0,
  idrEstimate: 0,
  recipientName,
  createdAt,
})

describe('savedRecipients', () => {
  it('menggabungkan nama yang sama dan mengurutkan terbaru dulu', () => {
    const list = savedRecipients({
      a: entry('Mom', 1),
      b: entry('dad', 2),
      c: entry('mom ', 3),
      d: entry('', 4),
    })
    expect(list).toEqual([
      { name: 'mom', count: 2, lastAt: 3 },
      { name: 'dad', count: 1, lastAt: 2 },
    ])
  })
  it('kosong bila belum ada kiriman', () => {
    expect(savedRecipients({})).toEqual([])
  })
})
