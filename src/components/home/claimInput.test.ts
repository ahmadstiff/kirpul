import { Keypair } from '@solana/web3.js'
import { describe, expect, it } from 'vitest'
import { buildClaimLink, newClaimSeed } from '../../lib/link'
import { claimPathFromInput } from './claimInput'

const pda = Keypair.generate().publicKey
const link = buildClaimLink({
  siteOrigin: 'https://kirpul.example',
  pda,
  seed: newClaimSeed(),
  recipientName: 'Ibu',
  senderName: 'Sari',
  origin: 'Hong Kong',
})
const hash = link.slice(link.indexOf('#'))

describe('claimPathFromInput', () => {
  it('URL penuh jadi path dengan hash', () => {
    expect(claimPathFromInput(link)).toBe(`/c/${pda.toBase58()}${hash}`)
  })
  it('menerima spasi di tepi dan URL tanpa https://', () => {
    expect(claimPathFromInput(`  ${link.replace('https://', '')} \n`)).toBe(`/c/${pda.toBase58()}${hash}`)
  })
  it('menerima path saja', () => {
    expect(claimPathFromInput(`/c/${pda.toBase58()}${hash}`)).toBe(`/c/${pda.toBase58()}${hash}`)
  })
  it('menolak link tanpa kunci klaim', () => {
    expect(claimPathFromInput(`https://kirpul.example/c/${pda.toBase58()}`)).toBeNull()
  })
  it('menolak teks acak dan teks kosong', () => {
    expect(claimPathFromInput('halo')).toBeNull()
    expect(claimPathFromInput('   ')).toBeNull()
  })
})
