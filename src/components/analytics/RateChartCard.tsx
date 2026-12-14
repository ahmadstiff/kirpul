import { Area, AreaChart, ReferenceLine, Tooltip, type TooltipContentProps, XAxis, YAxis } from 'recharts'
import { useChart } from '../../hooks/useChart'
import { analytics } from '../../i18n/analytics'
import { formatDate, formatPct, formatRp, formatShortDate } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { Card, ErrorState, Skeleton } from '../ui'

/** Warna token dari index.css (@theme). Atribut SVG recharts butuh nilai warna langsung. */
const C = { green: '#25473c', greenM: '#478b79', mint: '#acd0bf', muted: '#66726c', ink: '#111814' }

type Point = { t: number; v: number }

function RateTooltip({ active, payload }: TooltipContentProps) {
  const p = payload?.[0]?.payload as Point | undefined
  if (!active || !p) return null
  return (
    <div className="rounded-xl bg-surface px-3 py-2 text-left shadow-menu">
      <span className="block text-xs text-muted">{formatDate(Math.floor(p.t / 1000))}</span>
      <span className="num block text-sm font-bold text-ink">{formatRp(p.v)}</span>
    </div>
  )
}

function Legend({ color, dashed, children }: { color: string; dashed?: boolean; children: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className="block w-4"
        style={dashed ? { borderTop: `2px dashed ${color}` } : { height: 3, borderRadius: 2, background: color }}
      />
      {children}
    </span>
  )
}

/**
 * Kartu kurs USDC/IDR 30 hari dari CoinGecko (lewat /api/chart).
 * Garis pasar, garis putus rata-rata 30 hari, dan rata-rata kurs pengguna bila ada.
 */
export function RateChartCard({ yourAvg, className }: { yourAvg?: number | null; className?: string }) {
  const t = useT(analytics)
  const chart = useChart()

  if (chart.isError) {
    return (
      <Card className={className}>
        <h2 className="m-0 text-[15px] font-bold lg:text-[17px]">{t('rateTitle')}</h2>
        <div className="mt-3">
          <ErrorState message={t('rateError')} onRetry={() => chart.refetch()} />
        </div>
      </Card>
    )
  }

  const d = chart.data
  if (!d) {
    return (
      <Card className={className}>
        <div role="status" aria-label={t('rateLoading')}>
          <Skeleton w="55%" h={16} />
          <Skeleton className="mt-3" w="35%" h={26} />
          <Skeleton className="mt-4 h-[160px] w-full lg:h-[200px]" />
        </div>
      </Card>
    )
  }

  const data: Point[] = d.points.map(([ts, v]) => ({ t: ts, v }))
  const values = data.map((p) => p.v)
  const showYours = !!yourAvg && yourAvg > 0
  const lo = Math.min(...values, d.average, showYours ? yourAvg : Infinity)
  const hi = Math.max(...values, d.average, showYours ? yourAvg : -Infinity)
  const pad = (hi - lo) * 0.15 || hi * 0.01 || 1
  const delta = d.deltaPct

  return (
    <Card className={className ?? ''}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="m-0 text-[15px] font-bold lg:text-[17px]">{t('rateTitle')}</h2>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <span>
              <span className="block text-xs text-muted">{t('rateNow')}</span>
              <span className="num text-[22px] font-bold tracking-[-0.03em]" aria-live="polite">
                {formatRp(d.latest)}
              </span>
            </span>
            <span>
              <span className="block text-xs text-muted">{t('rateAvg')}</span>
              <span className="num text-[15px] font-bold text-ink-2">{formatRp(d.average)}</span>
            </span>
            {showYours && (
              <span>
                <span className="block text-xs text-muted">{t('rateYours')}</span>
                <span className="num text-[15px] font-bold text-ink-2">{formatRp(yourAvg)}</span>
              </span>
            )}
          </div>
          {Number.isFinite(delta) && (
            <p className={`m-0 mt-1.5 text-[13px] font-semibold ${delta >= 0 ? 'text-pos' : 'text-neg'}`}>
              {t(delta >= 0 ? 'rateAbove' : 'rateBelow', { pct: formatPct(delta) })}
            </p>
          )}
        </div>
        <div className="flex gap-4 text-xs text-muted lg:text-[13px]">
          <Legend color={C.greenM}>{t('rateLegendMarket')}</Legend>
          <Legend color={C.mint} dashed>
            {t('rateLegendAvg')}
          </Legend>
          {showYours && <Legend color={C.green}>{t('rateLegendYours')}</Legend>}
        </div>
      </div>

      <div
        className="mt-4 h-[160px] w-full lg:h-[200px]"
        role="img"
        aria-label={t('rateChartLabel', { now: formatRp(d.latest), avg: formatRp(d.average) })}
      >
        <AreaChart responsive data={data} style={{ width: '100%', height: '100%' }} margin={{ top: 6, right: 4, bottom: 0, left: 4 }}>
          <defs>
            <linearGradient id="rate-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.mint} stopOpacity={0.55} />
              <stop offset="100%" stopColor={C.mint} stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={['dataMin', 'dataMax']}
            tickFormatter={(v: number) => formatShortDate(Math.floor(v / 1000))}
            tickCount={4}
            tick={{ fontSize: 11, fill: C.muted }}
            axisLine={false}
            tickLine={false}
            minTickGap={40}
          />
          <YAxis hide domain={[lo - pad, hi + pad]} />
          <ReferenceLine y={d.average} stroke={C.mint} strokeWidth={2} strokeDasharray="5 5" ifOverflow="extendDomain" />
          {showYours && <ReferenceLine y={yourAvg} stroke={C.green} strokeWidth={1.5} ifOverflow="extendDomain" />}
          <Tooltip content={RateTooltip} cursor={{ stroke: C.ink, strokeOpacity: 0.25, strokeWidth: 1 }} />
          <Area
            type="monotone"
            dataKey="v"
            stroke={C.greenM}
            strokeWidth={2}
            fill="url(#rate-fill)"
            activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2, fill: C.green }}
            isAnimationActive={false}
          />
        </AreaChart>
      </div>
    </Card>
  )
}
