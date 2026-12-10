import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChartNoAxesColumnIncreasing,
  ChevronDown,
  Compass,
  FileCheck2,
  Landmark,
  MapPin,
  Menu,
  MessagesSquare,
  Mic,
  ScanSearch,
  ShieldCheck,
  SlidersHorizontal,
  SquarePen,
  Waypoints,
} from 'lucide-react'
import { Brand, Overlay, PreviewNotice } from '../components/shared'
import { Button } from '../components/ui/button'
import { Reviewer } from '../Reviewer'
import { usePreview } from '../state'
import { categoryCounts, publicItems, regions, formatDate, demoDate } from '../community/data'
import { programs, articles, factCases } from '../research/catalog'
import Atlas from './Atlas'
import './landing.css'
const pillars = [
  {
    en: 'Participation',
    title: 'Partisipasi warga',
    text: 'Sampaikan pengalaman sehari-hari dan pantau tindak lanjutnya.',
    icon: Mic,
    path: '/aspirasi',
  },
  {
    en: 'Intelligence',
    title: 'Analisis kebutuhan',
    text: 'Lihat pola kebutuhan yang muncul dari aspirasi berbagai wilayah.',
    icon: Waypoints,
    path: '/kebutuhan',
  },
  {
    en: 'Verification',
    title: 'Pemeriksaan bukti',
    text: 'Bandingkan klaim dengan sumber dan batas bukti yang tersedia.',
    icon: ScanSearch,
    path: '/factcheck',
  },
  {
    en: 'Evaluation',
    title: 'Pemantauan program',
    text: 'Baca target, realisasi, dan pengalaman warga secara berdampingan.',
    icon: Landmark,
    path: '/program',
  },
]
const faqs = [
  [
    'Apakah AspirasiLens kanal resmi pemerintah?',
    'AspirasiLens merupakan platform independen. Instansi dan tanggapan dalam preview ini bersifat fiktif.',
  ],
  [
    'Siapa yang dapat melihat aspirasi saya?',
    'Pada simulasi, warga dapat memantau kirimannya. Aspirasi tampil di ruang publik setelah moderator menyetujui publikasi.',
  ],
  [
    'Dari mana data dan hasil AI berasal?',
    'Seluruh data contoh dibuat untuk demonstrasi. Analisis dan percakapan berjalan secara lokal dengan aturan serta skenario tertulis. Model ML belum dilatih atau dievaluasi dalam preview.',
  ],
]
export default function Landing() {
  const { items } = usePreview(),
    data = publicItems(items),
    rank = categoryCounts(data),
    [review, setReview] = useState(false),
    [menu, setMenu] = useState(false)
  useEffect(() => {
    document.title = 'AspirasiLens · Ruang partisipasi publik'
    window.scrollTo(0, 0)
  }, [])
  const nav = (
    <>
      <a href="#jelajahi" onClick={() => setMenu(false)}>
        Jelajahi platform
      </a>
      <a href="#cara-kerja" onClick={() => setMenu(false)}>
        Cara kerja
      </a>
      <Link to="/terhubung/transparansi">Transparansi</Link>
    </>
  )
  return (
    <div className="landing">
      <a className="skip" href="#hero">
        Lewati navigasi
      </a>
      <header className="public-head">
        <div className="landing-wrap">
          <Brand />
          <nav aria-label="Navigasi publik">{nav}</nav>
          <div className="public-tools">
            <button className="public-controls" title="Kontrol preview" aria-label="Kontrol preview" onClick={() => setReview(true)}>
              <SlidersHorizontal size={18} />
            </button>
            <Link className="enter" to="/terhubung/akun">
              Masuk <ArrowUpRight size={15} />
            </Link>
            <button className="icon-btn mobile-toggle" aria-label="Buka menu" onClick={() => setMenu(true)}>
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>
      <main id="hero">
        <section className="hero">
          <div className="landing-wrap hero-grid">
            <div className="hero-copy">
              <div className="hero-kicker">
                <span /> PLATFORM PARTISIPASI PUBLIK
              </div>
              <h1>
                Suara warga,
                <br />
                dalam satu <em>lensa.</em>
              </h1>
              <p>
                Dari suara masyarakat menjadi informasi, bukti, dan perbaikan. Jelajahi aspirasi warga dan ikuti perkembangan layanan publik
                di Indonesia.
              </p>
              <div className="hero-actions">
                <Button asChild>
                  <Link to="/terhubung/baru">
                    <SquarePen size={17} /> Sampaikan aspirasi
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/terhubung/dashboard">
                    Jelajahi data publik <ArrowRight size={16} />
                  </Link>
                </Button>
              </div>
              <div className="hero-foot">
                <PreviewNotice />
                <Link className="text-link" to="/dashboard">Buka Mode Demo (Simulasi) <ArrowUpRight size={15}/></Link>
              </div>
            </div>
            <Atlas />
          </div>
        </section>
        <section className="stats-strip">
          <div className="landing-wrap stats-inner">
            {[
              { label: 'Aspirasi publik', n: data.length, icon: MessagesSquare, path: '/terhubung/publik' },
              { label: 'Wilayah terpantau', n: new Set(data.map((a) => a.region)).size, icon: MapPin, path: '/terhubung/kebutuhan' },
              { label: 'Program simulasi', n: programs.length, icon: Landmark, path: '/terhubung/program' },
              { label: 'Contoh pemeriksaan', n: factCases.length, icon: FileCheck2, path: '/terhubung/factcheck' },
            ].map((s) => (
              <Link to={s.path} key={s.label}>
                <span className="stat-symbol">
                  <s.icon size={21} />
                </span>
                <div>
                  <strong>{s.n.toLocaleString('id-ID')}</strong>
                  <small>{s.label}</small>
                </div>
              </Link>
            ))}
          </div>
        </section>
        <section className="landing-wrap bulletin" id="jelajahi">
          <div className="section-head">
            <div>
              <div className="eyebrow">
                <span className="dash" /> PANTAUAN PUBLIK
              </div>
              <h2>Denyut aspirasi masyarakat</h2>
            </div>
            <Link className="text-link" to="/terhubung/dashboard">
              Buka dashboard <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="bulletin-grid">
            <section className="public-panel">
              <div className="panel-head">
                <h3>
                  <MessagesSquare size={18} />
                  Aspirasi terbaru
                </h3>
                <span className="meta">Data simulasi</span>
              </div>
              {data.slice(0, 3).map((a) => (
                <Link key={a.id} className="news-row" to={'/aspirasi?id=' + a.id}>
                  <div>
                    <small>
                      {a.category} <b>·</b> {a.region}
                    </small>
                    <strong>{a.title}</strong>
                    <span>
                      {formatDate(a.date)} <b>·</b> {a.status}
                    </span>
                  </div>
                  <ArrowUpRight size={16} />
                </Link>
              ))}
            </section>
            <section className="public-panel topic-panel">
              <div className="panel-head">
                <h3>
                  <ChartNoAxesColumnIncreasing size={18} />
                  Kebutuhan teratas
                </h3>
              </div>
              {rank.slice(0, 4).map((c) => (
                <Link className="topic" key={c.name} to={'/aspirasi?kategori=' + encodeURIComponent(c.name)}>
                  <span>
                    {c.name}
                    <strong>{c.value}</strong>
                  </span>
                  <i>
                    <b style={{ width: (c.value / (rank[0]?.value || 1)) * 100 + '%' }} />
                  </i>
                </Link>
              ))}
              <Link className="text-link" to="/terhubung/kebutuhan">
                Analisis seluruh wilayah <ArrowRight size={15} />
              </Link>
            </section>
          </div>
        </section>
        <section className="pillars-section" id="cara-kerja">
          <div className="landing-wrap">
            <div className="eyebrow">
              <span className="dash" /> CARA KERJA
            </div>
            <h2>Dari aspirasi menuju tindak lanjut</h2>
            <div className="pillars">
              {pillars.map((p) => (
                <Link key={p.en} to={p.path}>
                  <p.icon size={25} />
                  <small>{p.en}</small>
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                  <ArrowRight size={17} />
                </Link>
              ))}
            </div>
          </div>
        </section>
        <section className="landing-wrap bulletin">
          <div className="section-head">
            <div>
              <div className="eyebrow">
                <span className="dash" /> MEJA REDAKSI
              </div>
              <h2>Informasi dan bukti</h2>
            </div>
          </div>
          <div className="editor-links">
            {[
              { icon: BookOpen, k: 'INFORMASI PUBLIK · DEMONSTRASI', t: articles[0].title, to: '/terhubung/artikel' },
              { icon: ShieldCheck, k: 'AI FACTCHECK · SIMULASI', t: factCases[0].title, to: '/terhubung/factcheck' },
              { icon: Compass, k: 'PROGRAM · SIMULASI', t: programs[0].title, to: '/terhubung/program' },
            ].map((e) => (
              <Link key={e.to} to={e.to}>
                <e.icon size={21} />
                <small>{e.k}</small>
                <strong>{e.t}</strong>
                <ArrowUpRight size={18} />
              </Link>
            ))}
          </div>
        </section>
        <section className="faq landing-wrap">
          <div>
            <div className="eyebrow">
              <span className="dash" /> TENTANG PLATFORM
            </div>
            <h2>Pertanyaan umum</h2>
            <p>Metode, independensi, dan privasi data.</p>
            <Link className="text-link" to="/terhubung/transparansi">
              Baca metodologi <ArrowUpRight size={16} />
            </Link>
          </div>
          <div>
            {faqs.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <ChevronDown size={16} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="public-footer">
        <div className="landing-wrap">
          <div>
            <Brand />
            <p>Platform partisipasi masyarakat independen.</p>
          </div>
          <div>
            <Link to="/terhubung/transparansi">Metodologi dan privasi</Link>
            <Link to="/preview-guide">Panduan preview</Link>
            <small>
              Data simulasi · {regions.length} wilayah contoh · {formatDate(demoDate)}
            </small>
          </div>
        </div>
      </footer>
      <Reviewer open={review} close={() => setReview(false)} />
      <Overlay open={menu} title="Navigasi publik" onClose={() => setMenu(false)}>
        <div className="directory">
          {nav}
          <Link to="/preview-guide">Panduan preview</Link>
        </div>
      </Overlay>
    </div>
  )
}
