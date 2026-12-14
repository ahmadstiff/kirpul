import { describe, expect, it, vi } from 'vitest'
import {
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from '@solana/web3.js'
import { ASSOCIATED_TOKEN_PROGRAM_ID, TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync } from '@solana/spl-token'
import {
  ChainError,
  getAnalytics,
  getPortfolio,
  lastMonths,
  monthKey,
  priceAt,
  recipientFromTx,
  summarize,
  tokenAmountOf,
  type ChainDeps,
  type ChainRpc,
} from '../lib/chain'
import { CLAIM_IX_DISCRIMINATOR, TransferStatus, encodeTransferAccount } from '../lib/relay'
import type { CoinGecko } from '../lib/coingecko'
import { createApp } from '../app'

const programId = Keypair.generate().publicKey
const usdcMint = Keypair.generate().publicKey
const usdtMint = Keypair.generate().publicKey
const relayer = Keypair.generate()
const sender = Keypair.generate().publicKey
// 14 Des 2026 12:00 UTC
const NOW_SEC = 1_797_249_600
const HOUR = 3_600_000

/** Data akun SPL Token minimal: mint 32 | owner 32 | amount u64 LE. */
function tokenAccountData(amount: bigint) {
  const buf = Buffer.alloc(165)
  buf.writeBigUInt64LE(amount, 64)
  return buf
}

function fakeCg(opts: { fail?: boolean } = {}): CoinGecko {
  const history = (base: number): Array<[number, number]> =>
    Array.from({ length: 90 * 24 }, (_, i) => [NOW_SEC * 1000 - (90 * 24 - i) * HOUR, base + i * 0.01] as [number, number])
  return {
    idrRates: vi.fn(async () => {
      if (opts.fail) throw new Error('CoinGecko HTTP 429')
      return { usdc: 16_200, usdt: 16_250, lastUpdatedAt: NOW_SEC - 30 }
    }),
    history: vi.fn(async (asset: 'usdc' | 'usdt') => {
      if (opts.fail) throw new Error('CoinGecko HTTP 429')
      return history(asset === 'usdc' ? 16_000 : 16_100)
    }),
  } as unknown as CoinGecko
}

function claimTx(claim: Keypair, recipient: PublicKey, transfer: PublicKey) {
  const ix = new TransactionInstruction({
    programId,
    data: CLAIM_IX_DISCRIMINATOR,
    keys: [
      { pubkey: claim.publicKey, isSigner: true, isWritable: false },
      { pubkey: relayer.publicKey, isSigner: true, isWritable: true },
      { pubkey: recipient, isSigner: false, isWritable: false },
      { pubkey: transfer, isSigner: false, isWritable: true },
      { pubkey: sender, isSigner: false, isWritable: true },
      { pubkey: usdcMint, isSigner: false, isWritable: false },
      { pubkey: getAssociatedTokenAddressSync(usdcMint, transfer, true), isSigner: false, isWritable: true },
      { pubkey: getAssociatedTokenAddressSync(usdcMint, recipient, true), isSigner: false, isWritable: true },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
  })
  const tx = new Transaction({ feePayer: relayer.publicKey, recentBlockhash: 'EETubP5AKHgjPAhzPAFcb8BAY1hMH639CWCFTqi3hq1k' })
  tx.add(ix)
  // Bentuk yang dikembalikan getTransaction: message hasil compile, meta tanpa error.
  return { slot: 1, blockTime: NOW_SEC, transaction: { message: tx.compileMessage(), signatures: [] }, meta: { err: null } }
}

function transferAccount(opts: { mint: PublicKey; amount: bigint; createdAt: number; expiresAt: number; status: number }) {
  const claim = Keypair.generate()
  const [pda] = PublicKey.findProgramAddressSync([Buffer.from('transfer'), claim.publicKey.toBuffer()], programId)
  const data = encodeTransferAccount({
    sender,
    claimPubkey: claim.publicKey,
    mint: opts.mint,
    amount: opts.amount,
    createdAt: BigInt(opts.createdAt),
    expiresAt: BigInt(opts.expiresAt),
    status: opts.status,
    bump: 254,
  })
  return { claim, pda, entry: { pubkey: pda, account: { data, owner: programId, lamports: 1, executable: false } } }
}

describe('helper murni', () => {
  it('tokenAmountOf membaca u64 di offset 64', () => {
    expect(tokenAmountOf(tokenAccountData(12_345_678n))).toBe(12_345_678n)
    expect(() => tokenAmountOf(new Uint8Array(10))).toThrow(ChainError)
  })

  it('priceAt mengambil titik terakhir sebelum waktu, null bila sebelum titik pertama', () => {
    const pts: Array<[number, number]> = [
      [1000, 1],
      [2000, 2],
      [3000, 3],
    ]
    expect(priceAt(pts, 999)).toBeNull()
    expect(priceAt(pts, 1000)).toBe(1)
    expect(priceAt(pts, 2999)).toBe(2)
    expect(priceAt(pts, 9999)).toBe(3)
    expect(priceAt([], 5)).toBeNull()
  })

  it('monthKey memakai offset zona waktu (31 Des 20:00 UTC = Januari di WIB)', () => {
    const t = Date.UTC(2026, 11, 31, 20) / 1000
    expect(monthKey(t, 0)).toBe('2026-12')
    expect(monthKey(t, 420)).toBe('2027-01')
  })

  it('lastMonths berurutan lama ke baru dan melewati batas tahun', () => {
    expect(lastMonths(Date.UTC(2027, 1, 10) / 1000, 4, 420)).toEqual(['2026-11', '2026-12', '2027-01', '2027-02'])
  })

  it('summarize: rata-rata kurs ditimbang jumlah, per penerima, dan idrNow null bila harga tidak ada', () => {
    const base = { expiresAt: NOW_SEC + 86_400, amountBase: '0' }
    const r = summarize(
      'S',
      [
        { ...base, pda: 'a', asset: 'usdc', amount: 10, createdAt: NOW_SEC - 100, status: 'claimed', rateIdrAtSend: 16_000, recipient: 'R1' },
        { ...base, pda: 'b', asset: 'usdc', amount: 30, createdAt: NOW_SEC - 50, status: 'claimed', rateIdrAtSend: 16_400, recipient: 'R1' },
        { ...base, pda: 'c', asset: 'usdt', amount: 5, createdAt: NOW_SEC - 10, status: 'waiting', rateIdrAtSend: null, recipient: null },
      ],
      { usdc: 16_500, usdt: null },
      { nowSec: NOW_SEC, months: 3, tzOffsetMin: 420, pricesAvailable: false },
    )
    const usdc = r.averageRate.find((x) => x.asset === 'usdc')!
    // (10*16000 + 30*16400) / 40 = 16300
    expect(usdc.avgRateIdr).toBe(16_300)
    expect(usdc.diffPct).toBe(1.23)
    expect(r.averageRate.find((x) => x.asset === 'usdt')!.avgRateIdr).toBeNull()
    expect(r.perRecipient).toEqual([{ recipient: 'R1', count: 2, amount: 40, idrAtSend: 652_000, lastAt: NOW_SEC - 50 }])
    expect(r.totals).toEqual({ count: 3, amount: 45, idrAtSend: 652_000, idrNow: null })
    expect(r.monthly.map((m) => m.month)).toEqual(['2026-10', '2026-11', '2026-12'])
    expect(r.monthly[2]).toMatchObject({ count: 3, amount: 45 })
  })
})

describe('getPortfolio', () => {
  const deps = (rpc: Partial<ChainRpc>): ChainDeps => ({
    rpc: rpc as ChainRpc,
    programId,
    usdcMint,
    usdtMint,
  })

  it('saldo USDC dan USDT dalam IDR, ATA yang belum ada dianggap 0', async () => {
    const owner = Keypair.generate().publicKey
    const getMultipleAccountsInfo = vi.fn(async () => [{ data: tokenAccountData(25_500_000n) }, null])
    const r = await getPortfolio(owner, deps({ getMultipleAccountsInfo } as never), fakeCg())
    const [atas] = getMultipleAccountsInfo.mock.calls[0] as unknown as [PublicKey[]]
    expect(atas.map((a) => a.toBase58())).toEqual([
      getAssociatedTokenAddressSync(usdcMint, owner, true).toBase58(),
      getAssociatedTokenAddressSync(usdtMint, owner, true).toBase58(),
    ])
    expect(r.tokens).toMatchObject([
      { asset: 'usdc', amountBase: '25500000', amount: 25.5, priceIdr: 16_200, valueIdr: 413_100 },
      { asset: 'usdt', amountBase: '0', amount: 0, priceIdr: 16_250, valueIdr: 0 },
    ])
    expect(r.totalIdr).toBe(413_100)
    expect(r.pricesAvailable).toBe(true)
    expect(r.attribution.text).toBe('Data provided by CoinGecko')
  })

  it('tanpa USDT_MINT hanya USDC; CoinGecko gagal tetap kirim saldo dengan IDR null', async () => {
    const getMultipleAccountsInfo = vi.fn(async () => [{ data: tokenAccountData(1_000_000n) }])
    const r = await getPortfolio(
      Keypair.generate().publicKey,
      { ...deps({ getMultipleAccountsInfo } as never), usdtMint: undefined },
      fakeCg({ fail: true }),
    )
    expect(r.tokens).toHaveLength(1)
    expect(r.tokens[0]).toMatchObject({ amount: 1, priceIdr: null, valueIdr: null })
    expect(r.totalIdr).toBeNull()
    expect(r.pricesAvailable).toBe(false)
  })

  it('RPC gagal menjadi ChainError', async () => {
    const rpc = { getMultipleAccountsInfo: vi.fn(async () => Promise.reject(new Error('503'))) }
    await expect(getPortfolio(Keypair.generate().publicKey, deps(rpc as never), fakeCg())).rejects.toBeInstanceOf(
      ChainError,
    )
  })
})

describe('getAnalytics', () => {
  it('hitung dari akun Transfer: status, bulanan, kurs saat kirim, dan alamat tujuan klaim', async () => {
    const recipient = Keypair.generate().publicKey
    const claimed = transferAccount({
      mint: usdcMint,
      amount: 20_000_000n,
      createdAt: NOW_SEC - 2 * 86_400,
      expiresAt: NOW_SEC + 86_400,
      status: TransferStatus.Claimed,
    })
    const expired = transferAccount({
      mint: usdcMint,
      amount: 10_000_000n,
      createdAt: NOW_SEC - 40 * 86_400,
      expiresAt: NOW_SEC - 30 * 86_400,
      status: TransferStatus.Open,
    })
    const waiting = transferAccount({
      mint: usdtMint,
      amount: 5_000_000n,
      createdAt: NOW_SEC - 3600,
      expiresAt: NOW_SEC + 86_400,
      status: TransferStatus.Open,
    })
    const foreign = transferAccount({
      mint: Keypair.generate().publicKey,
      amount: 1n,
      createdAt: NOW_SEC,
      expiresAt: NOW_SEC + 1,
      status: TransferStatus.Open,
    })

    const rpc = {
      getProgramAccounts: vi.fn(async () => [claimed.entry, expired.entry, waiting.entry, foreign.entry]),
      getSignaturesForAddress: vi.fn(async () => [{ signature: 'SIGCLAIM', err: null }, { signature: 'SIGCREATE', err: null }]),
      getTransaction: vi.fn(async () => claimTx(claimed.claim, recipient, claimed.pda)),
    }
    const r = await getAnalytics(sender, { rpc: rpc as unknown as ChainRpc, programId, usdcMint, usdtMint }, fakeCg(), {
      nowSec: NOW_SEC,
      months: 3,
      tzOffsetMin: 420,
    })

    const [pid, cfg] = rpc.getProgramAccounts.mock.calls[0] as unknown as [PublicKey, { filters: unknown[] }]
    expect(pid.equals(programId)).toBe(true)
    expect(cfg.filters).toContainEqual({ dataSize: 130 })
    expect(cfg.filters).toContainEqual({ memcmp: { offset: 8, bytes: sender.toBase58() } })

    expect(r.transfers.map((t) => [t.asset, t.status])).toEqual([
      ['usdt', 'waiting'],
      ['usdc', 'claimed'],
      ['usdc', 'expired'],
    ])
    expect(r.statusCounts).toEqual({ waiting: 1, claimed: 1, expired: 1, refunded: 0 })
    expect(r.transfers[1]!.recipient).toBe(recipient.toBase58())
    // Hanya transfer yang diklaim yang dicari alamat tujuannya; klaim ditemukan di tanda tangan terbaru.
    expect(rpc.getSignaturesForAddress).toHaveBeenCalledOnce()
    expect(rpc.getTransaction).toHaveBeenCalledOnce()
    expect(r.perRecipient).toMatchObject([{ recipient: recipient.toBase58(), count: 1, amount: 20 }])
    expect(r.unresolvedClaims).toBe(0)
    for (const t of r.transfers) expect(t.rateIdrAtSend).toBeGreaterThan(16_000)
    expect(r.totals.count).toBe(3)
    expect(r.totals.amount).toBe(35)
    expect(r.totals.idrNow).toBe(20 * 16_200 + 10 * 16_200 + 5 * 16_250)
    expect(r.monthly).toHaveLength(3)
    expect(r.monthly.reduce((s, m) => s + m.count, 0)).toBe(3)
    expect(r.pricesAvailable).toBe(true)
  })

  it('CoinGecko gagal: analytics tetap jalan tanpa kurs', async () => {
    const t = transferAccount({
      mint: usdcMint,
      amount: 1_000_000n,
      createdAt: NOW_SEC - 10,
      expiresAt: NOW_SEC + 86_400,
      status: TransferStatus.Open,
    })
    const rpc = { getProgramAccounts: vi.fn(async () => [t.entry]) }
    const r = await getAnalytics(sender, { rpc: rpc as unknown as ChainRpc, programId, usdcMint }, fakeCg({ fail: true }), {
      nowSec: NOW_SEC,
      months: 6,
      tzOffsetMin: 420,
    })
    expect(r.pricesAvailable).toBe(false)
    expect(r.transfers[0]!.rateIdrAtSend).toBeNull()
    expect(r.totals.idrNow).toBeNull()
  })

  it('recipientFromTx mengabaikan transaksi gagal dan instruksi lain', () => {
    const claim = Keypair.generate()
    const recipient = Keypair.generate().publicKey
    const tx = claimTx(claim, recipient, Keypair.generate().publicKey)
    expect(recipientFromTx(tx as never, programId)).toBe(recipient.toBase58())
    expect(recipientFromTx({ ...tx, meta: { err: { InstructionError: [0, 'x'] } } } as never, programId)).toBeNull()
    expect(recipientFromTx(tx as never, Keypair.generate().publicKey)).toBeNull()
    expect(recipientFromTx(null, programId)).toBeNull()
  })
})

describe('GET /api/portfolio dan /api/analytics', () => {
  const chain = (rpc: Partial<ChainRpc>) => () => ({ rpc: rpc as ChainRpc, programId, usdcMint, usdtMint })
  const app = (rpc: Partial<ChainRpc>, max?: number) =>
    createApp({ coingecko: () => fakeCg(), chain: chain(rpc), rateLimitMax: max, now: () => NOW_SEC * 1000 })

  it('portfolio 200 dengan no-store', async () => {
    const rpc = { getMultipleAccountsInfo: vi.fn(async () => [null, null]) }
    const res = await app(rpc as never).request(`/api/portfolio?owner=${Keypair.generate().publicKey.toBase58()}`)
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toMatchObject({ totalIdr: 0, pricesAvailable: true })
  })

  it.each(['', 'bukan-pubkey', '0OIl'])('owner %s ditolak INVALID_OWNER', async (o) => {
    const res = await app({}).request(`/api/portfolio?owner=${o}`)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'INVALID_OWNER' })
  })

  it('RPC gagal menjadi 502 RPC_ERROR', async () => {
    const rpc = { getMultipleAccountsInfo: vi.fn(async () => Promise.reject(new Error('down'))) }
    const res = await app(rpc as never).request(`/api/portfolio?owner=${sender.toBase58()}`)
    expect(res.status).toBe(502)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toEqual({ error: 'RPC_ERROR' })
  })

  it('analytics validasi sender, months, dan tz', async () => {
    const a = app({})
    expect(await (await a.request('/api/analytics?sender=x')).json()).toEqual({ error: 'INVALID_SENDER' })
    expect(await (await a.request(`/api/analytics?sender=${sender.toBase58()}&months=13`)).json()).toEqual({
      error: 'INVALID_MONTHS',
    })
    expect(await (await a.request(`/api/analytics?sender=${sender.toBase58()}&tz=9999`)).json()).toEqual({
      error: 'INVALID_TZ',
    })
  })

  it('analytics 200 kosong untuk pengirim tanpa kiriman', async () => {
    const rpc = { getProgramAccounts: vi.fn(async () => []) }
    const res = await app(rpc as never).request(`/api/analytics?sender=${sender.toBase58()}&months=2`)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { totals: { count: number }; monthly: unknown[] }
    expect(body.totals.count).toBe(0)
    expect(body.monthly).toHaveLength(2)
  })

  it('analytics punya rate limit sendiri', async () => {
    const rpc = { getProgramAccounts: vi.fn(async () => []) }
    const a = app(rpc as never, 2)
    const url = `/api/analytics?sender=${sender.toBase58()}`
    const statuses = []
    for (let i = 0; i < 3; i++) statuses.push((await a.request(url, { headers: { 'x-real-ip': '9.9.9.9' } })).status)
    expect(statuses).toEqual([200, 200, 429])
  })

  it('env chain kosong menjadi 500 SERVER_MISCONFIGURED tanpa membocorkan nilai', async () => {
    const saved = process.env.HELIUS_RPC_URL
    delete process.env.HELIUS_RPC_URL
    const res = await createApp({ coingecko: () => fakeCg() }).request(`/api/portfolio?owner=${sender.toBase58()}`)
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'SERVER_MISCONFIGURED' })
    if (saved !== undefined) process.env.HELIUS_RPC_URL = saved
  })
})
