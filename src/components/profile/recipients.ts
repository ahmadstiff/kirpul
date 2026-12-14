import type { SentEntry } from '../../stores/sent'

export type SavedRecipient = { name: string; count: number; lastAt: number }

/** Penerima unik dari riwayat kirim di perangkat (nama sama tanpa beda huruf besar kecil digabung). Terbaru dulu. */
export function savedRecipients(byPda: Record<string, SentEntry>): SavedRecipient[] {
  const map = new Map<string, SavedRecipient>()
  for (const e of Object.values(byPda)) {
    const name = e.recipientName?.trim()
    if (!name) continue
    const key = name.toLowerCase()
    const cur = map.get(key)
    if (cur) {
      cur.count += 1
      if (e.createdAt > cur.lastAt) {
        cur.lastAt = e.createdAt
        cur.name = name
      }
    } else {
      map.set(key, { name, count: 1, lastAt: e.createdAt })
    }
  }
  return [...map.values()].sort((a, b) => b.lastAt - a.lastAt)
}
