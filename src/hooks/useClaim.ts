import { useConnection } from '@solana/wallet-adapter-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ComputeBudgetProgram, type PublicKey, Transaction } from '@solana/web3.js'
import { useCallback, useState } from 'react'
import { type ClaimErrorCode, classifyClaimError } from '../components/claim/claimLogic'
import { postJson } from '../lib/api'
import { env } from '../lib/env'
import type { ClaimLink } from '../lib/link'
import { claimIx, type TransferAccount } from '../lib/program'
import { queryKeys } from '../lib/queryKeys'
import { TX_IDLE, type TxState } from '../lib/txStage'
import { useReadonlyProgram } from './useProgram'

export type ClaimVars = {
  link: ClaimLink
  transfer: TransferAccount
  /** Wallet penerima atau alamat deposit exchange (jaringan Solana). */
  recipient: PublicKey
}

export type ClaimOut = { signature: string; pda: string; recipient: string; mint: string }

/**
 * Klaim tanpa wallet (kontrak "Alur klaim tanpa wallet"):
 * 1. recentBlockhash dari RPC, tx = ComputeBudget + claim ix, feePayer = VITE_RELAYER_PUBKEY.
 * 2. partialSign dengan claim keypair, serialize({ requireAllSignatures: false }) base64.
 * 3. POST /api/claim/relay -> { signature }, lalu confirmTransaction dengan blockhash yang sama.
 * Tahap untuk TxProgress (tanpa signing): sending -> confirming -> success | expired | failed.
 * invalidate: transfer(pda), balance(recipient).
 */
export function useClaim() {
  const { connection } = useConnection()
  const program = useReadonlyProgram()
  const qc = useQueryClient()
  const [tx, setTx] = useState<TxState>(TX_IDLE)
  const [errorCode, setErrorCode] = useState<ClaimErrorCode | null>(null)

  const mutation = useMutation({
    mutationFn: async ({ link, transfer, recipient }: ClaimVars): Promise<ClaimOut> => {
      setErrorCode(null)
      setTx({ stage: 'sending', signature: null, error: null })
      const relayer = env.relayerPubkey
      if (!relayer) throw new Error('RELAYER_NOT_CONFIGURED')
      if (!link.claimKeypair.publicKey.equals(transfer.claimPubkey)) throw new Error('SEED_MISMATCH')

      const ix = await claimIx(program, {
        claimPubkey: link.claimKeypair.publicKey,
        payer: relayer,
        recipient,
        pda: link.pda,
        sender: transfer.sender,
        mint: transfer.mint,
      })
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed')
      const t = new Transaction({ feePayer: relayer, blockhash, lastValidBlockHeight })
      t.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 120_000 }), ix)
      t.partialSign(link.claimKeypair)
      const b64 = t.serialize({ requireAllSignatures: false, verifySignatures: false }).toString('base64')

      const { signature } = await postJson<{ signature: string }>('/api/claim/relay', { tx: b64 })
      setTx({ stage: 'confirming', signature, error: null })

      const conf = await connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, 'confirmed')
      if (conf.value.err) {
        const err = new Error(`TX_FAILED: ${JSON.stringify(conf.value.err)}`)
        ;(err as Error & { signature?: string }).signature = signature
        throw err
      }
      return { signature, pda: link.pda.toBase58(), recipient: recipient.toBase58(), mint: transfer.mint.toBase58() }
    },
    onSuccess: async (out) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.transfer(out.pda) }),
        qc.invalidateQueries({ queryKey: queryKeys.balance(out.recipient, out.mint) }),
      ])
      setTx({ stage: 'success', signature: out.signature, error: null })
    },
    onError: (err, vars) => {
      const { stage, code } = classifyClaimError(err)
      setErrorCode(code)
      // Status akun bisa saja sudah berubah (diklaim di tab lain, kedaluwarsa).
      void qc.invalidateQueries({ queryKey: queryKeys.transfer(vars.link.pda.toBase58()) })
      setTx((prev) => ({
        stage,
        signature: (err as { signature?: string }).signature ?? prev.signature,
        error: null,
      }))
    },
  })

  const resetTx = useCallback(() => {
    setTx(TX_IDLE)
    setErrorCode(null)
    mutation.reset()
  }, [mutation])

  return Object.assign(mutation, { tx, errorCode, resetTx })
}
