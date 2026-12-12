export type CategoryRankItem = {
  name: string
  jumlah: number
  pct: number
  label: string
}

export type CategorySummaryKind = 'zero' | 'missing' | 'unique' | 'tie-2' | 'tie-3' | 'tie-all'

export type CategoryLeadSummary = {
  kind: CategorySummaryKind
  kicker: string
  headline: string
  detail: string
  leaders: CategoryRankItem[]
  sampleSize: number
  missingCount: number
}

function joinIndonesian(items: string[]): string {
  if (items.length === 0) return ''
  if (items.length === 1) return items[0]
  if (items.length === 2) return `${items[0]} dan ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, dan ${items[items.length - 1]}`
}

/**
 * Computes an honest, tie-aware summary of category frequencies.
 * Never arbitrarily declares a single category dominant when multiple categories
 * share the highest count, and always discloses the actual sample size.
 */
export function summarizeCategoryRank(
  rows: ReadonlyArray<{ category?: string | null }>,
): CategoryLeadSummary {
  const sampleSize = rows.length
  if (sampleSize === 0) {
    return {
      kind: 'zero',
      kicker: 'RINGKASAN KEBUTUHAN',
      headline: 'Belum ada aspirasi pada cakupan filter',
      detail: 'Sampel aktif n = 0 aspirasi. Ubah filter wilayah, kategori, atau tahap untuk meninjau laporan publik.',
      leaders: [],
      sampleSize: 0,
      missingCount: 0,
    }
  }

  const counts = new Map<string, number>()
  let missingCount = 0
  for (const row of rows) {
    const clean = (row.category ?? '').trim()
    if (!clean) {
      missingCount++
      continue
    }
    counts.set(clean, (counts.get(clean) ?? 0) + 1)
  }

  if (counts.size === 0) {
    return {
      kind: 'missing',
      kicker: 'KELENGKAPAN DATA KATEGORI',
      headline: 'Kategori belum terisi pada sampel aktif',
      detail: `Terdapat ${missingCount} dari ${sampleSize} aspirasi (n = ${sampleSize}) tanpa label kategori. Peringkat tidak dapat dihitung sampai kategori tersedia.`,
      leaders: [],
      sampleSize,
      missingCount,
    }
  }

  const ranked: CategoryRankItem[] = Array.from(counts.entries())
    .map(([name, jumlah]) => {
      const pct = Math.round((jumlah / sampleSize) * 100)
      return { name, jumlah, pct, label: `${jumlah} (${pct}%)` }
    })
    .sort((a, b) => b.jumlah - a.jumlah || a.name.localeCompare(b.name, 'id-ID'))

  const maxCount = ranked[0].jumlah
  const leaders = ranked.filter((item) => item.jumlah === maxCount)
  const missingNote = missingCount > 0 ? ` (${missingCount} laporan tanpa kategori)` : ''
  const caveat = `Frekuensi mencerminkan laporan yang masuk pada sampel aktif (n = ${sampleSize}${missingNote}) dan bukan survei representatif seluruh populasi.`

  if (leaders.length === 1) {
    const top = leaders[0]
    return {
      kind: 'unique',
      kicker: 'KEBUTUHAN PALING SERING DILAPORKAN',
      headline: top.name,
      detail: `${top.jumlah} dari ${sampleSize} aspirasi (${top.pct}%) berada pada kategori ${top.name}. ${caveat}`,
      leaders,
      sampleSize,
      missingCount,
    }
  }

  const allTied = leaders.length === ranked.length
  const names = leaders.map((l) => l.name)
  const kind: CategorySummaryKind =
    allTied && leaders.length > 3
      ? 'tie-all'
      : leaders.length === 2
        ? 'tie-2'
        : leaders.length === 3
          ? 'tie-3'
          : 'tie-all'

  const headline =
    allTied
      ? `${leaders.length} kategori setara (${maxCount} laporan per kategori)`
      : `Peringkat teratas imbang (${leaders.length} kategori)`

  const listLabel =
    names.length <= 4
      ? joinIndonesian(names)
      : `${names.slice(0, 3).join(', ')}, dan ${names.length - 3} kategori lainnya`

  return {
    kind,
    kicker: 'PERINGKAT TERATAS IMBANG · TIDAK ADA SATU KATEGORI DOMINAN',
    headline,
    detail: `${listLabel} masing-masing mencatat ${maxCount} dari ${sampleSize} aspirasi (${leaders[0].pct}%). ${caveat}`,
    leaders,
    sampleSize,
    missingCount,
  }
}
