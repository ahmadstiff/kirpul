import { queryKeys } from './queryKeys'
import { useConnection, useWallet } from '@solana/wallet-adapter-react'
import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ComputeBudgetProgram,
  type Connection,
  type PublicKey,
  type Signer,
  Transaction,
  type TransactionInstruction,
} from '@solana/web3.js'
import { useCallback, useState } from 'react'
import { classifyTxError, TX_IDLE, type TxState, txErrorText } from './txStage'

export type BuiltTx<TResult> = {
  instructions: TransactionInstruction[]
  /** Signer tambahan selain wallet (jarang dipakai). */
  signers?: Signer[]
  result: TResult
}

type Options<TVars, TResult> = {
  /** Bangun instruksi. Wallet pengirim = feePayer dan penanda tangan. */
  build: (vars: TVars, ctx: { publicKey: PublicKey; connection: Connection }) => Promise<BuiltTx<TResult>>
  /** Query yang di-invalidate setelah konfirmasi 'confirmed'. */
  invalidate: (vars: TVars, out: TResult & { signature: string }, publicKey: PublicKey) => QueryKey[]
  computeUnitPrice?: number // micro-lamports, opsional
  /** Efek samping setelah konfirmasi, mis. simpan ke store lokal. */
  onConfirmed?: (out: TResult & { signature: string }, vars: TVars) => void
}

/**
 * Helper kontrak: bangun tx, minta tanda tangan wallet, kirim, confirmTransaction(sent,'confirmed'),
 * lalu Promise.all(invalidateQueries). `tx` memberi tahap untuk TxProgress:
 * signing -> sending -> confirming (ada signature) -> success | rejected | expired | failed.
 */
export function useTxMutation<TVars, TResult>(opts: Options<TVars, TResult>) {
  const { connection } = useConnection()
  const { publicKey, sendTransaction, signTransaction } = useWallet()
  const qc = useQueryClient()
  const [tx, setTx] = useState<TxState>(TX_IDLE)

  const mutation = useMutation({
    mutationFn: async (vars: TVars) => {
      if (!publicKey) throw new Error('WALLET_NOT_CONNECTED')
      setTx({ stage: 'signing', signature: null, error: null })
      const built = await opts.build(vars, { publicKey, connection })
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed')
      const t = new Transaction({ feePayer: publicKey, blockhash, lastValidBlockHeight })
      if (opts.computeUnitPrice) {
        t.add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: opts.computeUnitPrice }))
      }
      t.add(...built.instructions)

      let signature: string
      if (signTransaction) {
        // Pisahkan tanda tangan dan pengiriman supaya UI bisa menampilkan dua tahap.
        if (built.signers?.length) t.partialSign(...built.signers)
        const signed = await signTransaction(t)
        setTx({ stage: 'sending', signature: null, error: null })
        signature = await connection.sendRawTransaction(signed.serialize(), {
          preflightCommitment: 'confirmed',
        })
      } else {
        signature = await sendTransaction(t, connection, {
          signers: built.signers,
          preflightCommitment: 'confirmed',
        })
      }
      setTx({ stage: 'confirming', signature, error: null })
      const conf = await connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, 'confirmed')
      if (conf.value.err) {
        const err = new Error(`TX_FAILED: ${JSON.stringify(conf.value.err)}`)
        ;(err as Error & { signature?: string }).signature = signature
        throw err
      }
      return { ...built.result, signature }
    },
    onSuccess: async (out, vars) => {
      opts.onConfirmed?.(out, vars)
      if (publicKey) {
        await Promise.all(
          // Nilai rupiah saldo (/api/portfolio) selalu ikut disegarkan setelah transaksi.
          [...opts.invalidate(vars, out, publicKey), queryKeys.portfolio(publicKey.toBase58())].map((queryKey) =>
            qc.invalidateQueries({ queryKey }),
          ),
        )
      }
      setTx({ stage: 'success', signature: out.signature, error: null })
    },
    onError: (err) => {
      setTx((prev) => ({
        stage: classifyTxError(err),
        signature: (err as { signature?: string }).signature ?? prev.signature,
        error: txErrorText(err),
      }))
    },
  })

  const resetTx = useCallback(() => {
    setTx(TX_IDLE)
    mutation.reset()
  }, [mutation])

  return Object.assign(mutation, { tx, resetTx })
}
