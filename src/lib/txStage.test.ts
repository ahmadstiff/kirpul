import { describe, expect, it } from 'vitest'
import { classifyTxError } from './txStage'

describe('classifyTxError', () => {
  it('detects wallet rejection', () => {
    expect(classifyTxError({ name: 'WalletSignTransactionError', message: 'User rejected the request.' })).toBe('rejected')
    expect(classifyTxError({ code: 4001, message: 'x' })).toBe('rejected')
  })
  it('detects expiry', () => {
    expect(classifyTxError({ name: 'TransactionExpiredBlockheightExceededError', message: 'x' })).toBe('expired')
    expect(classifyTxError(new Error('Signature abc has expired: block height exceeded.'))).toBe('expired')
  })
  it('falls back to failed', () => {
    expect(classifyTxError(new Error('TX_FAILED: {"InstructionError":[0,{"Custom":6001}]}'))).toBe('failed')
  })
})
