import type { Row } from './api'
type CityDef = { key: string; label: string; lon: number; lat: number }

export const CITIES: CityDef[] = [
  { key: 'medan', label: 'Medan', lon: 98.67, lat: 3.6 },
  { key: 'jakarta', label: 'Jakarta', lon: 106.85, lat: -6.2 },
  { key: 'bandung', label: 'Bandung', lon: 107.61, lat: -6.92 },
  { key: 'semarang', label: 'Semarang', lon: 110.42, lat: -6.97 },
  { key: 'yogyakarta', label: 'Yogyakarta', lon: 110.36, lat: -7.8 },
  { key: 'surabaya', label: 'Surabaya', lon: 112.75, lat: -7.25 },
  { key: 'denpasar', label: 'Denpasar', lon: 115.22, lat: -8.67 },
  { key: 'balikpapan', label: 'Balikpapan', lon: 116.85, lat: -1.24 },
  { key: 'makassar', label: 'Makassar', lon: 119.43, lat: -5.15 },
  { key: 'jayapura', label: 'Jayapura', lon: 140.71, lat: -2.53 },
]

export type GeoRow = Row & { created_at?: string; sentiment?: string }
function validDate(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:[ T]|$)/u.test(value)) return ''
  const day = value.slice(0, 10)
  const stamp = Date.parse(day + 'T00:00:00Z')
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === day ? day : ''
}
export function rowDate(row: GeoRow) {
  return (
    validDate(row.created_at) ||
    (row.history ?? [])
      .map((event) => validDate(event.date))
      .filter(Boolean)
      .sort()[0] ||
    ''
  )
}
export function inSnapshot(row: GeoRow, until: string) {
  const date = rowDate(row)
  return !until || Boolean(date && date <= until)
}
export function bucketsFor(rows: GeoRow[]) {
  const dates = rows.map(rowDate).filter(Boolean).sort()
  const unique = [...new Set(dates)]
  if (unique.length < 2) return []
  const step = Math.ceil(unique.length / 4)
  return unique
    .filter((_, i) => (i + 1) % step === 0 || i === unique.length - 1)
    .map((until) => ({
      until,
      label: new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(until + 'T12:00:00Z')),
      count: dates.filter((d) => d <= until).length,
    }))
}
export function exploreUrl(
  base: string,
  initial: URLSearchParams | undefined,
  region: string,
  category: string,
  stage: string,
  until: string,
  id = '',
) {
  const params = new URLSearchParams(initial)
  const values = {
    wilayah: region,
    kategori: category,
    [base.startsWith('/terhubung') ? 'tahap' : 'status']: stage,
    hingga: until,
    id,
  }
  for (const [name, value] of Object.entries(values)) {
    if (value) params.set(name, value)
    else params.delete(name)
  }
  return base + (params.size ? '?' + params.toString() : '')
}
