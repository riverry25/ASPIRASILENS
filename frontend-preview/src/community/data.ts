export const demoDate = '2026-12-09'
export const categories = [
  'Infrastruktur',
  'Lingkungan',
  'Pelayanan publik',
  'Pendidikan',
  'Kesehatan',
  'Ekonomi',
  'Perlindungan sosial',
  'Lainnya',
]
export const regions = ['Bandung', 'Semarang', 'Surabaya', 'Yogyakarta', 'Makassar', 'Medan']
export const types = ['Kritik', 'Keluhan', 'Saran', 'Kebutuhan', 'Pertanyaan', 'Apresiasi']
export const statuses = [
  'Diterima',
  'Dianalisis',
  'Dalam peninjauan',
  'Diteruskan',
  'Ditanggapi',
  'Ditindaklanjuti',
  'Diselesaikan',
] as const
export type Status = (typeof statuses)[number]
export type Publication = 'Publik' | 'Menunggu' | 'Revisi' | 'Ditolak' | 'Eskalasi'
export type HistoryEvent = { date: string; actor: string; title: string; note: string }
export interface Aspiration {
  id: string
  title: string
  body: string
  category: string
  region: string
  type: string
  status: Status
  publication: Publication
  sentiment: string
  date: string
  source: string
  owner: string
  anonymous: boolean
  history: HistoryEvent[]
  attachments: string[]
}
const themes = [
  [
    'Infrastruktur',
    'Lampu penyeberangan',
    'Pejalan kaki membutuhkan penanda waktu dan penerangan saat menyeberang selepas sore.',
  ],
  [
    'Lingkungan',
    'Jadwal angkut sampah',
    'Warga mengusulkan jadwal pengangkutan terpisah untuk sampah organik dari pasar.',
  ],
  [
    'Infrastruktur',
    'Trotoar ramah kursi roda',
    'Akses trotoar terputus di persimpangan. Warga mengusulkan jalur landai yang tersambung.',
  ],
  [
    'Pelayanan publik',
    'Antrean layanan keliling',
    'Jadwal layanan keliling perlu diumumkan lebih awal agar warga dapat memilih waktu kunjungan.',
  ],
  [
    'Pendidikan',
    'Jam buka ruang baca',
    'Pelajar mengusulkan ruang baca dibuka sepulang sekolah dengan pendamping dari komunitas.',
  ],
  [
    'Lingkungan',
    'Saluran air permukiman',
    'Air masih menggenang setelah hujan. Warga mengajukan pemeriksaan berkala pada saluran air.',
  ],
  [
    'Kesehatan',
    'Akses pos layanan kesehatan',
    'Warga mengusulkan layanan pemeriksaan berkala bagi warga yang kesulitan datang ke pusat kesehatan.',
  ],
  [
    'Ekonomi',
    'Ruang usaha pedagang kecil',
    'Pedagang membutuhkan informasi alokasi lapak serta jadwal pembinaan usaha di pasar.',
  ],
  [
    'Infrastruktur',
    'Rambu halte lingkungan',
    'Warga mengusulkan papan arah dan informasi pemberhentian yang lebih mudah dibaca.',
  ],
  [
    'Perlindungan sosial',
    'Pendampingan layanan bantuan',
    'Warga memerlukan informasi jadwal konsultasi untuk memahami alur pengajuan bantuan.',
  ],
  [
    'Pelayanan publik',
    'Papan informasi layanan',
    'Informasi jam layanan dan persyaratan perlu tersedia pada satu papan yang mudah ditemukan.',
  ],
  [
    'Lainnya',
    'Forum usulan warga',
    'Warga mengusulkan forum terbuka untuk membahas tindak lanjut usulan setempat.',
  ],
]
const places = [
  'Pasar Barat',
  'Koridor Selatan',
  'Taman Timur',
  'Balai Utara',
  'Simpang Tengah',
  'Lapangan Kota',
  'Sentra Warga',
]
export function daysBefore(n: number) {
  const d = new Date(demoDate + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() - n)
  return d.toISOString().slice(0, 10)
}
export function formatDate(date: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(date + 'T12:00:00Z'))
}
export function seedAspirations(): Aspiration[] {
  return Array.from({ length: 168 }, (_, i) => {
    const [category, topic, body] = themes[(i * 5 + Math.floor(i / 9)) % themes.length]
    const place = places[Math.floor(i / 3) % places.length]
    const region = regions[(i + Math.floor(i / 12)) % regions.length]
    const date = daysBefore(Math.floor((i * i) / 320))
    const stage = i % 9 === 0 ? Math.floor(i / 9) % 3 : 2 + (i % 5)
    const publication: Publication = i % 9 === 0 ? 'Menunggu' : 'Publik'
    const history: HistoryEvent[] = [
      { date, actor: 'Warga demo', title: 'Diterima', note: 'Aspirasi masuk melalui kanal simulasi.' },
    ]
    if (publication === 'Menunggu') {
      for (let s = 1; s <= stage; s++)
        history.push({
          date,
          actor: 'Layanan simulasi',
          title: statuses[s],
          note: 'Pemeriksaan awal kiriman simulasi.',
        })
    }
    if (publication === 'Publik') {
      history.push({
        date,
        actor: 'Moderator demo',
        title: 'Disetujui untuk publikasi',
        note: 'Lolos pemeriksaan konten sintetis.',
      })
      for (let s = 1; s <= stage; s++)
        history.push({
          date,
          actor: s < 4 ? 'Layanan simulasi' : 'Unit layanan demo',
          title: statuses[s],
          note:
            s === 4
              ? 'Usulan telah dicatat untuk pembahasan pada agenda layanan.'
              : s === 6
                ? 'Pemeriksaan tindak lanjut pada skenario ini telah dicatat.'
                : 'Tahapan penanganan dicatat dalam skenario.',
        })
    }
    return {
      id: 'ASP-' + String(1200 + i),
      title: topic + ' di ' + place,
      body,
      category,
      region,
      type: types[(i + Math.floor(i / 4)) % types.length],
      status: statuses[stage],
      publication,
      sentiment: ['Netral', 'Negatif', 'Positif', 'Netral', 'Negatif'][i % 5],
      date,
      source: i % 4 === 0 ? 'Forum simulasi' : 'Formulir warga',
      owner: i % 7 === 0 ? 'saya' : 'warga-' + i,
      anonymous: true,
      history,
      attachments: i % 3 === 0 ? ['Sketsa lokasi demonstrasi.svg'] : [],
    }
  })
}
export const publicItems = (items: Aspiration[]) => items.filter((a) => a.publication === 'Publik')
export function counts<Key extends 'category' | 'region' | 'sentiment' | 'status' | 'source'>(
  items: ReadonlyArray<Record<Key, string>>,
  key: Key,
) {
  const totals = new Map<string, number>()
  for (const item of items) totals.set(item[key], (totals.get(item[key]) ?? 0) + 1)
  return Array.from(totals, ([name, value]) => ({ name, value })).sort(
    (a, b) => b.value - a.value || a.name.localeCompare(b.name, 'id'),
  )
}
export const categoryCounts = (items: Aspiration[]) => counts(items, 'category')
const relatedTerms: Record<string, string> = {
  trotoar: 'pejalan',
  menyeberang: 'pejalan',
  penyeberangan: 'pejalan',
  angkut: 'sampah',
  pengangkutan: 'sampah',
  pelajar: 'sekolah',
  antrean: 'layanan',
  konsultasi: 'layanan',
  lapak: 'pasar',
  pedagang: 'pasar',
}
function topicTerms(item: Aspiration) {
  const title = item.title.split(' di ')[0]
  const words = (title + ' ' + item.category).toLocaleLowerCase('id').match(/[\p{L}]+/gu) ?? []
  return new Set(words.filter((w) => w.length > 2).map((w) => relatedTerms[w] ?? w))
}
export function similarItems(item: Aspiration, items: Aspiration[]) {
  const left = topicTerms(item)
  return items
    .filter((a) => a.id !== item.id)
    .map((candidate) => {
      const right = topicTerms(candidate)
      const overlap = [...left].filter((term) => right.has(term))
      const union = new Set([...left, ...right])
      return { candidate, overlap, score: union.size ? overlap.length / union.size : 0 }
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.candidate.id.localeCompare(b.candidate.id))
}
export function hasPersonalData(text: string) {
  return /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?62|0)[\d\s().-]{7,}\d|\b\d{16}\b/i.test(text)
}
export function suggestedCategory(body: string) {
  const keywords: [string, RegExp][] = [
    ['Lingkungan', /sampah|sungai|limbah|pohon|banjir/i],
    ['Infrastruktur', /jalan|lampu|halte|trotoar|jembatan/i],
    ['Kesehatan', /sehat|puskesmas|dokter/i],
    ['Pendidikan', /baca|sekolah|pelajar|guru/i],
    ['Ekonomi', /pasar|usaha|pedagang/i],
    ['Perlindungan sosial', /bantuan|rentan/i],
    ['Pelayanan publik', /antrean|layanan|izin/i],
  ]
  return keywords.find(([, pattern]) => pattern.test(body))?.[0] ?? 'Lainnya'
}
export const institutionRegion = regions[0]
export const institutionItems = (items: Aspiration[]) =>
  publicItems(items).filter((a) => a.region === institutionRegion)
