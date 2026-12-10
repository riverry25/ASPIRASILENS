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

const pipelineDemo = [
  {
    label: 'Aspirasi',
    status: 'Aktif (simulasi)',
    icon: MessagesSquare,
    body: 'Sumber awal berupa catatan sintetis dan contoh yang Anda kirim selama sesi. Teks asli warga dan komentar dari internet berada di luar dataset ini.',
    output: 'Satu entri dengan ID pelacakan.',
  },
  {
    label: 'Validasi',
    status: 'Aktif (simulasi)',
    icon: ClipboardList,
    body: 'Form memeriksa kelengkapan judul, deskripsi, dan persetujuan sebelum menerima contoh.',
    output: 'Entri lengkap yang siap ditinjau.',
  },
  {
    label: 'Anonimisasi',
    status: 'Aktif (simulasi)',
    icon: Fingerprint,
    body: 'Pilihan anonimitas dan peringatan privasi membantu peninjau menghindari identitas pribadi. Pemeriksaan pola pada simulasi memiliki cakupan terbatas.',
    output: 'Contoh yang perlu pemeriksaan privasi.',
  },
  {
    label: 'NLP',
    status: 'Belum tersedia (simulasi)',
    icon: ScanText,
    body: 'Label sintetis dan aturan contoh mengelompokkan masukan. Data latih, hasil evaluasi dan model terlatih belum diverifikasi.',
    output: 'Usulan label yang dapat diperiksa manusia.',
  },
  {
    label: 'Analisis',
    status: 'Aktif',
    icon: ChartColumn,
    body: 'Ringkasan memakai hitungan dari state yang sama dengan daftar aspirasi. Pilihan filter menentukan unit yang masuk ke agregat.',
    output: 'Distribusi, jumlah dan tren untuk cakupan yang dipilih.',
  },
  {
    label: 'Verifikasi',
    status: 'Aktif (simulasi)',
    icon: FileCheck2,
    body: 'Moderator memeriksa kelayakan publikasi. Pada FactCheck, contoh klaim dicocokkan dengan kutipan dokumen fiktif yang disediakan.',
    output: 'Keputusan tinjau atau kesimpulan dengan batas bukti.',
  },
  {
    label: 'Dashboard',
    status: 'Aktif',
    icon: CircleCheck,
    body: 'Pembaca menelusuri agregat melalui periode, wilayah, kategori, dan sumber. Frekuensi aspirasi tidak dapat digeneralisasi ke seluruh penduduk.',
    output: 'Ringkasan publik dengan cakupan tertera.',
  },
]

const pipelineLive = [
  {
    label: 'Aspirasi',
    status: 'Aktif',
    icon: MessagesSquare,
    body: 'Kiriman warga diterima melalui formulir akun terdaftar dengan nomor pelacakan unik dan tidak langsung dipublikasikan.',
    output: 'Rekaman tersimpan pada antrean tinjauan privasi.',
  },
  {
    label: 'Validasi',
    status: 'Aktif',
    icon: ClipboardList,
    body: 'Sistem memeriksa kelengkapan judul, wilayah layanan, kategori, dan panjang uraian serta memberi peringatan awal bila pola kontak/identitas terdeteksi.',
    output: 'Entri terstruktur dengan status Diterima.',
  },
  {
    label: 'Moderasi Privasi',
    status: 'Aktif',
    icon: Fingerprint,
    body: 'Moderator memeriksa kelayakan publikasi dan kebersihan data pribadi. Kritik terhadap layanan publik tidak disensor selama mematuhi pedoman privasi.',
    output: 'Keputusan disetujui, revisi, atau ditolak disertai alasan.',
  },
  {
    label: 'NLP & Klasifikasi',
    status: 'Belum tersedia',
    icon: ScanText,
    body: 'Model NLP terlatih untuk klasifikasi otomatis maupun analisis sentimen belum diaktifkan pada ruang data langsung. Kategorisasi saat ini murni dari pilihan pengirim dan ekstraksi kata sederhana.',
    output: 'Belum tersedia (menggunakan kategori manual warga).',
  },
  {
    label: 'Agregasi Publik',
    status: 'Aktif',
    icon: ChartColumn,
    body: 'Dashboard, peta wilayah 3D, dan jejaring topik dihitung secara langsung dari kumpulan aspirasi berstatus disetujui.',
    output: 'Agregat wilayah, kategori, dan tahap penanganan.',
  },
  {
    label: 'Tanggapan Instansi',
    status: 'Aktif',
    icon: FileCheck2,
    body: 'Instansi berwenang sesuai wilayah dapat mencatat tanggapan, tindak lanjut, hingga penyelesaian beserta rujukan bukti secara kronologis.',
    output: 'Catatan linimasa terbuka pada detail aspirasi.',
  },
  {
    label: 'Keterbukaan Publik',
    status: 'Aktif',
    icon: CircleCheck,
    body: 'Publik menelusuri aspirasi dan capaian tindak lanjut tanpa akses terhadap identitas pribadi pengirim. Jumlah laporan tidak mewakili survei populasi menyeluruh.',
    output: 'Ringkasan publik dengan cakupan dan waktu pembaruan.',
  },
]

