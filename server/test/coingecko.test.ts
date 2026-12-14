import { describe, expect, it, vi } from 'vitest'
import simplePrice from './fixtures/simple-price.json'
import marketChart from './fixtures/market-chart.json'
import tickersUsdc from './fixtures/tickers-usdc.json'
import {
  createCoinGecko,
  mapCashout,
  mapChart,
  mapPrices,
  sortCashoutRows,
  UpstreamError,
  type CashoutRow,
  type CgMarketChart,
  type CgTicker,
} from '../lib/coingecko'

const env = { CG_DEMO_API_KEY: 'CG-test-key-bukan-asli', CG_BASE_URL: 'https://cg.test/api/v3' }

describe('mapping CoinGecko', () => {
  it('simple/price ke bentuk kontrak /api/prices', () => {
    expect(mapPrices(simplePrice, 'HKD')).toEqual({
      currency: 'HKD',
      usdcInLocal: 7.79,
      usdcInIdr: 16212.5,
      usdtInLocal: 7.8,
      usdtInIdr: 16240,
      lastUpdatedAt: 1765700000,
      source: 'CoinGecko API',
      attribution: { text: 'Data provided by CoinGecko', url: 'https://www.coingecko.com' },
    })
  })

  it('simple/price tanpa tether: USDC tetap terkirim, USDT null', () => {
    const r = mapPrices({ 'usd-coin': simplePrice['usd-coin'] }, 'SGD')
    expect(r.usdcInLocal).toBe(1.35)
    expect(r.usdtInLocal).toBeNull()
    expect(r.usdtInIdr).toBeNull()
  })

  it('simple/price tanpa field yang dibutuhkan dianggap error upstream', () => {
    expect(() => mapPrices({ 'usd-coin': { idr: 1 } }, 'HKD')).toThrow(UpstreamError)
  })

  it('market_chart: rata-rata, harga terakhir, dan deltaPct terhadap rata-rata', () => {
    const r = mapChart(marketChart as unknown as CgMarketChart, 30)
    expect(r.vsCurrency).toBe('idr')
    expect(r.points).toHaveLength(5)
    expect(r.latest).toBe(16212.5)
    // (16050.1 + 16080.4 + 16120.0 + 16095.7 + 16212.5) / 5 = 16111.74
    expect(r.average).toBe(16111.74)
    expect(r.deltaPct).toBe(0.63)
    expect(r.source).toBe('CoinGecko API')
  })

  it('tickers: hanya IDR, tanpa stale/anomaly, urut last terbesar lalu trust green', () => {
    const r = mapCashout(tickersUsdc.tickers as CgTicker[], 'usdc', 1765700000)
    expect(r.target).toBe('IDR')
    expect(r.rows.map((x) => x.exchangeId)).toEqual(['pasar_kecil', 'toko_crypto', 'indodax'])
    expect(r.rows[2]).toEqual({
      exchangeId: 'indodax',
      exchangeName: 'Indodax',
      last: 16180,
      volume24h: 123456.7,
      spreadPct: 0.4,
      trustScore: 'green',
      tradeUrl: 'https://indodax.com/market/USDCIDR',
      lastTradedAt: '2026-12-14T08:00:00Z',
    })
    expect(r.rows[1]!.lastTradedAt).toBe('2026-12-14T07:58:30Z')
    expect(r.rows[0]!.spreadPct).toBeNull()
  })
})

describe('sort cashout', () => {
  const row = (id: string, last: number, trust: CashoutRow['trustScore']): CashoutRow => ({
    exchangeId: id,
    exchangeName: id,
    last,
    volume24h: 1,
    spreadPct: null,
    trustScore: trust,
    tradeUrl: null,
    lastTradedAt: null,
  })
  it('last terbesar dulu; bila sama, green lalu yellow lalu red lalu null', () => {
    const sorted = sortCashoutRows([
      row('a', 100, null),
      row('b', 100, 'red'),
      row('c', 200, 'yellow'),
      row('d', 100, 'green'),
      row('e', 100, 'yellow'),
    ])
    expect(sorted.map((r) => r.exchangeId)).toEqual(['c', 'd', 'e', 'b', 'a'])
  })
  it('tidak mengubah array input', () => {
    const input = [row('a', 1, 'green'), row('b', 2, 'green')]
    sortCashoutRows(input)
    expect(input[0]!.exchangeId).toBe('a')
  })
})

