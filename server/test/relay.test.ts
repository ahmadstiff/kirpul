import { createHash } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import {
  ComputeBudgetProgram,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
} from '@solana/web3.js'
import { ASSOCIATED_TOKEN_PROGRAM_ID, TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync } from '@solana/spl-token'
import {
  CLAIM_IX_DISCRIMINATOR,
  TRANSFER_ACCOUNT_DISCRIMINATOR,
  TRANSFER_ACCOUNT_SIZE,
  TransferStatus,
  decodeTransferAccount,
  encodeTransferAccount,
  relayClaim,
  RelayError,
  type RelayDeps,
  type RelayRpc,
} from '../lib/relay'
import { createApp } from '../app'

const relayer = Keypair.generate()
const programId = Keypair.generate().publicKey
const usdcMint = Keypair.generate().publicKey
const usdtMint = Keypair.generate().publicKey
const sender = Keypair.generate().publicKey
const BLOCKHASH = 'EETubP5AKHgjPAhzPAFcb8BAY1hMH639CWCFTqi3hq1k'
const NOW_MS = 1_765_700_000_000

function setup(mint: PublicKey = usdcMint) {
  const claim = Keypair.generate()
  const recipient = Keypair.generate().publicKey
  const [transfer] = PublicKey.findProgramAddressSync([Buffer.from('transfer'), claim.publicKey.toBuffer()], programId)
  const vault = getAssociatedTokenAddressSync(mint, transfer, true)
  const recipientToken = getAssociatedTokenAddressSync(mint, recipient, true)
  const claimIx = new TransactionInstruction({
    programId,
    data: CLAIM_IX_DISCRIMINATOR,
    keys: [
      { pubkey: claim.publicKey, isSigner: true, isWritable: false },
      { pubkey: relayer.publicKey, isSigner: true, isWritable: true },
      { pubkey: recipient, isSigner: false, isWritable: false },
      { pubkey: transfer, isSigner: false, isWritable: true },
      { pubkey: sender, isSigner: false, isWritable: true },
      { pubkey: mint, isSigner: false, isWritable: false },
      { pubkey: vault, isSigner: false, isWritable: true },
      { pubkey: recipientToken, isSigner: false, isWritable: true },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
  })
  const account = (status: number, expiresAt: bigint) => ({
    owner: programId,
    lamports: 2_000_000,
    executable: false,
    rentEpoch: 0,
    data: encodeTransferAccount({
      sender,
      claimPubkey: claim.publicKey,
      mint: mint,
      amount: 25_000_000n,
      createdAt: BigInt(NOW_MS / 1000 - 3600),
      expiresAt,
      status,
      bump: 255,
    }),
  })
  return { claim, recipient, transfer, claimIx, account }
}

// Meniru alur klien: feePayer relayer, partialSign kunci klaim, serialize tanpa semua tanda tangan.
function buildTx(ixs: TransactionInstruction[], claim: Keypair, feePayer = relayer.publicKey) {
  const tx = new Transaction({ feePayer, recentBlockhash: BLOCKHASH })
  tx.add(...ixs)
  tx.partialSign(claim)
  return tx.serialize({ requireAllSignatures: false }).toString('base64')
}

function mockRpc(acc: unknown, simErr: unknown = null) {
  const rpc = {
    getAccountInfo: vi.fn(async () => acc),
    simulateTransaction: vi.fn(async () => ({ context: { slot: 1 }, value: { err: simErr, logs: ['Program log: ok'] } })),
    sendRawTransaction: vi.fn(async () => 'SIG111'),
    getSignatureStatuses: vi.fn(async () => ({
      context: { slot: 2 },
      value: [{ slot: 2, confirmations: 1, err: null, confirmationStatus: 'confirmed' }],
    })),
  }
  return rpc
}

const deps = (rpc: ReturnType<typeof mockRpc>): RelayDeps => ({
  rpc: rpc as unknown as RelayRpc,
  relayer,
  programId,
  usdcMint,
  now: () => NOW_MS,
  sleep: async () => {},
})

const code = async (p: Promise<unknown>) => {
  try {
    await p
    return 'OK'
  } catch (e) {
    return e instanceof RelayError ? e.code : String(e)
  }
}

describe('discriminator Anchor dan layout akun', () => {
  it('dihitung dari sha256 namespace:Nama, 8 byte', () => {
    expect(CLAIM_IX_DISCRIMINATOR).toEqual(createHash('sha256').update('global:claim').digest().subarray(0, 8))
    expect(TRANSFER_ACCOUNT_DISCRIMINATOR).toEqual(
      createHash('sha256').update('account:Transfer').digest().subarray(0, 8),
    )
    expect(TRANSFER_ACCOUNT_SIZE).toBe(130)
  })
  it('encode lalu decode akun Transfer bolak-balik', () => {
    const { account } = setup()
    const t = decodeTransferAccount(account(TransferStatus.Open, 99n).data)
    expect(t.sender.equals(sender)).toBe(true)
    expect(t.amount).toBe(25_000_000n)
    expect(t.expiresAt).toBe(99n)
    expect(t.status).toBe(0)
    expect(t.bump).toBe(255)
  })
})

describe('validator relay', () => {
  const future = BigInt(NOW_MS / 1000 + 86_400)

  it('tx valid lolos sampai simulate, lalu dikirim dan dikonfirmasi', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const tx = buildTx(
      [ComputeBudgetProgram.setComputeUnitLimit({ units: 200_000 }), s.claimIx],
      s.claim,
    )
    await expect(relayClaim(tx, deps(rpc))).resolves.toEqual({ signature: 'SIG111' })
    expect(rpc.getAccountInfo).toHaveBeenCalledWith(s.transfer, 'confirmed')
    expect(rpc.simulateTransaction).toHaveBeenCalledTimes(1)
    const [simTx, simCfg] = rpc.simulateTransaction.mock.calls[0] as unknown as [VersionedTransaction, object]
    expect(simCfg).toMatchObject({ sigVerify: true, replaceRecentBlockhash: false })
    // Kedua tanda tangan (relayer dan kunci klaim) sudah ada di tx yang disimulasikan.
    expect(simTx.signatures.every((sig) => sig.some((b) => b !== 0))).toBe(true)
    expect(rpc.sendRawTransaction).toHaveBeenCalledTimes(1)
  })

  it('tx valid dengan ATA create idempotent untuk penerima yang sama lolos', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const ata = new TransactionInstruction({
      programId: ASSOCIATED_TOKEN_PROGRAM_ID,
      data: Buffer.from([1]),
      keys: [
        { pubkey: relayer.publicKey, isSigner: true, isWritable: true },
        { pubkey: getAssociatedTokenAddressSync(usdcMint, s.recipient, true), isSigner: false, isWritable: true },
        { pubkey: s.recipient, isSigner: false, isWritable: false },
        { pubkey: usdcMint, isSigner: false, isWritable: false },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
        { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      ],
    })
    expect(await code(relayClaim(buildTx([ata, s.claimIx], s.claim), deps(rpc)))).toBe('OK')
  })

  it('feePayer bukan relayer ditolak WRONG_FEE_PAYER tanpa memanggil RPC', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const other = Keypair.generate().publicKey
    expect(await code(relayClaim(buildTx([s.claimIx], s.claim, other), deps(rpc)))).toBe('WRONG_FEE_PAYER')
    expect(rpc.getAccountInfo).not.toHaveBeenCalled()
  })

  it('instruksi asing (SystemProgram.transfer dari relayer) ditolak FORBIDDEN_INSTRUCTION', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const steal = SystemProgram.transfer({ fromPubkey: relayer.publicKey, toPubkey: s.recipient, lamports: 1_000_000_000 })
    expect(await code(relayClaim(buildTx([s.claimIx, steal], s.claim), deps(rpc)))).toBe('FORBIDDEN_INSTRUCTION')
    expect(rpc.simulateTransaction).not.toHaveBeenCalled()
  })

  it('instruksi program dengan discriminator selain claim ditolak', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const refundLike = new TransactionInstruction({ ...s.claimIx, data: Buffer.alloc(8, 7) })
    expect(await code(relayClaim(buildTx([refundLike], s.claim), deps(rpc)))).toBe('FORBIDDEN_INSTRUCTION')
  })

  it('priority fee di atas batas ditolak', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const fee = ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 10_000_000 })
    expect(await code(relayClaim(buildTx([fee, s.claimIx], s.claim), deps(rpc)))).toBe('FORBIDDEN_INSTRUCTION')
  })

  it('klaim USDT lolos bila USDT_MINT diisi', async () => {
    const s = setup(usdtMint)
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const tx = buildTx([s.claimIx], s.claim)
    expect(await code(relayClaim(tx, { ...deps(rpc), usdtMint }))).toBe('OK')
    expect(rpc.sendRawTransaction).toHaveBeenCalledOnce()
  })

  it('klaim USDT ditolak INVALID_TX bila USDT_MINT kosong', async () => {
    const s = setup(usdtMint)
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    expect(await code(relayClaim(buildTx([s.claimIx], s.claim), deps(rpc)))).toBe('INVALID_TX')
    expect(rpc.getAccountInfo).not.toHaveBeenCalled()
  })

  it('mint asing ditolak INVALID_TX walau PDA dan ATA cocok', async () => {
    const other = Keypair.generate().publicKey
    const s = setup(other)
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    expect(await code(relayClaim(buildTx([s.claimIx], s.claim), { ...deps(rpc), usdtMint }))).toBe('INVALID_TX')
  })

  it('akun transfer berstatus Claimed ditolak NOT_OPEN', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Claimed, future))
    expect(await code(relayClaim(buildTx([s.claimIx], s.claim), deps(rpc)))).toBe('NOT_OPEN')
  })

  it('expires_at sudah lewat ditolak EXPIRED', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, BigInt(NOW_MS / 1000 - 1)))
    expect(await code(relayClaim(buildTx([s.claimIx], s.claim), deps(rpc)))).toBe('EXPIRED')
  })

  it('akun bukan milik PROGRAM_ID ditolak INVALID_TX', async () => {
    const s = setup()
    const rpc = mockRpc({ ...s.account(TransferStatus.Open, future), owner: SystemProgram.programId })
    expect(await code(relayClaim(buildTx([s.claimIx], s.claim), deps(rpc)))).toBe('INVALID_TX')
  })

  it('tx tanpa tanda tangan kunci klaim ditolak INVALID_TX', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const tx = new Transaction({ feePayer: relayer.publicKey, recentBlockhash: BLOCKHASH }).add(s.claimIx)
    const b64 = tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString('base64')
    expect(await code(relayClaim(b64, deps(rpc)))).toBe('INVALID_TX')
  })

  it('transaksi versioned (v0) ditolak INVALID_TX', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    const msg = new TransactionMessage({
      payerKey: relayer.publicKey,
      recentBlockhash: BLOCKHASH,
      instructions: [s.claimIx],
    }).compileToV0Message()
    const vtx = new VersionedTransaction(msg)
    vtx.sign([s.claim])
    expect(await code(relayClaim(Buffer.from(vtx.serialize()).toString('base64'), deps(rpc)))).toBe('INVALID_TX')
  })

  it('tidak terkonfirmasi dalam batas waktu menjadi RPC_ERROR dengan signature', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(TransferStatus.Open, future))
    rpc.getSignatureStatuses.mockResolvedValue({ context: { slot: 2 }, value: [null] } as never)
    const err = await relayClaim(buildTx([s.claimIx], s.claim), deps(rpc)).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(RelayError)
    expect((err as RelayError).code).toBe('RPC_ERROR')
    expect((err as RelayError).signature).toBe('SIG111')
    expect(rpc.getSignatureStatuses).toHaveBeenCalledTimes(30)
  })

  it('base64 rusak ditolak INVALID_TX', async () => {
    expect(await code(relayClaim('bukan base64!!', deps(mockRpc(null))))).toBe('INVALID_TX')
  })
})

