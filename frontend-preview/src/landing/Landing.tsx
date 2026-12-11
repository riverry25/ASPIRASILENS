import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Layers3,
  MapPin,
  Menu,
  Network,
  ShieldCheck,
  SlidersHorizontal,
  SquarePen,
} from 'lucide-react'
import { Brand, Overlay, PreviewNotice } from '../components/shared'
import { StatusBadge } from '../components/DataPrimitives'
import { Button } from '../components/ui/button'
import { Reviewer } from '../Reviewer'
import { usePreview } from '../state'
import { categoryCounts, publicItems, regions, formatDate, demoDate } from '../community/data'
import { programs, articles, factCases } from '../research/catalog'
import { PRIMARY_DATA_COLOR } from '../styles/tokens'
const Atlas = lazy(() => import('./Atlas'))
import './landing.css'

const editorialPillars = [
  {
    kicker: 'PARTISIPASI TERLACAK',
    title: 'Setiap aspirasi memiliki alur yang dapat diikuti',
    text: 'Warga mengirim keluhan, kritik, atau usulan layanan publik dengan perlindungan identitas. Moderator memeriksa privasi sebelum dipublikasikan, dan setiap tindak lanjut dicatat pada linimasa terbuka.',
    cta: 'Sampaikan aspirasi',
    path: '/terhubung/baru',
  },
  {
    kicker: 'ANALISIS SPASIAL & TOPIK',
    title: 'Membaca pola kebutuhan lintas wilayah dan kategori',
    text: 'Peta persebaran 3D, peringkat kategori kebutuhan, dan Semantic Topic Network membantu pembaca melihat isu yang berulang tanpa menyimpulkan kinerja dari satu angka semata.',
    cta: 'Buka analisis kebutuhan',
    path: '/terhubung/kebutuhan',
  },
  {
    kicker: 'BUKTI & AKUNTABILITAS',
    title: 'Memisahkan fakta terverifikasi, program, dan simulasi',
    text: 'Indikator program pemerintah ditampilkan bersama satuan dan periode capaian. Modul pemeriksaan klaim (AI FactCheck) dan asisten publik ditandai jujur saat berjalan dalam mode demonstrasi.',
    cta: 'Pelajari transparansi data',
    path: '/terhubung/transparansi',
  },
]

const faqs = [
  [
    'Apakah AspirasiLens kanal resmi pemerintah?',
    'AspirasiLens merupakan platform civic-tech independen. Keterhubungan dengan instansi hanya berlaku bila ada kerja sama yang sah; halaman preview menggunakan data simulasi yang ditandai secara jelas.',
  ],
  [
    'Siapa yang dapat melihat aspirasi saya?',
    'Warga dapat memantau kirimannya secara lengkap di halaman Aspirasi Saya. Aspirasi baru tampil di ruang publik setelah moderator meninjau privasi data pribadi dan menyetujui publikasi.',
  ],
  [
    'Bagaimana cara membedakan data langsung dan data simulasi?',
    'Ruang Data Publik Langsung hanya menampilkan catatan yang benar-benar tersimpan dan lolos moderasi. Angka contoh pada beranda ini dan modul AI demonstrasi selalu diberi label Data Simulasi.',
  ],
]

