import { env } from '../lib/env'
import { buildClaimLink, claimKeypairFromSeed, type ClaimMeta, newClaimSeed } from '../lib/link'
import { createTransferIx } from '../lib/program'
import { queryKeys } from '../lib/queryKeys'
import { TOKENS, type TokenSymbol } from '../lib/tokens'
import { useTxMutation } from '../lib/useTxMutation'
import type { ExpiryDays } from '../stores/draft'
import { useSentStore } from '../stores/sent'
import { useWalletProgram } from './useProgram'

export type { ExpiryDays } from '../stores/draft'

export type CreateTransferVars = ClaimMeta & {
  /** Default USDC. */
  token?: TokenSymbol
  amountBase: bigint // base unit, 6 desimal
  expiresInDays: ExpiryDays
  currency: string
  localAmount: number
  idrEstimate: number
}

/**
 * Satu transaksi: create_transfer untuk USDC atau USDT. Seed klaim dibuat di browser
 * dan hanya disimpan di link (#k=...). Instruksi dibangun di sini (bukan createTransferIx)
 * supaya mint bisa dipilih.
 * invalidate: balance(sender, mint), transfers(sender).
 */
export function useCreateTransfer() {
  const program = useWalletProgram()
  const addSent = useSentStore((s) => s.add)

  return useTxMutation<CreateTransferVars, { pda: string; link: string; expiresAt: number; token: TokenSymbol }>({
    build: async (vars, { publicKey }) => {
      if (!program) throw new Error('WALLET_NOT_CONNECTED')
      const token = vars.token ?? 'USDC'
      const mint = TOKENS[token].mint
      if (!mint) throw new Error(`${token} is not available on devnet yet`)
      if (vars.amountBase <= 0n) throw new Error('InvalidAmount')
      if (vars.amountBase > env.maxAmountBase) throw new Error('AmountTooLarge')

      const seed = newClaimSeed()
      const claim = claimKeypairFromSeed(seed)
      // Program menerima expires_at - now antara 1 dan 30 hari (+60 detik toleransi).
      // +30 detik menutup jeda antara jam klien dan waktu blok.
      const expiresAt = Math.floor(Date.now() / 1000) + vars.expiresInDays * 86_400 + 30
      // createTransferIx (program thread) memakai mint pilihan dan menolak mint di luar allowlist program.
      const { ix, pda } = await createTransferIx(program, {
        sender: publicKey,
        claimPubkey: claim.publicKey,
        amountBase: vars.amountBase,
        expiresAt,
        mint,
      })

      const link = buildClaimLink({
        siteOrigin: window.location.origin,
        pda,
        seed,
        recipientName: vars.recipientName,
        senderName: vars.senderName,
        origin: vars.origin,
        message: vars.message,
      })
      return { instructions: [ix], result: { pda: pda.toBase58(), link, expiresAt, token } }
    },
    onConfirmed: (out, vars) =>
      addSent(out.pda, {
        link: out.link,
        currency: vars.currency,
        localAmount: vars.localAmount,
        idrEstimate: vars.idrEstimate,
        recipientName: vars.recipientName,
        senderName: vars.senderName,
        createdAt: Date.now(),
        token: out.token,
        kind: 'link',
        signature: out.signature,
        amountUi: Number(vars.amountBase) / 10 ** TOKENS[out.token].decimals,
        expiresAt: out.expiresAt,
      }),
    invalidate: (_vars, out, sender) => [
      queryKeys.balance(sender.toBase58(), (TOKENS[out.token].mint ?? env.usdcMint).toBase58()),
      queryKeys.transfers(sender.toBase58()),
    ],
  })
}
