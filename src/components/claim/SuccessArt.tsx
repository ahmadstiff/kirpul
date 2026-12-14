import type { TokenSymbol } from '../../lib/tokens'
import { TokenIcon } from '../Brand'
import { Icon } from '../Icon'

/** Ilustrasi sukses (desain Success): lingkaran putus, bintang kecil, centang kuning, ikon token. */
export function SuccessArt({ token }: { token: TokenSymbol }) {
  return (
    <div className="relative mx-auto mt-[30px] h-[170px] w-[200px] flex-none" aria-hidden="true">
      <svg width="200" height="170" viewBox="0 0 200 170" className="absolute inset-0">
        <circle cx="100" cy="85" r="80" fill="none" stroke="#ACD0BF" strokeWidth="1" strokeDasharray="3 7" />
        <circle cx="100" cy="85" r="58" fill="#E2EFE8" />
        <path d="M30 21 C31.35 28.65 31.35 28.65 39 30 C31.35 31.35 31.35 31.35 30 39 C28.65 31.35 28.65 31.35 21 30 C28.65 28.65 28.65 28.65 30 21Z" fill="#111814" />
        <path d="M172 37 C173.05 42.95 173.05 42.95 179 44 C173.05 45.05 173.05 45.05 172 51 C170.95 45.05 170.95 45.05 165 44 C170.95 42.95 170.95 42.95 172 37Z" fill="#478B79" />
        <path d="M160 144 C160.9 149.1 160.9 149.1 166 150 C160.9 150.9 160.9 150.9 160 156 C159.1 150.9 159.1 150.9 154 150 C159.1 149.1 159.1 149.1 160 144Z" fill="#111814" opacity="0.6" />
      </svg>
      <span className="absolute top-[47px] left-[62px] flex size-[76px] items-center justify-center rounded-full border-[3px] border-ink bg-yel text-ink">
        <Icon name="check" size={36} stroke={2.6} />
      </span>
      <span className="absolute top-[104px] left-[128px] flex size-9 items-center justify-center rounded-full bg-surface shadow-soft">
        <TokenIcon token={token} size={26} />
      </span>
    </div>
  )
}
