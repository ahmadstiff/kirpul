/**
 * Titik grafik garis kecil untuk kartu kurs desktop.
 * Nilai dipetakan ke kotak w x h (y terbalik, nilai tertinggi di atas) dengan jarak pad di atas dan bawah.
 */
export function sparkPoints(values: number[], w = 600, h = 160, pad = 8): string {
  if (values.length === 0) return ''
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const stepX = values.length > 1 ? w / (values.length - 1) : 0
  return values
    .map((v, i) => {
      const x = values.length > 1 ? i * stepX : w / 2
      const y = max === min ? h / 2 : pad + (1 - (v - min) / span) * (h - pad * 2)
      return `${round1(x)},${round1(y)}`
    })
    .join(' ')
}

/** Poligon area di bawah garis, ditutup ke dasar kotak. */
export function sparkArea(points: string, w = 600, h = 160): string {
  return points ? `0,${h} ${points} ${w},${h}` : ''
}

const round1 = (n: number) => Math.round(n * 10) / 10

/** Kunci sapaan desktop sesuai jam lokal. */
export function greetingKey(hour: number): 'morning' | 'afternoon' | 'evening' {
  if (hour >= 4 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 18) return 'afternoon'
  return 'evening'
}
