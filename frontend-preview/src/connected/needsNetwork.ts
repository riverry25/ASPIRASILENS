import type { GeoRow } from './geoData'
import { STAGE_ORDER } from '../styles/tokens'

export const names = { category: 'Kategori', topic: 'Topik kebutuhan', region: 'Wilayah', stage: 'Tahap layanan' }
export type Kind = keyof typeof names
export type Mode = 'topics' | 'needs' | 'service'
export const modes = { topics: 'Eksplorasi Topik', needs: 'Alur Kebutuhan', service: 'Wilayah & Tahap Layanan' }
export const normalize = (s: string) =>
  s
    .normalize('NFKC')
    .toLocaleLowerCase('id')
    .replace(/[^\p{L}]+/gu, ' ')
    .trim()
const common = new Set(
  'sama saya kami dia mereka itu ini yang bagi dari agar dan atau pada dalam di ke untuk tolong mohon segera perbaiki perbaikan sekali sudah telah masih akan adalah ada saat warga masyarakat juga karena jadi baru sangat sekitar hari setiap dengan bisa dapat perlu banyak lebih semua kota kabupaten daerah depan dekat sejak tahun bulan lagi pemerintah laporan lapor terima kasih harap diperbaiki tersebut terjadi mengalami dilakukan sini bagaimana bahwa tentang dapat hanya serta utama sekarang seperti terkait minta coba oleh menuju'.split(
    ' ',
  ),
)
const negative = /^(tidak|belum|tanpa|bukan|tak|enggak|nggak|ga|gak)$/
const conditions =
  /^(rusak|mati|padam|tersumbat|mampet|menumpuk|berlubang|macet|banjir|bocor|putus|menyala|mengalir|tersedia|aman|hilang|longsor|berfungsi|lambat|tergenang|roboh|retak)$/
const phrases =
  /^(jalan|aspal|lampu jalan|lampu penerangan jalan|penerangan jalan|drainase|selokan|sampah|air bersih|air|jembatan|trotoar|saluran air|angkutan umum|lalu lintas|jaringan internet|internet|pelayanan kesehatan|layanan kesehatan|layanan publik|transportasi umum|fasilitas kesehatan|akses jalan|kerusakan jalan|penumpukan sampah|jalan raya|jalan desa|jalan kampung)$/
const pretty = (s: string) => s.charAt(0).toLocaleUpperCase('id') + s.slice(1)

export function extract(row: Pick<GeoRow, 'title' | 'body' | 'region'>) {
  const candidates = new Map<string, number>()
  for (const [text, bonus] of [
    [row.title, 2],
    [row.body, 0],
  ] as const) {
    for (const part of text.split(/[.,;!?\n]|\b(?:tetapi|namun|tapi)\b/i)) {
      const words = normalize(part).split(' ')
      const useful = (s: string) =>
        s.length >= 3 && !common.has(s) && !negative.test(s) && !conditions.test(s) && s !== normalize(row.region)
      for (let i = 0; i < words.length; i++) {
        if (!useful(words[i])) continue
        for (let len = 1; len <= 3 && i + len <= words.length; len++) {
          const base = words.slice(i, i + len).join(' ')
          const domain = phrases.test(base)
          if (!domain && (len > 2 || !useful(words[i + len - 1]))) continue
          let j = i + len
          const prefix = negative.test(words[i - 1]) ? words[i - 1] : ''
          while (
            ['sudah', 'lagi', 'sangat', 'masih', 'pernah', 'pernahkah'].includes(words[j]) ||
            negative.test(words[j])
          )
            j++
          const state = conditions.test(words[j]) ? words[j] : ''
          const neg = words.slice(i + len, j).find((w) => negative.test(w)) || prefix
          const suffix = state || (neg && useful(words[j] || '') ? words[j] : '')
          let phrase = [prefix, base, neg !== prefix ? neg : '', suffix].filter(Boolean).join(' ')
          if (!neg && /^(jalan berlubang|kerusakan jalan|aspal rusak)$/.test(phrase)) phrase = 'jalan rusak'
          if (!neg && phrase === 'lampu jalan padam') phrase = 'lampu jalan mati'
          if (!neg && phrase === 'drainase mampet') phrase = 'drainase tersumbat'
          if (!neg && phrase === 'penumpukan sampah') phrase = 'sampah menumpuk'
          const score = bonus + (domain ? 6 : 0) + (state || neg ? 10 : 0) + len - i / 1000
          candidates.set(phrase, Math.max(score, candidates.get(phrase) ?? 0))
        }
      }
    }
  }
  const ranked = [...candidates].sort((a, b) => b[1] - a[1])
  const topic = ranked[0]?.[0] ?? 'topik belum teridentifikasi'
  const terms: string[] = []
  const covered = new Set(topic.split(' '))
  for (const [term, score] of ranked) {
    if (score < 6 || term.split(' ').some((w) => covered.has(w)) || terms.length === 3) continue
    terms.push(pretty(term))
    term.split(' ').forEach((w) => covered.add(w))
  }
  return { topic: pretty(topic), terms }
}

