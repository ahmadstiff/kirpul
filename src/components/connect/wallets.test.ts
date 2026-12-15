import { WalletReadyState } from '@solana/wallet-adapter-base'
import { describe, expect, it } from 'vitest'
import { classifyConnectError, isConnectable, isInstalled, safeNext, walletIcon } from './wallets'

describe('status wallet', () => {
  it('Installed terdeteksi, Loadable bisa dihubungkan tapi tidak dianggap terpasang', () => {
    expect(isInstalled(WalletReadyState.Installed)).toBe(true)
    expect(isInstalled(WalletReadyState.Loadable)).toBe(false)
    expect(isConnectable(WalletReadyState.Loadable)).toBe(true)
    expect(isConnectable(WalletReadyState.NotDetected)).toBe(false)
    expect(isConnectable(undefined)).toBe(false)
  })
})

describe('classifyConnectError', () => {
  it('penolakan pengguna', () => {
    expect(classifyConnectError(new Error('User rejected the request.'))).toBe('rejected')
    const closed = new Error('')
    closed.name = 'WalletWindowClosedError'
    expect(classifyConnectError(closed)).toBe('rejected')
    const wrapped = Object.assign(new Error('Unexpected error'), { error: { code: 4001 } })
    expect(classifyConnectError(wrapped)).toBe('rejected')
  })
  it('error lain', () => {
    expect(classifyConnectError(new Error('Wallet locked'))).toBe('failed')
    expect(classifyConnectError('boom')).toBe('failed')
  })
})

describe('safeNext', () => {
  it('hanya path internal', () => {
    expect(safeNext('/send')).toBe('/send')
    expect(safeNext('/c/abc#k=1')).toBe('/c/abc#k=1')
    expect(safeNext(null)).toBe('/')
    expect(safeNext('https://evil.example')).toBe('/')
    expect(safeNext('//evil.example')).toBe('/')
    expect(safeNext('/connect?next=/x')).toBe('/')
  })
})

describe('walletIcon', () => {
  describe('positive cases', () => {
    it('returns a data:image icon', () => {
      const icon = 'data:image/svg+xml;base64,PHN2Zy8+'
      expect(walletIcon({ icon })).toBe(icon)
    })
  })
  describe('negative cases', () => {
    it.each(['javascript:alert(1)', 'https://evil.example/logo.png', 'data:text/html,<script></script>'])(
      'rejects %s',
      (icon) => expect(walletIcon({ icon })).toBeUndefined(),
    )
  })
  describe('edge cases', () => {
    it('returns nothing for a missing wallet or icon', () => {
      expect(walletIcon(undefined)).toBeUndefined()
      expect(walletIcon({})).toBeUndefined()
      expect(walletIcon({ icon: '' })).toBeUndefined()
      expect(walletIcon({ icon: 42 })).toBeUndefined()
    })
  })
})
