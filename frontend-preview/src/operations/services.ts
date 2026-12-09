export const modelRegistry = [
  ['Rule-based classification', 'Aturan', 'Baseline dilaporkan'],
  ['Semantic lexicon', 'Leksikon', 'Baseline dilaporkan'],
  ['TF-IDF', 'Representasi', 'Belum diverifikasi'],
  ['Naive Bayes', 'Klasifikasi', 'Belum dilatih'],
  ['Support Vector Machine', 'Klasifikasi', 'Belum dilatih'],
  ['Random Forest', 'Klasifikasi', 'Belum dilatih'],
  ['IndoBERT', 'Transformer', 'Belum dilatih'],
  ['Sentence Transformers', 'Kemiripan', 'Belum dievaluasi'],
  ['LDA', 'Topik', 'Belum dilatih'],
  ['BERTopic', 'Topik', 'Belum dilatih']
] as const

export const labSamples = [
  'Mohon perbaikan jalan menuju sekolah karena permukaannya berlubang.',
  'Jadwal layanan klinik belum tersedia di papan informasi.',
  'Terima kasih atas penambahan bak sampah di taman.'
]
export const labelChoices = ['Positif', 'Netral', 'Negatif', 'Perlu review']
const normalize: Record<string, string> = { yg: 'yang', utk: 'untuk', krn: 'karena', gk: 'tidak', blm: 'belum' }
const stems: Record<string, string> = {
  perbaikan: 'baik',
  berlubang: 'lubang',
  permukaannya: 'permukaan',
  penambahan: 'tambah',
  menuju: 'tuju',
  layanan: 'layan'
}
const stopwords = new Set(['yang', 'ke', 'di', 'dari', 'atas', 'dan', 'untuk', 'karena'])
const themes = [
  { category: 'Infrastruktur', words: ['jalan', 'jembatan', 'lubang', 'lampu'] },
  { category: 'Kesehatan', words: ['klinik', 'puskesmas', 'obat'] },
  { category: 'Lingkungan', words: ['sampah', 'taman', 'sungai'] },
  { category: 'Pendidikan', words: ['sekolah', 'guru', 'kelas'] }
]

export function analyzeText(input: string, candidates: { title: string; body: string }[] = []) {
  const folded = input.toLocaleLowerCase('id-ID').trim()
  const tokens = folded.match(/[\p{L}\p{N}]+/gu) ?? []
  const normalized = tokens.map((word) => normalize[word] ?? word)
  const kept = normalized.filter((word) => !stopwords.has(word))
  const stemmed = kept.map((word) => stems[word] ?? word)
  const distinct = new Set(stemmed)
  const topic = themes
    .map((theme) => ({ ...theme, hits: theme.words.filter((word) => distinct.has(word)) }))
    .sort((a, b) => b.hits.length - a.hits.length)[0]
  const similar = candidates
    .map((row) => {
      const words = new Set((row.title + ' ' + row.body).toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
      const overlap = [...distinct].filter((word) => words.has(word)).length
      return { title: row.title, overlap }
    })
    .sort((a, b) => b.overlap - a.overlap)[0]
  return [
    ['Teks asli', input],
    ['Case folding', folded],
    ['Tokenisasi', tokens.join(' · ')],
    ['Normalisasi', normalized.join(' ')],
    ['Penyaringan stopword', kept.join(' · ')],
    ['Stemming', stemmed.join(' · ')],
    ['Klasifikasi teks', topic.hits.length ? topic.category : 'Perlu review'],
    [
      'Analisis sentimen',
      /terima kasih|senang/.test(folded)
        ? 'Positif (aturan contoh)'
        : /rusak|berlubang|belum tersedia/.test(folded)
          ? 'Negatif (aturan contoh)'
          : 'Netral / perlu review'
    ],
    ['Identifikasi topik', topic.hits.join(', ') || 'Topik belum dikenali'],
    ['Ekstraksi informasi', topic.hits.length ? 'Kata rujukan dalam teks: ' + topic.hits.join(', ') : 'Tidak ditemukan kata rujukan'],
    [
      'Kemiripan teks',
      similar?.overlap ? similar.title + ' · ' + similar.overlap + ' kata sama (pendekatan leksikal)' : 'Belum ada kecocokan kata'
    ],
    ['Deteksi klaim', /mohon|tolong|terima kasih|\?/.test(folded) ? 'Usulan atau opini terdeteksi.' : 'Kandidat klaim untuk tinjauan manusia.']
  ].map(([label, value]) => ({ label, value: value || 'Tidak ada token tersisa' }))
}

export interface ManagedRecord {
  id: string
  name: string
  description: string
}
export const initialSources: ManagedRecord[] = [
  { id: 'SRC-01', name: 'Forum layanan kota', description: 'YouTube simulasi' },
  { id: 'SRC-02', name: 'Dialog ruang publik', description: 'Forum simulasi' },
  { id: 'SRC-03', name: 'Kabar mobilitas', description: 'YouTube simulasi' }
]
export const initialCollections: ManagedRecord[] = [
  { id: 'COL-01', name: 'Panduan partisipasi', description: 'Koleksi editorial' },
  { id: 'COL-02', name: 'Catatan metodologi', description: 'Koleksi riset' }
]
export interface CommentItem {
  id: string
  source: string
  topic: string
  text: string
  date: string
}
export const sampleComments: CommentItem[] = [
  {
    id: 'COM-01',
    source: 'SRC-01',
    topic: 'Layanan publik',
    text: 'Antrean lebih mudah diikuti ketika papan informasi tersedia.',
    date: '04 Des 2026'
  },
  { id: 'COM-02', source: 'SRC-02', topic: 'Lingkungan', text: 'Kami mengusulkan tempat sampah tambahan di jalur taman.', date: '05 Des 2026' },
  { id: 'COM-03', source: 'SRC-03', topic: 'Transportasi', text: 'Jadwal bus sore perlu ditampilkan di halte.', date: '06 Des 2026' },
  { id: 'COM-04', source: 'SRC-01', topic: 'Kesehatan', text: 'Apakah loket klinik buka pada akhir pekan?', date: '07 Des 2026' },
  { id: 'COM-05', source: 'SRC-02', topic: 'Lingkungan', text: 'Jalur pejalan kaki di taman kini lebih nyaman.', date: '07 Des 2026' },
  { id: 'COM-06', source: 'SRC-03', topic: 'Transportasi', text: 'Rute penghubung sekolah dapat diumumkan lebih awal.', date: '08 Des 2026' }
]
export function nextComment(source: string, rows: CommentItem[]): CommentItem {
  const samples = sampleComments.filter((row) => row.source === source)
  const sample = (samples.length ? samples : sampleComments)[rows.length % (samples.length || sampleComments.length)]
  const serial = Math.max(0, ...rows.map((row) => Number(row.id.split('-')[1]) || 0)) + 1
  return { ...sample, source, id: 'COM-' + String(serial).padStart(2, '0'), date: '09 Des 2026' }
}
export const demoAliases = ['Warga Angsana', 'Warga Kenari', 'Warga Trembesi']
export const modelMetrics = ['Accuracy', 'Precision', 'Recall', 'F1-score', 'Macro F1']