const policy = [
  [
    'Privasi dan retensi',
    'Identitas akun warga tidak pernah ditampilkan pada daftar aspirasi publik. Peringatan pola nomor telepon, surel, atau nomor kependudukan membantu mencegah kebocoran data pribadi sejak formulir.',
  ],
  [
    'Moderasi dan koreksi',
    'Alasan tindakan harus terkait dengan privasi, spam, atau kebijakan konten. Kritik terhadap kebijakan tetap merupakan bentuk partisipasi. Riwayat tindakan membantu pemeriksaan kembali.',
  ],
  [
    'Pemeriksaan fakta (Mode Demo)',
    'Modul AI FactCheck dan AI Assistant saat ini berjalan dalam mode demonstrasi menggunakan katalog dokumen contoh, bukan pemeriksaan otomatis real-time.',
  ],
  [
    'Metode dan evaluasi model',
    'Rule-based dan leksikon pernah dilaporkan pada eksperimen awal. Bukti pelatihan, evaluasi per kelas, dan validasi IndoBERT belum tersedia di sistem produksi.',
  ],
  [
    'Independensi platform',
    'AspirasiLens merupakan platform civic-tech independen. Keterhubungan dengan instansi hanya berlaku bila ada kerja sama resmi yang terverifikasi.',
  ],
]

export default function Transparency({ mode = 'demo' }: { mode?: 'live' | 'demo' }) {
  const { items } = usePreview()
  const [idx, setIdx] = useState(0)
  const isLive = mode === 'live'
  const pipeline = isLive ? pipelineLive : pipelineDemo
  const p = pipeline[idx] ?? pipeline[0]
  const collection = publicItems(items)

  return (
    <div className="research research-stack v4-provenance">
      <section className="r-ledger">
        <div className="r-emblem">
          <Database />
        </div>
        <div>
          <div className="r-kicker">
            {isLive ? 'Sumber data · Data Publik Langsung' : 'Sumber data · simulasi lokal'}
          </div>
          <h2>Dari mana angka berasal?</h2>
          <p>
            {isLive
              ? 'Seluruh angka pada Dashboard, Peta Wilayah, dan Aspirasi Publik di ruang ini dihitung langsung dari catatan warga yang telah lolos pemeriksaan privasi moderator. Modul AI FactCheck, Assistant, dan AI Laboratory tetap bertanda Demo.'
              : `${collection.length} aspirasi publik pada sesi ini dapat ditelusuri ke koleksi sintetis yang sama.`}
          </p>
          <Link className="r-textlink" to={isLive ? '/terhubung/publik' : '/aspirasi'}>
            {isLive ? 'Buka daftar aspirasi publik' : 'Buka koleksi aspirasi'}
            <ArrowRight />
          </Link>
        </div>
      </section>

      <section className="panel r-panel">
        <div className="r-kicker">
          <Workflow />
          Metodologi & Status Alur
        </div>
        <h2>Perjalanan satu aspirasi</h2>
        <div className="r-journey-meter">
          <span>Posisi dalam alur</span>
          <progress aria-label="Posisi tahap" value={idx + 1} max={pipeline.length} />
          <strong>
            {idx + 1} / {pipeline.length}
          </strong>
        </div>
        <div className="v4-provenance-grid">
          <nav className="r-pipeline" aria-label="Tahapan pengolahan data">
            {pipeline.map(({ label, icon: Icon }, i) => (
              <button key={label} aria-pressed={idx === i} onClick={() => setIdx(i)}>
                <Icon />
                <span>{label}</span>
              </button>
            ))}
          </nav>
          <div className="r-stage-info" aria-live="polite">
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <small>
                Tahap {idx + 1} dari {pipeline.length}
              </small>
              <span className="tag">{p.status}</span>
            </div>
            <h3>{p.label}</h3>
            <p>{p.body}</p>
            <strong>Keluaran</strong>
            <p>{p.output}</p>
            {!isLive && <JourneyDetail stage={idx} example={collection[0]} count={collection.length} />}
          </div>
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
              ['Data langsung', 'Catatan warga yang benar-benar tersimpan dan lolos moderasi di ruang data terhubung.'],
              ['Data simulasi', 'Catatan sintetis untuk mengevaluasi desain dan fitur demonstrasi.'],
              ['Data anonim', 'Catatan yang identitas pengirimnya dilindungi dan tidak dipublikasikan.'],
              ['Hasil rule-based', 'Pengelompokan berdasarkan aturan atau pencocokan kata sederhana.'],
              ['Hasil model terlatih', 'Prediksi dari model NLP yang telah dilatih dan dievaluasi (status saat ini: belum tersedia).'],
              ['Opini vs Klaim', 'Opini mencerminkan pengalaman penutur; klaim faktual memerlukan verifikasi terhadap bukti bersumber.'],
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
            <small>10 Desember 2026 · AspirasiLens V3</small>
            <strong>Pemisahan tegas data publik langsung dan modul simulasi</strong>
            <p>
              Dashboard langsung menampilkan asal data dan jumlah sampel secara eksplisit; tahapan NLP terlatih yang
              belum aktif ditandai sebagai Belum tersedia.
            </p>
          </li>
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
