import { PublicKey } from '@solana/web3.js'
import { env } from '../lib/env'
import { refundIx } from '../lib/program'
import { queryKeys } from '../lib/queryKeys'
import { useTxMutation } from '../lib/useTxMutation'
import { useWalletProgram } from './useProgram'

export type RefundVars = {
  pda: string
  /** Mint token kiriman (base58). Kosong berarti USDC. */
  mint?: string
}

/**
 * refund(): hanya bila status Open dan now >= expires_at.
 * invalidate: transfer(pda), transfers(sender), balance(sender, mint kiriman).
 */
export function useRefund() {
  const program = useWalletProgram()
  return useTxMutation<RefundVars, { pda: string; mint: string }>({
    build: async ({ pda, mint }, { publicKey }) => {
      if (!program) throw new Error('WALLET_NOT_CONNECTED')
      const mintKey = mint ? new PublicKey(mint) : env.usdcMint
      const ix = await refundIx(program, { sender: publicKey, pda: new PublicKey(pda), mint: mintKey })
      return { instructions: [ix], result: { pda, mint: mintKey.toBase58() } }
    },
    invalidate: (_vars, out, sender) => [
      queryKeys.transfer(out.pda),
      queryKeys.transfers(sender.toBase58()),
      queryKeys.balance(sender.toBase58(), out.mint),
    ],
  })
}
