import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
} from '@solana/spl-token'
import { PublicKey } from '@solana/web3.js'
import { env } from '../lib/env'
import { shortAddress } from '../lib/format'
import { ataOf } from '../lib/program'
import { queryKeys } from '../lib/queryKeys'
import { TOKENS, type TokenSymbol } from '../lib/tokens'
import { useTxMutation } from '../lib/useTxMutation'
import { useSentStore } from '../stores/sent'

export type DirectTransferVars = {
  token: TokenSymbol
  /** Alamat wallet tujuan (base58). */
  recipient: string
  amountBase: bigint
  idrEstimate: number
  /** Label opsional, mis. "Dad's wallet". */
  recipientName?: string
}

/**
 * Kirim langsung ke alamat: buat ATA penerima bila belum ada (dibayar pengirim),
 * lalu transferChecked dari ATA pengirim. Disimpan di store sent dengan key = signature.
 * invalidate: balance(sender, mint).
 */
export function useDirectTransfer() {
  const addSent = useSentStore((s) => s.add)

  return useTxMutation<DirectTransferVars, { token: TokenSymbol }>({
    build: async (vars, { publicKey, connection }) => {
      const info = TOKENS[vars.token]
      const mint = info.mint
      if (!mint) throw new Error(`${vars.token} is not available on devnet yet`)
      if (vars.amountBase <= 0n) throw new Error('InvalidAmount')
      if (vars.amountBase > env.maxAmountBase) throw new Error('AmountTooLarge')
      let recipient: PublicKey
      try {
        recipient = new PublicKey(vars.recipient)
      } catch {
        throw new Error('InvalidAddress')
      }
      if (recipient.equals(publicKey)) throw new Error('SameAddress')
      // Alamat akun token (bukan wallet) membuat dana nyangkut di ATA milik ATA.
      const owner = (await connection.getAccountInfo(recipient, 'confirmed'))?.owner
      if (owner && (owner.equals(TOKEN_PROGRAM_ID) || owner.equals(TOKEN_2022_PROGRAM_ID))) {
        throw new Error('This is a token account address. Ask for the Solana wallet address instead.')
      }

      const source = ataOf(publicKey, mint)
      const dest = ataOf(recipient, mint)
      return {
        instructions: [
          createAssociatedTokenAccountIdempotentInstruction(publicKey, dest, recipient, mint),
          createTransferCheckedInstruction(source, mint, dest, publicKey, vars.amountBase, info.decimals),
        ],
        result: { token: vars.token },
      }
    },
    onConfirmed: (out, vars) => {
      const amountUi = Number(vars.amountBase) / 10 ** TOKENS[vars.token].decimals
      addSent(out.signature, {
        link: '',
        currency: 'USD',
        localAmount: amountUi,
        idrEstimate: vars.idrEstimate,
        recipientName: vars.recipientName?.trim() || shortAddress(vars.recipient),
        createdAt: Date.now(),
        token: vars.token,
        kind: 'direct',
        toAddress: vars.recipient,
        signature: out.signature,
        amountUi,
      })
    },
    invalidate: (vars, _out, sender) => [
      queryKeys.balance(sender.toBase58(), (TOKENS[vars.token].mint ?? env.usdcMint).toBase58()),
      queryKeys.transfers(sender.toBase58()),
    ],
  })
}