describe('klien CoinGecko', () => {
  const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 })

  it('mengirim header x-cg-demo-api-key dan memakai cache in-memory', async () => {
    const f = vi.fn(async (_url: string, _init?: RequestInit) => ok(simplePrice))
    const cg = createCoinGecko({ env, fetch: f })
    await cg.prices('HKD')
    await cg.prices('SGD')
    expect(f).toHaveBeenCalledTimes(1)
    const [url, init] = f.mock.calls[0]!
    expect(url).toBe(
      'https://cg.test/api/v3/simple/price?ids=usd-coin%2Ctether&vs_currencies=idr%2Chkd%2Ctwd%2Cmyr%2Csgd%2Ckrw%2Csar%2Cusd&include_last_updated_at=true',
    )
    expect(new Headers(init?.headers).get('x-cg-demo-api-key')).toBe(env.CG_DEMO_API_KEY)
    expect(init?.signal).toBeInstanceOf(AbortSignal)
  })

  it('cache kedaluwarsa setelah TTL', async () => {
    let t = 0
    const f = vi.fn(async () => ok(simplePrice))
    const cg = createCoinGecko({ env, fetch: f, now: () => t })
    await cg.prices('HKD')
    t = 61_000
    await cg.prices('HKD')
    expect(f).toHaveBeenCalledTimes(2)
  })

  it('HTTP 429 menjadi UpstreamError dan tidak disimpan di cache', async () => {
    const f = vi
      .fn<(u: string, i?: RequestInit) => Promise<Response>>()
      .mockResolvedValueOnce(new Response('{}', { status: 429 }))
      .mockResolvedValueOnce(ok(simplePrice))
    const cg = createCoinGecko({ env, fetch: f })
    await expect(cg.prices('HKD')).rejects.toBeInstanceOf(UpstreamError)
    await expect(cg.prices('HKD')).resolves.toMatchObject({ usdcInLocal: 7.79 })
  })

  it('timeout atau error jaringan menjadi UpstreamError', async () => {
    const f = vi.fn(async () => {
      throw new DOMException('aborted', 'TimeoutError')
    })
    const cg = createCoinGecko({ env, fetch: f })
    await expect(cg.chart(30)).rejects.toBeInstanceOf(UpstreamError)
  })

  it('cashout featured: satu panggilan exchange_ids per exchange, hanya Indodax dan Tokocrypto', async () => {
    const f = vi.fn(async (url: string) => {
      const id = new URL(url).searchParams.get('exchange_ids')
      return ok({ ...tickersUsdc, tickers: tickersUsdc.tickers.filter((t) => t.market.identifier === id) })
    })
    const cg = createCoinGecko({ env, fetch: f })
    const r = await cg.cashout('usdt')
    expect(f).toHaveBeenCalledTimes(2)
    expect(f.mock.calls.map((c) => new URL(c[0]).searchParams.get('exchange_ids'))).toEqual(['indodax', 'toko_crypto'])
    expect(f.mock.calls[0]![0]).toContain('/coins/tether/tickers')
    expect(r.scope).toBe('featured')
    expect(r.rows.map((x) => x.exchangeId)).toEqual(['toko_crypto', 'indodax'])
    expect(r.missing).toEqual([])
    expect(r.notListed.map((x) => x.id)).toEqual(['reku'])
  })

  it('cashout featured mencatat exchange tanpa pasangan IDR di missing', () => {
    const only = (tickersUsdc.tickers as CgTicker[]).filter((t) => t.market.identifier === 'indodax')
    expect(mapCashout(only, 'usdc', 1, 'featured').missing).toEqual(['toko_crypto'])
  })

  it('chart usdt memakai coin id tether', async () => {
    const f = vi.fn(async (_url: string) => ok(marketChart))
    const cg = createCoinGecko({ env, fetch: f })
    const r = await cg.chart(30, 'usdt')
    expect(f.mock.calls[0]![0]).toContain('/coins/tether/market_chart?vs_currency=idr&days=30')
    expect(r.asset).toBe('usdt')
  })

  it('cashout all berhenti di halaman 1 bila isinya kurang dari 100', async () => {
    const f = vi.fn(async (_url: string) => ok(tickersUsdc))
    const cg = createCoinGecko({ env, fetch: f })
    const r = await cg.cashout('usdc', 'all')
    expect(f).toHaveBeenCalledTimes(1)
    expect(f.mock.calls[0]![0]).toContain('/coins/usd-coin/tickers?page=1')
    expect(r.rows).toHaveLength(3)
  })
})