export function nextStatus(status: Status): Status | undefined {
  if (statuses.indexOf(status) < 4) return 'Ditanggapi'
  return statuses[statuses.indexOf(status) + 1]
}
export function moderate(
  a: Aspiration,
  decision: Publication,
  reason: string,
  actor: string,
): Aspiration {
  if (
    !['Moderator', 'Administrator'].includes(actor) ||
    !['Menunggu', 'Eskalasi'].includes(a.publication) ||
    !reason.trim()
  )
    throw Error('Keputusan ini memerlukan peninjau dan alasan.')
  if (decision === 'Publik' && hasPersonalData(a.title + ' ' + a.body))
    throw Error('Konten perlu direvisi karena mengandung pola data pribadi.')
  return {
    ...a,
    publication: decision,
    status: decision === 'Publik' ? 'Diteruskan' : a.status,
    history: [
      ...a.history,
      {
        actor,
        date: demoDate,
        title: decision === 'Publik' ? 'Disetujui untuk publikasi' : decision,
        note: reason.trim(),
      },
      ...(decision === 'Publik'
        ? [
            {
              actor: 'Layanan simulasi',
              date: demoDate,
              title: 'Diteruskan',
              note: 'Masuk alur tindak lanjut simulasi.',
            },
          ]
        : []),
    ],
  }
}
export function respond(a: Aspiration, reason: string, actor: string): Aspiration {
  const status = nextStatus(a.status)
  if (
    actor !== 'Instansi' ||
    a.region !== institutionRegion ||
    a.publication !== 'Publik' ||
    !status ||
    reason.trim().length < 8 ||
    hasPersonalData(reason)
  )
    throw Error('Tanggapan belum memenuhi syarat atau berada di luar lingkup instansi.')
  return {
    ...a,
    status,
    history: [
      ...a.history,
      { actor: 'Unit layanan demo', date: demoDate, title: status, note: reason.trim() },
    ],
  }
}
export type Draft = Pick<
  Aspiration,
  'title' | 'type' | 'region' | 'category' | 'body' | 'anonymous' | 'attachments'
