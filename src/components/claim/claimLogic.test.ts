import { Keypair } from '@solana/web3.js'
import { describe, expect, it } from 'vitest'
import { ApiError, type CashoutRow } from '../../lib/api'
import {
  claimViewOf,
  classifyClaimError,
  destinationLabel,
  parseSolanaAddress,
  rankExchanges,
  trustToneOf,
  whatsappShareUrl,
} from './claimLogic'

const row = (id: string, last: number, trust: CashoutRow['trustScore'] = 'green'): CashoutRow => ({
  exchangeId: id,
  exchangeName: id,
  last,
  volume24h: 1000,
  spreadPct: 0.2,
  trustScore: trust,
  tradeUrl: null,
  lastTradedAt: '2026-12-14T00:00:00Z',
})

describe('claimViewOf', () => {
  const base = { linkOk: true, found: true, seedOk: true, status: 'open' as const, expiresAt: 2000, nowSec: 1000 }
  it('checks link, account and seed first', () => {
    expect(claimViewOf({ ...base, linkOk: false })).toBe('invalid')
    expect(claimViewOf({ ...base, found: false })).toBe('notfound')
    expect(claimViewOf({ ...base, seedOk: false })).toBe('mismatch')
  })
  it('maps on-chain status and expiry', () => {
    expect(claimViewOf(base)).toBe('waiting')
    expect(claimViewOf({ ...base, nowSec: 2000 })).toBe('expired')
    expect(claimViewOf({ ...base, status: 'claimed' })).toBe('claimed')
    expect(claimViewOf({ ...base, status: 'refunded', nowSec: 3000 })).toBe('refunded')
  })
})

describe('parseSolanaAddress', () => {
  const addr = Keypair.generate().publicKey.toBase58()
  it('accepts plain addresses with spaces', () => {
    expect(parseSolanaAddress(`  ${addr} `)?.toBase58()).toBe(addr)
  })
  it('accepts solana: URIs from QR codes', () => {
    expect(parseSolanaAddress(`solana:${addr}?amount=1&label=x`)?.toBase58()).toBe(addr)
  })
  it('rejects garbage and EVM addresses', () => {
    expect(parseSolanaAddress('')).toBeNull()
    expect(parseSolanaAddress('hello world')).toBeNull()
    expect(parseSolanaAddress('0x52908400098527886E0F7030069857D2E4169EE7')).toBeNull()
    expect(parseSolanaAddress(`${addr}0OIl`)).toBeNull()
  })
})

describe('rankExchanges', () => {
  it('sorts by best IDR price and computes what the recipient gets', () => {
    const out = rankExchanges([row('reku', 16090), row('indodax', 16180), row('toko', 16150), row('bad', 0)], 10)
    expect(out.map((r) => r.exchangeId)).toEqual(['indodax', 'toko', 'reku'])
    expect(out[0].best).toBe(true)
    expect(out[1].best).toBe(false)
    expect(out[0].gets).toBe(161800)
  })
  it('keeps server order on ties', () => {
    expect(rankExchanges([row('a', 1), row('b', 1)], 1).map((r) => r.exchangeId)).toEqual(['a', 'b'])
  })
})

describe('trustToneOf', () => {
  it('maps CoinGecko trust scores', () => {
    expect(trustToneOf('green')).toBe('trusted')
    expect(trustToneOf('yellow')).toBe('check')
    expect(trustToneOf('red')).toBe('low')
    expect(trustToneOf(null)).toBe('unknown')
  })
})

describe('classifyClaimError', () => {
  it('maps relay error codes', () => {
    expect(classifyClaimError(new ApiError(409, 'NOT_OPEN', null))).toEqual({ stage: 'failed', code: 'NOT_OPEN' })
    expect(classifyClaimError(new ApiError(500, 'WEIRD', null))).toEqual({ stage: 'failed', code: 'HTTP_ERROR' })
  })
  it('maps local errors', () => {
    expect(classifyClaimError(new Error('SEED_MISMATCH')).code).toBe('SEED_MISMATCH')
    expect(classifyClaimError(new Error('TX_FAILED: {}')).code).toBe('TX_FAILED')
    expect(classifyClaimError(new Error('block height exceeded'))).toEqual({ stage: 'expired', code: 'TIMEOUT' })
    expect(classifyClaimError(new TypeError('Failed to fetch')).code).toBe('NETWORK')
  })
})

describe('share and labels', () => {
  it('builds a WhatsApp share link without a phone number', () => {
    expect(whatsappShareUrl('Thanks & see you')).toBe('https://wa.me/?text=Thanks%20%26%20see%20you')
  })
  it('names the destination', () => {
    expect(destinationLabel('Indodax', 'whatever')).toBe('Indodax')
    expect(destinationLabel(null, '7xKpAAAAAAAAAAAA9f2A')).toBe('7xKp…9f2A')
  })
})
