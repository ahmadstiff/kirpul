import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/**
 * Bahasa UI: English default (desain v3), tombol EN/ID di Profile dan sidebar desktop.
 * Tiap layar punya kamus sendiri lewat defineDict, supaya file tidak saling bentrok.
 */
export type Lang = 'en' | 'id'

type LangState = { lang: Lang; setLang: (lang: Lang) => void }

const initialLang = (): Lang => {
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('id')) return 'id'
  return 'en'
}

export const useLang = create<LangState>()(
  persist(
    (set) => ({
      lang: initialLang(),
      setLang: (lang) => {
        if (typeof document !== 'undefined') document.documentElement.lang = lang
        set({ lang })
      },
    }),
    { name: 'kirpul-lang', version: 1, storage: createJSONStorage(() => localStorage) },
  ),
)

/** Locale Intl untuk angka dan tanggal sesuai bahasa UI. */
export const localeOf = (lang: Lang) => (lang === 'id' ? 'id-ID' : 'en-US')
export const currentLocale = () => localeOf(useLang.getState().lang)

export type Vars = Record<string, string | number>

/** Kamus dua bahasa. Kunci bahasa id wajib sama dengan en (dicek TypeScript). */
export function defineDict<const T extends Record<string, string>>(d: {
  en: T
  id: { [K in keyof T]: string }
}) {
  return d
}

export function interpolate(text: string, vars?: Vars) {
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`))
}

/**
 * const t = useT(dict); t('title'); t('left', { n: 3 })
 * Komponen ikut render ulang saat bahasa diganti.
 */
export function useT<T extends Record<string, string>>(dict: { en: T; id: { [K in keyof T]: string } }) {
  const lang = useLang((s) => s.lang)
  return (key: keyof T & string, vars?: Vars) => interpolate(dict[lang][key] ?? dict.en[key], vars)
}
