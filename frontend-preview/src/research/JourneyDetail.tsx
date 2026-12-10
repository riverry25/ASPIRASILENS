import type { Aspiration } from '../community/data'
import { ArrowRight, DatabaseZap } from 'lucide-react'
export const journeyDetails = [
  {
    input: 'Teks dan pilihan wilayah',
    method: 'Pengisian formulir warga contoh.',
    status: 'Simulasi lokal',
    limit: 'Koleksi ini hanya berisi masukan sintetis.',
  },
  {
    input: 'Entri formulir',
    method: 'Pemeriksaan kelengkapan field di browser.',
    status: 'Validasi antarmuka',
    limit: 'Validasi isian belum membuktikan kebenaran peristiwa.',
  },
  {
    input: 'Teks dan preferensi publikasi',
    method: 'Pemeriksaan pola dan peninjauan sebelum publikasi.',
    status: 'Simulasi privasi',
    limit: 'Pola sederhana dapat melewatkan identitas dalam bahasa bebas.',
  },
  {
    input: 'Deskripsi yang ditinjau',
    method: 'Label contoh dan aturan lokal pada playground.',
    status: 'Demonstrasi NLP',
    limit: 'Label sintetis tidak memiliki skor akurasi penelitian.',
  },
  {
    input: 'Aspirasi publik dalam cakupan filter',
    method: 'Pengelompokan dan hitungan per kategori serta wilayah.',
    status: 'Agregat lokal',
    limit: 'Volume laporan dipengaruhi pengguna yang ikut berpartisipasi.',
  },
  {
    input: 'Klaim yang dipilih untuk diperiksa',
    method: 'Pencocokan empat contoh terprogram dengan katalog dokumen sintetis.',
    status: 'Jalur khusus FactCheck',
    limit: 'Hanya klaim tertentu menjalani simulasi FactCheck. Peninjauan publikasi aspirasi memiliki alur tersendiri.',
  },
  {
    input: 'Agregat sesuai cakupan tampilan',
    method: 'Penyajian unit, periode dan sebaran sumber.',
    status: 'Visualisasi lokal',
    limit: 'Hitungan hanya berlaku untuk cakupan dan sumber yang dipilih.',
  },
]
export default function JourneyDetail({
  stage,
  example,
  count,
}: {
  stage: number
  example?: Aspiration
  count: number
}) {
  const d = journeyDetails[stage]
  const snapshot = example
    ? [
        example.title,
        example.id + ' · ' + example.region,
        'Warga anonim · lokasi umum ' + example.region,
        example.category + ' · ' + example.sentiment,
        'Kelompok ' + example.category,
        'Perlu pemilihan klaim terpisah',
        count + ' aspirasi publik',
      ]
    : Array(7).fill('Belum ada contoh publik.')
  return (
    <div key={stage} className="r-journey-detail">
      <div className="r-journey-transform">
        <DatabaseZap size={18} />
        <span>{d.input}</span>
        <ArrowRight size={16} />
        <strong>{snapshot[stage]}</strong>
      </div>
      <dl>
        {[
          ['Metode', d.method],
          ['Status implementasi', d.status],
          ['Keterbatasan', d.limit],
        ].map(([name, text]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