describe('POST /api/claim/relay', () => {
  const future = BigInt(NOW_MS / 1000 + 86_400)
  const appFor = (rpc: ReturnType<typeof mockRpc>, rateLimitMax?: number) =>
    createApp({ coingecko: () => { throw new Error('tidak dipakai') }, relay: () => deps(rpc), rateLimitMax })
  const post = (app: ReturnType<typeof appFor>, body: string) =>
    app.request('/api/claim/relay', { method: 'POST', headers: { 'content-type': 'application/json' }, body })

  it('200 dengan signature dan no-store', async () => {
    const s = setup()
    const res = await post(appFor(mockRpc(s.account(0, future))), JSON.stringify({ tx: buildTx([s.claimIx], s.claim) }))
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toEqual({ signature: 'SIG111' })
  })

  it('simulasi gagal menjadi 422 dengan logs', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(0, future), { InstructionError: [0, { Custom: 6004 }] })
    const res = await post(appFor(rpc), JSON.stringify({ tx: buildTx([s.claimIx], s.claim) }))
    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({ error: 'SIMULATION_FAILED', logs: ['Program log: ok'] })
    expect(rpc.sendRawTransaction).not.toHaveBeenCalled()
  })

  it('RPC melempar error menjadi 502 RPC_ERROR', async () => {
    const s = setup()
    const rpc = mockRpc(s.account(0, future))
    rpc.getAccountInfo.mockRejectedValueOnce(new Error('fetch failed'))
    const res = await post(appFor(rpc), JSON.stringify({ tx: buildTx([s.claimIx], s.claim) }))
    expect(res.status).toBe(502)
    expect(await res.json()).toEqual({ error: 'RPC_ERROR' })
  })

  it.each([
    ['JSON rusak', '{tx:'],
    ['field tambahan', JSON.stringify({ tx: 'AAAA', extra: 1 })],
    ['tx bukan string', JSON.stringify({ tx: 123 })],
    ['body terlalu besar', JSON.stringify({ tx: 'A'.repeat(5000) })],
  ])('%s menjadi 400 INVALID_BODY', async (_label, body) => {
    const res = await post(appFor(mockRpc(null)), body)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'INVALID_BODY' })
  })

  it('rate limit per instance menjawab 429 setelah batas', async () => {
    const app = appFor(mockRpc(null), 2)
    const statuses = []
    for (let i = 0; i < 3; i++) statuses.push((await post(app, '{}')).status)
    expect(statuses).toEqual([400, 400, 429])
  })
})