export default function Landing() {
  const { items } = usePreview()
  const data = useMemo(() => publicItems(items), [items])
  const rank = useMemo(() => categoryCounts(data), [data])
  const [activeCat, setActiveCat] = useState('')
  const [review, setReview] = useState(false)
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    document.title = 'AspirasiLens · Ruang partisipasi publik'
    window.scrollTo(0, 0)
  }, [])

  const feedRows = useMemo(
    () => (activeCat ? data.filter((a) => a.category === activeCat) : data).slice(0, 4),
    [data, activeCat],
  )
  const resolvedCount = useMemo(() => data.filter((a) => a.status === 'Diselesaikan').length, [data])

  const nav = (
    <>
      <a href="#jelajahi" onClick={() => setMenu(false)}>
        Jelajahi platform
      </a>
      <a href="#cara-kerja" onClick={() => setMenu(false)}>
        Cara kerja
      </a>
      <Link to="/terhubung/transparansi">Transparansi</Link>
      <Link to="/terhubung/dashboard">Dashboard</Link>
    </>
  )

  return (
    <div className="landing-v3 landing-v4 v41-landing">
      <a className="skip" href="#hero">
        Lewati navigasi
      </a>

      <header className="pub-nav">
        <div className="l-wrap pub-nav-inner">
          <Brand />
          <nav aria-label="Navigasi publik">{nav}</nav>
          <div className="pub-tools">
            <button
              type="button"
              className="pub-ctrl-btn"
              title="Kontrol preview"
              aria-label="Kontrol preview"
              onClick={() => setReview(true)}
            >
              <SlidersHorizontal size={17} />
            </button>
            <Link className="pub-enter" to="/terhubung/akun">
              Masuk <ArrowUpRight size={15} />
            </Link>
            <button
              type="button"
              className="icon-btn mobile-toggle pub-mob-btn"
              aria-label="Buka menu"
              onClick={() => setMenu(true)}
            >
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      <main id="hero">
        <section className="hero-v3">
          <div className="l-wrap v4-masthead">
            <div className="hero-v3-copy">
              <p className="v4-masthead-label">Ruang partisipasi publik</p>
              <h1>
                Suara warga <span>dalam satu peta.</span>
              </h1>
            </div>
            <div className="v4-masthead-aside">
              <p>
                Telusuri laporan warga menurut wilayah, lihat kebutuhan yang berulang, dan ikuti tindak lanjutnya.
              </p>

              <div className="hero-v3-actions">
                <Button asChild className="hero-cta-primary">
                  <Link to="/terhubung/baru">
                    <SquarePen size={16} /> Sampaikan aspirasi
                  </Link>
                </Button>
                <Button asChild variant="outline" className="hero-cta-secondary">
                  <Link to="/terhubung/dashboard">
                    Jelajahi data publik <ArrowRight size={16} />
                  </Link>
                </Button>
              </div>

              <div className="hero-v3-meta">
                <PreviewNotice />
                <Link className="hero-demo-link" to="/demo/dashboard">
                  Buka Mode Demo (Simulasi) <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>
          </div>
          <div className="l-wrap v4-atlas-feature">
            <Suspense
              fallback={
                <section className="atlas-v3" aria-label="Memuat atlas interaktif">
                  <div className="atlas-v3-viewport" style={{ display: 'grid', placeItems: 'center', color: '#94a3b8' }}>
                    Memuat Atlas 3D Nusantara…
                  </div>
                </section>
              }
            >
              <Atlas />
            </Suspense>
          </div>
        </section>

        <section className="l-wrap v4-network-feature">
          <div className="v4-network-index">
            <Network size={22} aria-hidden="true" />
            <h2>Topik yang muncul di banyak wilayah</h2>
            <p>Telusuri istilah dan kategori yang menghubungkan laporan dalam koleksi simulasi.</p>
            <Link className="btn" to="/demo/kebutuhan?tampilan=jejaring">
              Buka jejaring simulasi <ArrowUpRight size={16} />
            </Link>
          </div>
          <figure className="v4-network-figure">
            <img
              src="/preview-jejaring-v41.jpg"
              alt="Kanvas jejaring yang menghubungkan simpul kategori dengan topik laporan warga"
              width={1150}
              height={594}
              loading="lazy"
            />
            <figcaption>Jejaring topik pada data simulasi</figcaption>
          </figure>
        </section>

        <section className="telemetry-band" aria-label="Ringkasan koleksi contoh simulasi">
          <div className="l-wrap">
            <div className="telemetry-surface">
              <div className="telemetry-source-bar">
                <span>
                  <strong>Koleksi Simulasi Preview</strong> — angka di bawah berasal dari dataset contoh lokal. Data
                  publik langsung tersedia di Dashboard.
                </span>
                <Link className="text-link" to="/terhubung/dashboard">
                  Lihat data langsung <ArrowUpRight size={14} />
                </Link>
              </div>
              <div className="telemetry-strip-grid">
                {[
                  {
                    label: 'Contoh aspirasi publik',
                    sub: 'Dataset simulasi moderasi',
                    n: data.length,
                    path: '/demo/aspirasi',
                  },
                  {
                    label: 'Wilayah contoh',
                    sub: 'Titik kota pada atlas simulasi',
                    n: new Set(data.map((a) => a.region)).size,
                    path: '/demo/kebutuhan',
                  },
                  {
                    label: 'Program simulasi',
                    sub: 'Target & realisasi terukur',
                    n: programs.length,
                    path: '/demo/program',
                  },
                  {
                    label: 'Contoh FactCheck',
                    sub: 'Verifikasi klaim & kutipan sumber',
                    n: factCases.length,
                    path: '/demo/factcheck',
                  },
                ].map((s) => (
                  <Link to={s.path} key={s.label} className="telemetry-cell">
                    <strong>{s.n.toLocaleString('id-ID')}</strong>
                    <b>{s.label}</b>
                    <small>{s.sub}</small>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="l-wrap bento-section" id="jelajahi">
          <div className="bento-head">
            <div>
              <div className="eyebrow">
                <span className="dash" /> CONTOH DATA PUBLIK (SIMULASI)
              </div>
              <h2>Denyut aspirasi masyarakat</h2>
              <p className="muted">
                Saring kategori untuk meninjau contoh laporan warga dan peringkat kebutuhan teratas pada dataset
                simulasi.
              </p>
            </div>
            <Link className="btn primary" to="/terhubung/dashboard">
              Buka Dashboard Langsung <ArrowUpRight size={15} />
            </Link>
          </div>

          <div className="bento-cat-bar" role="group" aria-label="Filter kategori beranda">
            <button
              type="button"
              className={'bento-cat-pill ' + (!activeCat ? 'active' : '')}
              aria-pressed={!activeCat}
              onClick={() => setActiveCat('')}
            >
              Semua kategori ({data.length})
            </button>
            {rank.slice(0, 5).map((c) => (
              <button
                key={c.name}
                type="button"
                className={'bento-cat-pill ' + (activeCat === c.name ? 'active' : '')}
                aria-pressed={activeCat === c.name}
                onClick={() => setActiveCat(activeCat === c.name ? '' : c.name)}
              >
                {c.name}
                <span>{c.value}</span>
              </button>
            ))}
          </div>

          <div className="bento-grid">
            <article className="bento-card bento-feed">
              <div className="bento-card-head">
                <div>
                  <span className="bento-kicker">ALIRAN ASPIRASI CONTOH</span>
                  <h3>Suara warga yang lolos peninjauan</h3>
                </div>
                <span className="tag">Data simulasi</span>
              </div>
              <div className="bento-feed-list">
                {feedRows.map((a) => (
                  <Link key={a.id} className="bento-feed-item" to={'/demo/aspirasi?id=' + a.id}>
                    <div className="bento-feed-top">
                      <span className="bento-feed-cat">{a.category}</span>
                      <StatusBadge value={a.status} />
                    </div>
                    <strong>{a.title}</strong>
                    <p>{a.body}</p>
                    <div className="bento-feed-foot">
                      <span>
                        <MapPin size={12} aria-hidden="true" /> {a.region}
                      </span>
                      <span>{formatDate(a.date)}</span>
                      <span className="bento-feed-go">
                        Detail <ArrowUpRight size={13} />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </article>

            <div className="bento-side">
              {/* Single-hue ONS/GOV.UK Style Horizontal Ranking */}
              <article className="bento-card">
                <div className="bento-card-head">
                  <div>
                    <span className="bento-kicker">PERINGKAT KEBUTUHAN · SIMULASI</span>
                    <h3>Kategori terbanyak dilaporkan</h3>
                  </div>
                </div>
                <div className="bento-rank-list">
                  {rank.slice(0, 5).map((c) => {
                    const pct = Math.round((c.value / Math.max(1, data.length)) * 100)
                    return (
                      <Link
                        className="bento-rank-row"
                        key={c.name}
                        to={'/demo/aspirasi?kategori=' + encodeURIComponent(c.name)}
                      >
                        <div className="bento-rank-label">
                          <span>{c.name}</span>
                          <strong>
                            {c.value} <small>({pct}%)</small>
                          </strong>
                        </div>
                        <div className="bento-rank-track">
                          <span
                            style={{
                              width: `${Math.max(8, (c.value / (rank[0]?.value || 1)) * 100)}%`,
                              background: PRIMARY_DATA_COLOR,
                            }}
                          />
                        </div>
                      </Link>
                    )
                  })}
                </div>
                <p className="muted" style={{ fontSize: 12 }}>
                  Sumber: Koleksi simulasi lokal (n = {data.length} aspirasi).
                </p>
                <Link className="text-link bento-more" to="/terhubung/kebutuhan">
                  Buka Analisis Kebutuhan & Jejaring Topik <ArrowRight size={15} />
                </Link>
              </article>

              {/* Calm Light Governance Card (Zero Dark Obsidian Box, Zero Technical Jargon) */}
              <article className="bento-governance-calm">
                <div className="bento-kicker">
                  <ShieldCheck size={14} aria-hidden="true" /> TATA KELOLA & AKUNTABILITAS
                </div>
                <h3>Independen, teraudit, dan bebas sensor politik</h3>
                <p className="muted">
                  Setiap publikasi melalui pemeriksaan privasi data pribadi serta pencatatan alasan keputusan agar
                  kritik warga tetap terlindungi dan dapat ditelusuri publik.
                </p>
                <div className="bento-gov-stats">
                  <div>
                    <strong>{Math.round((resolvedCount / Math.max(1, data.length)) * 100)}%</strong>
                    <span>Tuntas di sampel</span>
                  </div>
                  <div>
                    <strong>5 Tahap</strong>
                    <span>Alur layanan terbuka</span>
                  </div>
                  <div>
                    <strong>100%</strong>
                    <span>Jejak linimasa</span>
                  </div>
                </div>
                <Link className="text-link" to="/terhubung/transparansi">
                  Pelajari metodologi & privasi <ArrowUpRight size={15} />
                </Link>
              </article>
            </div>
          </div>
        </section>

        {/* CALM EDITORIAL 3-PILLAR NARRATIVE (#cara-kerja) */}
        <section className="pillars-v3" id="cara-kerja">
          <div className="l-wrap">
            <div className="bento-head">
              <div>
                <div className="eyebrow">
                  <span className="dash" /> CARA KERJA PLATFORM
                </div>
                <h2>Dari suara warga menuju bukti dan tindak lanjut</h2>
              </div>
            </div>

            <div className="editorial-pillars-grid">
              {editorialPillars.map((p) => (
                <article key={p.path} className="editorial-pillar-item">
                  <div className="editorial-pillar-top">
                    <small className="pillar-en">{p.kicker}</small>
                  </div>
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                  <Link to={p.path} className="text-link">
                    {p.cta} <ArrowRight size={15} />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* CALM EDITORIAL & EVIDENCE SPOTLIGHT */}
        <section className="l-wrap bento-section">
          <div className="bento-head">
            <div>
              <div className="eyebrow">
                <span className="dash" /> MEJA REDAKSI & BUKTI
              </div>
              <h2>Informasi publik, pemeriksaan klaim, dan program</h2>
            </div>
          </div>

          <div className="spotlight-grid">
            {[
              {
                k: 'INFORMASI PUBLIK · SIMULASI',
                t: articles[0].title,
                summary: articles[0].summary,
                to: '/demo/informasi',
                meta: `${articles[0].minutes} menit baca`,
              },
              {
                k: 'AI FACTCHECK · MODE DEMO',
                t: factCases[0].title,
                summary: factCases[0].claim,
                to: '/demo/factcheck',
                meta: factCases[0].verdict,
              },
              {
                k: 'PROGRAM PEMERINTAH · SIMULASI',
                t: programs[0].title,
                summary: programs[0].description,
                to: '/demo/program',
                meta: `${programs[0].realized}/${programs[0].target} ${programs[0].unit}`,
              },
            ].map((e) => (
              <Link key={e.to} to={e.to} className="editorial-desk-card">
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <small>{e.k}</small>
                  <span className="tag">{e.meta}</span>
                </div>
                <strong>{e.t}</strong>
                <p>{e.summary}</p>
                <span className="spotlight-cta">
                  Buka selengkapnya <ArrowUpRight size={15} />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* FAQ SECTION */}
        <section className="l-wrap faq-v3">
          <div className="faq-v3-intro">
            <div className="eyebrow">
              <span className="dash" /> TENTANG PLATFORM
            </div>
            <h2>Pertanyaan umum</h2>
            <p className="muted">
              Pelajari independensi platform, perlindungan identitas warga, dan batas penafsiran data publik kami.
            </p>
            <Link className="btn" to="/terhubung/transparansi">
              <Layers3 size={16} /> Baca metodologi lengkap
            </Link>
          </div>
          <div className="faq-v3-list">
            {faqs.map(([q, a]) => (
              <details key={q}>
                <summary>
                  <span>{q}</span>
                  <ChevronDown size={17} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="pub-footer-v3">
        <div className="l-wrap pub-footer-inner">
          <div className="pub-footer-brand">
            <Brand />
            <p>
              Platform civic-tech independen untuk mengubah suara masyarakat menjadi informasi, bukti, dan perbaikan
              layanan publik.
            </p>
          </div>
          <div className="pub-footer-links">
            <Link to="/terhubung/dashboard">Dashboard Publik</Link>
            <Link to="/terhubung/transparansi">Metodologi & Privasi</Link>
            <Link to="/demo/panduan">Panduan Preview</Link>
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
          <Link to="/demo/panduan" onClick={() => setMenu(false)}>
            Panduan preview
          </Link>
        </div>
      </Overlay>
    </div>
  )
}