>
export const emptyDraft: Draft = {
  title: '',
  type: 'Saran',
  region: regions[0],
  category: categories[0],
  body: '',
  anonymous: true,
  attachments: [],
}
export function validateStep(step: number, draft: Draft, consent: boolean) {
  if (step === 0 && (draft.title.trim().length < 8 || hasPersonalData(draft.title)))
    return 'Tulis judul sedikitnya 8 karakter tanpa nomor kontak atau alamat surel.'
  if (step === 1 && (!draft.region || !categories.includes(draft.category)))
    return 'Pilih wilayah dan kategori aspirasi.'
  if (step === 2 && (draft.body.trim().length < 24 || hasPersonalData(draft.body)))
    return 'Tulis deskripsi sedikitnya 24 karakter dan hilangkan informasi kontak.'
  if (step === 3 && !consent) return 'Konfirmasikan bahwa isi formulir menggunakan data fiktif.'
  return ''
}
export function createAspiration(
  items: Aspiration[],
  draft: Draft,
  consent: boolean,
  role: string,
): Aspiration {
  if (role !== 'Masyarakat') throw Error('Pilih peran Masyarakat untuk mengirim aspirasi.')
  for (let i = 0; i < 4; i++) {
    const err = validateStep(i, draft, consent)
    if (err) throw Error(err)
  }
  const id = 'ASP-' + (Math.max(1199, ...items.map((a) => Number(a.id.slice(4)))) + 1)
  return {
    ...draft,
    id,
    title: draft.title.trim(),
    body: draft.body.trim(),
    date: demoDate,
    owner: 'saya',
    source: 'Formulir warga',
    status: 'Diterima',
    publication: 'Menunggu',
    sentiment: 'Belum dianalisis',
    history: [
      {
        date: demoDate,
        actor: 'Warga demo',
        title: 'Diterima',
        note: 'Menunggu tinjauan sebelum publikasi.',
      },
    ],
  }
}
