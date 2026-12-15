import { Keypair, PublicKey } from '@solana/web3.js'
import { describe, expect, it } from 'vitest'
import {
  amountIssue,
  baseToInput,
  isValidAddress,
  localEquivalent,
  parseSolanaInput,
  sanitizeAmountInput,
  toPublicKey,
} from './sendLogic'

const addr = Keypair.generate().publicKey.toBase58()
// PDA (off-curve) juga harus diterima.
const pda = PublicKey.findProgramAddressSync([new TextEncoder().encode('x')], Keypair.generate().publicKey)[0].toBase58()

describe('alamat Solana', () => {
  it('menerima alamat base58 dan alamat off-curve', () => {
    expect(isValidAddress(addr)).toBe(true)
    expect(isValidAddress(`  ${addr}\n`)).toBe(true)
    expect(isValidAddress(pda)).toBe(true)
  })

  it('menolak teks yang bukan alamat', () => {
    expect(toPublicKey('')).toBeNull()
    expect(toPublicKey('hello')).toBeNull()
    expect(toPublicKey('0x52908400098527886E0F7030069857D2E4169EE7')).toBeNull()
    expect(toPublicKey(`${addr}O`)).toBeNull()
  })
})

describe('parseSolanaInput', () => {
  it('alamat polos', () => {
    expect(parseSolanaInput(addr)).toBe(addr)
  })

  it('URI solana: dengan parameter', () => {
    expect(parseSolanaInput(`solana:${addr}?amount=1.5&spl-token=abc&label=Mom`)).toBe(addr)
    expect(parseSolanaInput(`SOLANA:${addr}`)).toBe(addr)
    expect(parseSolanaInput(`solana://${addr}`)).toBe(addr)
  })

  it('menolak QR lain', () => {
    expect(parseSolanaInput('https://example.com')).toBeNull()
    expect(parseSolanaInput('solana:https%3A%2F%2Fpay.example.com')).toBeNull()
    expect(parseSolanaInput('ethereum:0xabc')).toBeNull()
    expect(parseSolanaInput('   ')).toBeNull()
  })
})

describe('sanitizeAmountInput', () => {
  it('membuang karakter selain angka dan satu pemisah', () => {
    expect(sanitizeAmountInput('12a3.4.5')).toBe('123.45')
    expect(sanitizeAmountInput('1,5')).toBe('1,5')
    expect(sanitizeAmountInput('Rp 1000')).toBe('1000')
  })

  it('membatasi jumlah desimal', () => {
    expect(sanitizeAmountInput('1.23456')).toBe('1.23')
    expect(sanitizeAmountInput('1.1234567', 6)).toBe('1.123456')
    expect(sanitizeAmountInput('5.5', 0)).toBe('55')
  })

  it('merapikan nol di depan', () => {
    expect(sanitizeAmountInput('007')).toBe('7')
    expect(sanitizeAmountInput('.5')).toBe('0.5')
    expect(sanitizeAmountInput('00.5')).toBe('0.5')
    expect(sanitizeAmountInput('0')).toBe('0')
  })
})

describe('amountIssue', () => {
  const maxBase = 100_000_000n
  it('kosong, terlalu besar, saldo kurang, atau aman', () => {
    expect(amountIssue({ amountBase: 0n, balanceBase: 10n, maxBase })).toBe('empty')
    expect(amountIssue({ amountBase: 100_000_001n, balanceBase: 999_000_000n, maxBase })).toBe('tooLarge')
    expect(amountIssue({ amountBase: 5_000_000n, balanceBase: 4_999_999n, maxBase })).toBe('insufficient')
    expect(amountIssue({ amountBase: 5_000_000n, balanceBase: 5_000_000n, maxBase })).toBeNull()
  })
})

describe('baseToInput dan localEquivalent', () => {
  it('base unit ke teks', () => {
    expect(baseToInput(1_500_000n)).toBe('1.5')
    expect(baseToInput(100_000_000n)).toBe('100')
    expect(baseToInput(1n)).toBe('0.000001')
    expect(baseToInput(0n)).toBe('0')
  })
})

describe('localEquivalent', () => {
  describe('positive cases', () => {
    it('converts a token amount at the local price', () => {
      expect(localEquivalent(1, 1.3)).toBe(1.3)
      expect(localEquivalent(10, 7.8)).toBe(78)
    })
  })

  describe('negative cases', () => {
    it('is 0 for a zero or invalid price', () => {
      expect(localEquivalent(5, 0)).toBe(0)
      expect(localEquivalent(5, Number.NaN)).toBe(0)
    })

    it('is 0 for an empty or negative amount', () => {
      expect(localEquivalent(0, 7.8)).toBe(0)
      expect(localEquivalent(-1, 7.8)).toBe(0)
    })
  })

  describe('edge cases', () => {
    it('rounds down to 2 decimals', () => {
      expect(localEquivalent(1, 1.239)).toBe(1.23)
      expect(localEquivalent(0.01, 1.3)).toBe(0.01)
    })
  })
})
