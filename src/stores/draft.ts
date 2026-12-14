import { create } from 'zustand'
import type { Lang } from '../lib/i18n'
import type { Currency } from '../lib/queryKeys'
import type { TokenSymbol } from '../lib/tokens'

/** Draft alur Send (token, cara kirim, penerima, nominal). Tidak di-persist. */
export type SendMode = 'link' | 'address'
export type ExpiryDays = 1 | 3 | 7 | 30
export const EXPIRY_OPTIONS: ExpiryDays[] = [1, 3, 7, 30]

/** Nama asal pengirim per mata uang, dipakai sebagai teks "o" di link klaim. */
export const ORIGIN_BY_CURRENCY: Record<Currency, Record<Lang, string>> = {
  HKD: { en: 'Hong Kong', id: 'Hong Kong' },
  TWD: { en: 'Taiwan', id: 'Taiwan' },
  MYR: { en: 'Malaysia', id: 'Malaysia' },
  SGD: { en: 'Singapore', id: 'Singapura' },
  KRW: { en: 'South Korea', id: 'Korea Selatan' },
  SAR: { en: 'Saudi Arabia', id: 'Arab Saudi' },
  USD: { en: 'United States', id: 'Amerika Serikat' },
}

export const CURRENCIES: Currency[] = ['HKD', 'TWD', 'MYR', 'SGD', 'KRW', 'SAR', 'USD']

export const originName = (currency: Currency, lang: Lang) => ORIGIN_BY_CURRENCY[currency][lang]

type DraftFields = {
  token: TokenSymbol
  mode: SendMode
  /** Mode link: nominal dalam mata uang lokal. */
  currency: Currency
  localInput: string
  /** Mode alamat: nominal token langsung. */
  tokenInput: string
  recipientName: string
  senderName: string
  message: string
  expiresInDays: ExpiryDays
  /** Mode alamat: alamat Solana tujuan (base58) dan label opsional. */
  address: string
  addressLabel: string
}

type DraftState = DraftFields & {
  set: (patch: Partial<DraftFields>) => void
  reset: () => void
}

const initial: DraftFields = {
  token: 'USDC',
  mode: 'link',
  currency: 'HKD',
  localInput: '',
  tokenInput: '',
  recipientName: '',
  senderName: '',
  message: '',
  expiresInDays: 7,
  address: '',
  addressLabel: '',
}

export const useDraft = create<DraftState>()((set) => ({
  ...initial,
  set: (patch) => set(patch),
  reset: () => set(initial),
}))
