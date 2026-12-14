import jsQR from 'jsqr'
import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Pemindai QR dari kamera belakang. Pakai BarcodeDetector bila browser punya,
 * selain itu jsQR di atas canvas. Stream kamera berhenti saat komponen dilepas.
 */
export type ScanStatus = 'starting' | 'scanning' | 'denied' | 'nocamera' | 'error'

type DetectedBarcode = { rawValue: string }
type BarcodeDetectorLike = { detect: (source: CanvasImageSource | ImageBitmap) => Promise<DetectedBarcode[]> }
type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => BarcodeDetectorLike
type TorchCapabilities = MediaTrackCapabilities & { torch?: boolean }

const SCAN_EVERY_MS = 180
const MAX_SIDE = 720

function makeDetector(): BarcodeDetectorLike | null {
  const Ctor = (globalThis as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector
  if (!Ctor) return null
  try {
    return new Ctor({ formats: ['qr_code'] })
  } catch {
    return null
  }
}

/** Gambar sumber ke canvas (diperkecil) lalu baca dengan jsQR. */
function decodeWithJsQr(
  canvas: HTMLCanvasElement,
  source: CanvasImageSource,
  width: number,
  height: number,
  thorough: boolean,
): string | null {
  if (!width || !height) return null
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height))
  const w = Math.round(width * scale)
  const h = Math.round(height * scale)
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(source, 0, 0, w, h)
  const img = ctx.getImageData(0, 0, w, h)
  const code = jsQR(img.data, w, h, { inversionAttempts: thorough ? 'attemptBoth' : 'dontInvert' })
  return code?.data || null
}

function classify(err: unknown): ScanStatus {
  const name = (err as { name?: string } | null)?.name ?? ''
  if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') return 'denied'
  if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'DevicesNotFoundError') return 'nocamera'
  return 'error'
}

export function useQrScanner(onResult: (raw: string) => void) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const trackRef = useRef<MediaStreamTrack | null>(null)
  const resultRef = useRef(onResult)
  const [status, setStatus] = useState<ScanStatus>('starting')
  const [torchSupported, setTorchSupported] = useState(false)
  const [torchOn, setTorchOn] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    resultRef.current = onResult
  }, [onResult])

  const canvas = () => {
    if (!canvasRef.current) canvasRef.current = document.createElement('canvas')
    return canvasRef.current
  }

  useEffect(() => {
    let stopped = false
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    const detector = makeDetector()
    const videoEl = videoRef.current

    const tick = async () => {
      if (stopped) return
      const video = videoRef.current
      if (video && video.readyState >= 2) {
        let raw: string | null = null
        try {
          if (detector) {
            const found = await detector.detect(video)
            raw = found[0]?.rawValue || null
          } else {
            raw = decodeWithJsQr(canvas(), video, video.videoWidth, video.videoHeight, false)
          }
        } catch {
          raw = null
        }
        if (raw && !stopped) resultRef.current(raw)
      }
      if (!stopped) timer = setTimeout(tick, SCAN_EVERY_MS)
    }

    const start = async () => {
      setStatus('starting')
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('nocamera')
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
      } catch (err) {
        if (!stopped) setStatus(classify(err))
        return
      }
      if (stopped) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      const track = stream.getVideoTracks()[0] ?? null
      trackRef.current = track
      const caps = (track?.getCapabilities?.() ?? {}) as TorchCapabilities
      setTorchSupported(!!caps.torch)
      if (videoEl) {
        videoEl.srcObject = stream
        try {
          await videoEl.play()
        } catch {
          // Autoplay bisa ditolak sesaat, frame tetap dibaca setelah video siap.
        }
      }
      if (!stopped) {
        setStatus('scanning')
        tick()
      }
    }

    start()
    return () => {
      stopped = true
      if (timer) clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
      trackRef.current = null
      if (videoEl) videoEl.srcObject = null
    }
  }, [attempt])

  const toggleTorch = useCallback(async () => {
    const track = trackRef.current
    if (!track) return
    const next = !torchOn
    try {
      await track.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] })
      setTorchOn(next)
    } catch {
      setTorchSupported(false)
    }
  }, [torchOn])

  /** Baca QR dari berkas gambar. null bila tidak ada QR. */
  const decodeFile = useCallback(async (file: File): Promise<string | null> => {
    const bitmap = await createImageBitmap(file)
    try {
      const detector = makeDetector()
      if (detector) {
        try {
          const found = await detector.detect(bitmap)
          if (found[0]?.rawValue) return found[0].rawValue
        } catch {
          // Lanjut ke jsQR.
        }
      }
      return decodeWithJsQr(canvas(), bitmap, bitmap.width, bitmap.height, true)
    } finally {
      bitmap.close()
    }
  }, [])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  return { videoRef, status, decodeFile, retry, torchSupported, torchOn, toggleTorch }
}
