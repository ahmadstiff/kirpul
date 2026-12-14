import { useCallback, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Icon } from '../components/Icon'
import { parseSolanaInput } from '../components/send/sendLogic'
import { cx } from '../components/ui'
import { useQrScanner } from '../hooks/useQrScanner'
import { common } from '../i18n/common'
import { sendDict } from '../i18n/send'
import { useT } from '../lib/i18n'
import { useDraft } from '../stores/draft'

const corner = 'absolute size-10 border-yel'

/** Scan QR alamat Solana dengan kamera belakang, atau unggah gambar QR. */
export default function SendScan() {
  const t = useT(sendDict)
  const tc = useT(common)
  const navigate = useNavigate()
  const set = useDraft((s) => s.set)
  const fileRef = useRef<HTMLInputElement>(null)
  const lastBad = useRef('')
  const done = useRef(false)
  const [notice, setNotice] = useState<string | null>(null)

  const accept = useCallback(
    (raw: string) => {
      if (done.current) return
      const address = parseSolanaInput(raw)
      if (!address) {
        if (lastBad.current !== raw) {
          lastBad.current = raw
          setNotice(t('scanNotSolana'))
        }
        return
      }
      done.current = true
      set({ address, mode: 'address' })
      navigate('/send/address', { replace: true })
    },
    [navigate, set, t],
  )

  const { videoRef, status, decodeFile, retry, torchSupported, torchOn, toggleTorch } = useQrScanner(accept)

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setNotice(null)
    try {
      const raw = await decodeFile(file)
      if (raw) accept(raw)
      else setNotice(t('scanNoCode'))
    } catch {
      setNotice(t('scanNoCode'))
    }
  }

  const failed = status === 'denied' || status === 'nocamera' || status === 'error'
  const failText = status === 'denied' ? t('scanDenied') : status === 'nocamera' ? t('scanNoCamera') : t('scanError')

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-[radial-gradient(120%_80%_at_50%_45%,#2A3A33_0%,#111814_70%)] lg:relative lg:inset-auto lg:z-auto lg:min-h-[720px] lg:rounded-frame">
      <video
        ref={videoRef}
        muted
        playsInline
        aria-label={t('cameraView')}
        className={cx('absolute inset-0 size-full object-cover', status === 'scanning' ? 'opacity-100' : 'opacity-0')}
      />
      {/* Gelapkan tepi supaya bingkai terbaca. */}
      <div aria-hidden="true" className="absolute inset-0 bg-ink/35" />

      <div className="relative mx-auto flex w-full max-w-mobile flex-1 flex-col px-5 pt-[max(12px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]">
        <header className="flex h-[52px] flex-none items-center justify-between">
          <Link
            to="/send/address"
            replace
            aria-label={tc('close')}
            className="inline-flex size-11 items-center justify-center rounded-full bg-white/12 text-white"
          >
            <Icon name="x" size={20} />
          </Link>
          <h1 className="m-0 text-base font-bold text-white">{t('scanTitle')}</h1>
          {torchSupported ? (
            <button
              type="button"
              aria-label={t('flash')}
              aria-pressed={torchOn}
              onClick={toggleTorch}
              className={cx(
                'inline-flex size-11 items-center justify-center rounded-full border-0',
                torchOn ? 'bg-yel text-ink' : 'bg-white/12 text-white',
              )}
            >
              <Icon name="flash" size={20} />
            </button>
          ) : (
            <span className="w-11" />
          )}
        </header>

        <div className="flex-1" />

        {failed ? (
          <div role="alert" className="mx-auto max-w-80 rounded-card bg-surface p-6 text-center text-ink">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-neg-soft text-neg">
              <Icon name="camera" size={22} />
            </span>
            <p className="m-0 mt-3 text-[15px] leading-normal">{failText}</p>
            {status !== 'nocamera' && (
              <button
                type="button"
                onClick={retry}
                className="mt-4 h-10 rounded-full border border-line bg-surface px-4 text-sm font-bold text-ink"
              >
                {t('scanQr')}
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="relative mx-auto size-[250px] flex-none" aria-hidden="true">
              <span className={cx(corner, 'top-0 left-0 rounded-tl-[22px] border-t-4 border-l-4')} />
              <span className={cx(corner, 'top-0 right-0 rounded-tr-[22px] border-t-4 border-r-4')} />
              <span className={cx(corner, 'bottom-0 left-0 rounded-bl-[22px] border-b-4 border-l-4')} />
              <span className={cx(corner, 'right-0 bottom-0 rounded-br-[22px] border-r-4 border-b-4')} />
              <span className="absolute top-[46%] right-[22px] left-[22px] h-0.5 rounded-full bg-yel shadow-[0_0_12px_rgba(235,244,65,.7)]" />
            </div>
            <p className="m-0 mx-auto mt-7 max-w-60 flex-none text-center text-[15px] leading-normal text-mint" aria-live="polite">
              {status === 'starting' ? t('scanStarting') : t('scanHint')}
            </p>
          </>
        )}

        {notice && (
          <p role="status" className="m-0 mx-auto mt-4 max-w-80 rounded-row bg-surface px-4 py-2.5 text-center text-sm text-ink">
            {notice}
          </p>
        )}

        <div className="flex-1" />

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            onFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          aria-label={t('uploadImage')}
          className={cx(
            'flex h-[52px] flex-none items-center justify-center gap-2 rounded-full border-0 text-[15px] font-bold',
            failed ? 'bg-yel text-ink' : 'bg-white/12 text-white',
          )}
        >
          <Icon name="image" size={20} />
          {t('upload')}
        </button>
      </div>
    </div>
  )
}
