import type { ReactNode } from 'react'
import { Icon } from '../Icon'

/** Ilustrasi kecil Connect: wallet, perisai, dan tanda Kirpul dihubungkan garis putus-putus. */
export function ConnectArt({ mark }: { mark: ReactNode }) {
  return (
    <div aria-hidden="true" className="relative mx-auto mt-1 aspect-[350/150] w-full max-w-[350px] flex-none">
      <svg viewBox="0 0 350 150" className="absolute inset-0 size-full">
        <circle cx="175" cy="75" r="70" fill="none" stroke="#ACD0BF" strokeWidth="1" />
        <circle cx="175" cy="75" r="46" fill="#E2EFE8" />
        <path d="M40 75 H120" stroke="#25473C" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
        <path d="M230 75 H310" stroke="#25473C" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
        <path
          d="M300 22 C301.2 28.8 301.2 28.8 308 30 C301.2 31.2 301.2 31.2 300 38 C298.8 31.2 298.8 31.2 292 30 C298.8 28.8 298.8 28.8 300 22Z"
          fill="#111814"
        />
        <path
          d="M56 118 C56.9 123.1 56.9 123.1 62 124 C56.9 124.9 56.9 124.9 56 130 C55.1 124.9 55.1 124.9 50 124 C55.1 123.1 55.1 123.1 56 118Z"
          fill="#478B79"
        />
      </svg>
      <span
        className="absolute flex aspect-square items-center justify-center rounded-[20px] bg-ink text-yel shadow-[0_12px_28px_rgba(17,24,20,.25)]"
        style={{ left: '40.86%', top: '28.67%', width: '18.29%' }}
      >
        <Icon name="shield" size={30} stroke={2} />
      </span>
      <span
        className="absolute flex aspect-square items-center justify-center rounded-[14px] bg-surface text-ink shadow-soft"
        style={{ left: '4%', top: '35.33%', width: '12.57%' }}
      >
        <Icon name="wallet" size={22} />
      </span>
      <span
        className="absolute flex aspect-square items-center justify-center rounded-[14px] bg-surface shadow-soft"
        style={{ left: '83.43%', top: '35.33%', width: '12.57%' }}
      >
        {mark}
      </span>
    </div>
  )
}
