import { Keypair } from '@solana/web3.js'
import { describe, expect, it } from 'vitest'
import { buildClaimLink, maskClaimLink, newClaimSeed, parseClaimLink, seedMatches, transferPda } from './link'

const programId = Keypair.generate().publicKey

describe('link klaim', () => {
  it('build lalu parse menghasilkan data yang sama', () => {
    const seed = newClaimSeed()
    const claim = Keypair.fromSeed(seed)
    const pda = transferPda(claim.publicKey, programId)
    const url = buildClaimLink({
      siteOrigin: 'https://kirpul.example/',
      pda,
      seed,
      recipientName: 'Ibu Sumiati',
      senderName: 'Sari & Dewi',
      origin: 'Hong Kong',
      message: 'Untuk sekolah adik #1 ya, 100%',
    })
    expect(url.startsWith(`https://kirpul.example/c/${pda.toBase58()}#k=`)).toBe(true)
    const parsed = parseClaimLink(url)
    expect(parsed.pda.equals(pda)).toBe(true)
    expect([...parsed.seed]).toEqual([...seed])
    expect(parsed.recipientName).toBe('Ibu Sumiati')
    expect(parsed.senderName).toBe('Sari & Dewi')
    expect(parsed.origin).toBe('Hong Kong')
    expect(parsed.message).toBe('Untuk sekolah adik #1 ya, 100%')
    expect(seedMatches(parsed, claim.publicKey)).toBe(true)
    expect(maskClaimLink(url)).toContain('k=••••••')
  })

  it('menolak link tanpa k', () => {
    const pda = Keypair.generate().publicKey
    expect(() => parseClaimLink(`https://x.y/c/${pda.toBase58()}#n=a`)).toThrow()
  })
})
