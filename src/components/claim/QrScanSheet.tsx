import { useEffect, useRef, useState } from 'react'
import { useQrScanner } from '../../hooks/useQrScanner'
import { claimScanDict } from '../../i18n/claimFlow'
import { useT } from '../../lib/i18n'
import { Icon } from '../Icon'
import { Spinner } from '../ui'
import { parseSolanaAddress } from './claimLogic'

/**
 * Pemindai QR layar penuh (desain Scan) untuk alamat deposit.
 * Pasang hanya saat terbuka: kamera menyala saat mount dan mati saat unmount.
 * onResult menerima alamat base58 yang sudah valid.
 */
export function QrScanSheet({ onClose, onResult }: { onClose: () => void; onResult: (address: string) => void }) {
  const t = useT(claimScanDict)
  const [note, setNote] = useState<string | null>(null)
  const done = useRef(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const accept = (raw: string) => {
    if (done.current) return
    const key = parseSolanaAddress(raw)
    if (!key) {
      setNote(t('notAddress'))
      return
    }
    done.current = true
    onResult(key.toBase58())
  }

  const { videoRef, status, decodeFile, torchSupported, torchOn, toggleTorch } = useQrScanner(accept)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setNote(null)
    try {
      const raw = await decodeFile(file)
      if (raw) accept(raw)
      else setNote(t('notFound'))
    } catch {
      setNote(t('notFound'))
    }
  }

  const message =
    status === 'denied' ? t('denied') : status === 'nocamera' || status === 'error' ? t('noCamera') : note

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="claim-scan-title"
      className="fixed inset-0 z-50 flex justify-center bg-[radial-gradient(120%_80%_at_50%_45%,#2A3A33_0%,#111814_70%)]"
    >
      <video
        ref={videoRef}
        muted
        playsInline
        aria-hidden="true"
        className="absolute inset-0 size-full object-cover opacity-60"
      />
      <div className="relative flex h-full w-full max-w-mobile flex-col px-5 pt-3 pb-[max(24px,env(safe-area-inset-bottom))]">
        <header className="flex h-[52px] flex-none items-center justify-between">
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="inline-flex size-11 items-center justify-center rounded-full border-0 bg-white/12 text-white"
          >
            <Icon name="x" size={20} />
          </button>
          <h2 id="claim-scan-title" className="m-0 text-base font-bold text-white">
            {t('title')}
          </h2>
          {torchSupported ? (
            <button
              type="button"
              onClick={toggleTorch}
              aria-pressed={torchOn}
              aria-label={t('flash')}
              className="inline-flex size-11 items-center justify-center rounded-full border-0 bg-white/12 text-white"
            >
              <Icon name="flash" size={20} />
            </button>
          ) : (
            <span className="w-11" />
          )}
        </header>
        <div className="flex-1" />
        <div className="relative mx-auto size-[250px] flex-none" aria-hidden="true">
          <span className="absolute top-0 left-0 size-10 rounded-tl-[22px] border-t-4 border-l-4 border-yel" />
          <span className="absolute top-0 right-0 size-10 rounded-tr-[22px] border-t-4 border-r-4 border-yel" />
          <span className="absolute bottom-0 left-0 size-10 rounded-bl-[22px] border-b-4 border-l-4 border-yel" />
          <span className="absolute right-0 bottom-0 size-10 rounded-br-[22px] border-r-4 border-b-4 border-yel" />
          <span className="absolute top-[46%] right-[22px] left-[22px] h-0.5 rounded-sm bg-yel shadow-[0_0_14px_#EBF441]" />
          {status === 'starting' && (
            <span className="absolute inset-0 flex items-center justify-center text-yel">
              <Spinner size={28} />
            </span>
          )}
        </div>
        <p className="m-0 mt-7 flex-none text-center text-[15px] leading-normal text-mint" aria-live="polite">
          {status === 'starting' ? t('starting') : (message ?? t('hint'))}
        </p>
        <div className="flex-1" />
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            void onFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex h-[52px] flex-none items-center justify-center gap-2 rounded-full border-0 bg-white/12 text-[15px] font-bold text-white"
        >
          <Icon name="image" size={20} />
          {t('upload')}
        </button>
      </div>
    </div>
  )
}
