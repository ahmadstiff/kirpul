import { WalletReadyState } from '@solana/wallet-adapter-base'
import { describe, expect, it } from 'vitest'
import { classifyConnectError, isConnectable, isInstalled, safeNext } from './wallets'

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