export function prepare(items: GeoRow[]) {
  return [...new Map(items.map((r) => [r.id, r])).values()].map((row) => ({
    row,
    ...extract(row),
    category: row.category.trim(),
    region: row.region.trim(),
    stage: row.stage.trim(),
  }))
}
export type RecordPath = ReturnType<typeof prepare>[number]
export type Entity = { id: string; label: string; rows: RecordPath[]; kind: Kind; grouped: boolean; raw: string }
export type LinkPath = { id: string; label: string; rows: RecordPath[]; from: Entity; to: Entity }
export type Item = Entity | LinkPath

// Aggregate complete records before projecting adjacent pairs. Both segments keep their evidence.
export function buildNetwork(records: RecordPath[], mode: Mode, all: boolean) {
  const kinds: Kind[] = mode === 'service' ? ['region', 'category', 'stage'] : ['category', 'topic', 'region']
  let hidden = 0
  const columns = kinds.map((kind) => {
    const groups = new Map<string, Entity>()
    for (const entry of records) {
      const raw = entry[kind]
      const id = kind + ':' + raw.toLocaleLowerCase('id')
      const n = groups.get(id) ?? {
        id,
        raw,
        label: pretty(raw) || names[kind] + ' tidak tercatat',
        rows: [],
        kind,
        grouped: false,
      }
      n.rows.push(entry)
      groups.set(id, n)
    }
    const nodes = [...groups.values()].sort(
      (a, b) => b.rows.length - a.rows.length || a.label.localeCompare(b.label, 'id'),
    )
    if (kind === 'stage')
      return nodes.sort(
        (a, b) => STAGE_ORDER.findIndex((s) => s === a.raw) - STAGE_ORDER.findIndex((s) => s === b.raw),
      )
    if (!all && nodes.length > 6) {
      const rest = nodes.splice(5)
      hidden += rest.length
      nodes.push({
        kind,
        id: kind + '*',
        raw: '',
        label: 'Lainnya (' + rest.length + ')',
        grouped: true,
        rows: rest.flatMap((n) => n.rows),
      })
    }
    return nodes
  })
  const edges: LinkPath[] = []
  for (let i = 1; i < 3; i++) {
    const targets = new Map<string, Entity>()
    for (const node of columns[i]) for (const r of node.rows) targets.set(r.row.id, node)
    const order = new Map(columns[i - 1].map((n, k) => [n.id, k]))
    const weights = new Map<string, number>()
    for (const from of columns[i - 1]) {
      const links = new Map<string, LinkPath>()
      for (const r of from.rows) {
        const to = targets.get(r.row.id)!
        const id = JSON.stringify([from.id, to.id])
        const edge = links.get(id) ?? { id, label: from.label + ' · ' + to.label, rows: [], from, to }
        edge.rows.push(r)
        links.set(id, edge)
        weights.set(to.id, (weights.get(to.id) ?? 0) + order.get(from.id)!)
      }
      edges.push(...links.values())
    }
    const rank = (n: Entity) => weights.get(n.id)! / n.rows.length
    if (kinds[i] !== 'stage') columns[i].sort((a, b) => rank(a) - rank(b))
  }
  const nodes = columns.flat()
  const index = new Map<string, Item>([...nodes, ...edges].map((n) => [n.id, n]))
  return { columns, nodes, edges, index, hidden, kinds }
}
export type Graph = ReturnType<typeof buildNetwork>
