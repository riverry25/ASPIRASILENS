import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ChartColumn,
  CircleCheck,
  ClipboardList,
  Database,
  FileCheck2,
  Fingerprint,
  GitBranch,
  MessagesSquare,
  ScanText,
  Shield,
  Workflow,
} from 'lucide-react'
import { publicItems } from '../community/data'
import { usePreview } from '../state'
import JourneyDetail from './JourneyDetail'
import './research-v2.css'
const pipeline = [
  {
    label: 'Aspirasi',
    icon: MessagesSquare,
    body: 'Sumber awal berupa catatan sintetis dan contoh yang Anda kirim selama sesi. Teks asli warga dan komentar dari internet berada di luar dataset ini.',
    output: 'Satu entri dengan ID pelacakan.',
  },
  {
    label: 'Validasi',
    icon: ClipboardList,
    body: 'Form memeriksa kelengkapan judul, deskripsi, dan persetujuan sebelum menerima contoh.',
    output: 'Entri lengkap yang siap ditinjau.',
  },
  {
    label: 'Anonimisasi',
    icon: Fingerprint,
    body: 'Pilihan anonimitas dan peringatan privasi membantu peninjau menghindari identitas pribadi. Pemeriksaan pola pada simulasi memiliki cakupan terbatas.',
    output: 'Contoh yang perlu pemeriksaan privasi.',
  },
  {
    label: 'NLP',
    icon: ScanText,
    body: 'Label sintetis dan aturan contoh mengelompokkan masukan. Data latih, hasil evaluasi dan model terlatih belum diverifikasi.',
    output: 'Usulan label yang dapat diperiksa manusia.',
  },
  {
    label: 'Analisis',
    icon: ChartColumn,
    body: 'Ringkasan memakai hitungan dari state yang sama dengan daftar aspirasi. Pilihan filter menentukan unit yang masuk ke agregat.',
    output: 'Distribusi, jumlah dan tren untuk cakupan yang dipilih.',
  },
  {
    label: 'Verifikasi',
    icon: FileCheck2,
    body: 'Moderator memeriksa kelayakan publikasi. Pada FactCheck, contoh klaim dicocokkan dengan kutipan dokumen fiktif yang disediakan.',
    output: 'Keputusan tinjau atau kesimpulan dengan batas bukti.',
  },
  {
    label: 'Dashboard',
    icon: CircleCheck,
    body: 'Pembaca menelusuri agregat melalui periode, wilayah, kategori, dan sumber. Frekuensi aspirasi tidak dapat digeneralisasi ke seluruh penduduk.',
    output: 'Ringkasan publik dengan cakupan tertera.',
  },
]
const policy = [
  [
    'Privasi dan retensi',
    'Gunakan identitas dan masukan rekaan. Isian bebas, lampiran contoh, dan percakapan berada di memori sesi. Memuat ulang atau mereset preview mengembalikan data awal.',
  ],
  [
    'Moderasi dan koreksi',
    'Alasan tindakan harus terkait dengan privasi, spam, atau kebijakan konten. Kritik terhadap kebijakan tetap merupakan bentuk partisipasi. Riwayat tindakan membantu pemeriksaan kembali.',
  ],
  [
    'Pemeriksaan fakta',
    'Empat kategori kesimpulan pada skenario contoh dibaca bersama dokumen pembandingnya. Bukti yang belum cukup menyisakan pertanyaan terbuka.',
  ],
  [
    'Metode dan evaluasi model',
    'Rule-based dan leksikon pernah dilaporkan pada proyek lama. Bukti pelatihan, evaluasi per kelas, dan validasi IndoBERT belum tersedia di workspace dokumentasi. Laboratorium menyajikan rancangan eksperimen.',
  ],
  [
    'Independensi platform',
    'AspirasiLens merupakan rancangan platform sipil independen. Nama program dan tanggapan instansi di preview dibuat untuk evaluasi desain.',
  ],
]
export default function Transparency() {
  const { items } = usePreview(),
    [idx, setIdx] = useState(0),
    p = pipeline[idx]
  const collection = publicItems(items)
  return (
    <div className="research research-stack">
      <section className="r-ledger">
        <div className="r-emblem">
          <Database />
        </div>
        <div>
          <div className="r-kicker">Sumber data · simulasi lokal</div>
          <h2>Dari mana angka berasal?</h2>
          <p>
            {publicItems(items).length} aspirasi publik pada sesi ini dapat ditelusuri ke koleksi sintetis yang sama.
          </p>
          <Link className="r-textlink" to="/aspirasi">
            Buka koleksi aspirasi
            <ArrowRight />
          </Link>
        </div>
      </section>
      <section className="panel r-panel">
        <div className="r-kicker">
          <Workflow />
          Metodologi
        </div>
        <h2>Perjalanan satu aspirasi</h2>
        <div className="r-journey-meter">
          <span>Posisi dalam alur</span>
          <progress aria-label="Posisi tahap" value={idx + 1} max={pipeline.length} />
          <strong>
            {idx + 1} / {pipeline.length}
          </strong>
        </div>
        <div className="r-pipeline">
          {pipeline.map(({ label, icon: Icon }, i) => (
            <button key={label} aria-pressed={idx === i} onClick={() => setIdx(i)}>
              <Icon />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className="r-stage-info" aria-live="polite">
          <small>
            Tahap {idx + 1} dari {pipeline.length}
          </small>
          <h3>{p.label}</h3>
          <p>{p.body}</p>
          <strong>Keluaran</strong>
          <p>{p.output}</p>
          <JourneyDetail stage={idx} example={collection[0]} count={collection.length} />
        </div>
      </section>
      <div className="research-split">
        <section className="panel r-panel">
          <div className="r-kicker">
            <Shield />
            Kebijakan dan batasan
          </div>
          <h2>Pedoman penggunaan</h2>
          {policy.map(([title, body]) => (
            <details className="r-details" key={title}>
              <summary>{title}</summary>
              <p>{body}</p>
            </details>
          ))}
        </section>
        <section className="panel r-panel">
          <div className="r-kicker">
            <GitBranch />
            Kamus data
          </div>
          <h2>Membedakan informasi</h2>
          <dl className="r-dl">
            {[
              ['Data asli', 'Catatan yang diperoleh dari peristiwa nyata. Semua catatan preview bersifat sintetis.'],
              ['Data anonim', 'Catatan yang identitasnya telah dilindungi menurut proses peninjauan yang berlaku.'],
              ['Hasil rule-based', 'Label berdasarkan aturan atau kamus yang ditetapkan.'],
              ['Hasil model', 'Prediksi dari model yang dilatih dan dievaluasi pada data berizin.'],
              ['Hasil simulasi', 'Data atau keluaran contoh untuk mengevaluasi desain.'],
              ['Kesimpulan', 'Penilaian atas klaim dalam lingkup bukti yang diperiksa.'],
              ['Opini', 'Penilaian atau pengalaman menurut penuturnya.'],
              ['Klaim', 'Pernyataan faktual dengan konteks yang dapat diperiksa.'],
              ['Bukti', 'Catatan yang dapat ditelusuri dan dinilai relevansinya terhadap klaim.'],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <section className="panel r-panel">
        <h2>Riwayat metodologi</h2>
        <ol className="r-timeline">
          <li>
            <small>9 Desember 2026 · Preview fase 01</small>
            <strong>Koleksi sintetis dan alur lokal</strong>
            <p>Sumber, ruang lingkup, mekanisme peninjauan, serta keterbatasan contoh dicatat untuk review desain.</p>
          </li>
        </ol>
      </section>
    </div>
  )
}
