import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChartNoAxesColumnIncreasing,
  CheckCircle2,
  ChevronDown,
  Compass,
  FileCheck2,
  Landmark,
  Layers3,
  MapPin,
  Menu,
  MessagesSquare,
  Mic,
  Radio,
  ScanSearch,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  SquarePen,
  Waypoints,
} from 'lucide-react'
import { Brand, Overlay, PreviewNotice } from '../components/shared'
import { Button } from '../components/ui/button'
import { Reviewer } from '../Reviewer'
import { usePreview } from '../state'
import { categoryCounts, publicItems, regions, formatDate, demoDate } from '../community/data'
import { programs, articles, factCases } from '../research/catalog'
import { getCategoryColor } from '../styles/tokens'
const Atlas = lazy(() => import('./Atlas'))
import './landing.css'

const pillars = [
  {
    step: '01',
    en: 'Participation',
    title: 'Partisipasi Warga Terlacak',
    text: 'Kirim keluhan, kritik, atau usulan dengan proteksi privasi dan nomor pelacakan unik di setiap tahap.',
    icon: Mic,
    path: '/terhubung/baru',
    metric: '5 Tahap Transparan',
    visual: 'stepper' as const,
  },
  {
    step: '02',
    en: 'Spatial Intelligence',
    title: 'Analisis Kebutuhan & Jejaring',
    text: 'Peta 3D wilayah, matriks kebutuhan, dan Semantic Topic Network memetakan pola masalah secara jernih.',
    icon: Waypoints,
    path: '/terhubung/kebutuhan',
    metric: 'Peta 3D + Topic Graph',
    visual: 'bars' as const,
  },
  {
    step: '03',
    en: 'Evidence Verification',
    title: 'AI FactCheck Berbasis Bukti',
    text: 'Bandingkan klaim publik dengan kutipan dokumen nyata, tanggal, dan batasan kesimpulan yang jujur.',
    icon: ScanSearch,
    path: '/terhubung/factcheck',
    metric: '4 Kategori Verdict',
    visual: 'verdict' as const,
  },
  {
    step: '04',
    en: 'Program Evaluation',
    title: 'Pemantauan Program & Realisasi',
    text: 'Baca target, realisasi terukur, satuan capaian, dan suara warga terdampak secara berdampingan.',
    icon: Landmark,
    path: '/terhubung/program',
    metric: 'Target vs Realisasi',
    visual: 'progress' as const,
  },
]

const faqs = [
  [
    'Apakah AspirasiLens kanal resmi pemerintah?',
    'AspirasiLens merupakan platform civic-tech independen. Keterhubungan dengan instansi hanya berlaku bila ada kerja sama yang sah; data preview bersifat simulasi.',
  ],
  [
    'Siapa yang dapat melihat aspirasi saya?',
    'Warga dapat melacak kirimannya secara penuh di Aspirasi Saya. Aspirasi baru tampil di ruang publik setelah moderator memeriksa privasi dan menyetujui publikasi.',
  ],
  [
    'Dari mana data dan hasil AI berasal?',
    'Mode Data Terhubung membaca langsung database Supabase dengan Row-Level Security (RLS). Modul AI FactCheck, Assistant, dan AI Laboratory ditandai jujur saat berjalan dalam mode demonstrasi.',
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
      <Link to="/terhubung/dashboard">Command Center</Link>
    </>
  )

  return (
    <div className="landing-v3">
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
        {/* DRAMATIC OBSIDIAN ARCHITECTURAL HERO */}
        <section className="hero-v3">
          <div className="hero-v3-mesh" aria-hidden="true" />
          <div className="l-wrap hero-v3-grid">
            <div className="hero-v3-copy">
              <div className="hero-v3-pill">
                <Radio size={13} />
                <span>CIVIC INTELLIGENCE PLATFORM · INDONESIA</span>
              </div>
              <h1>
                Suara warga,
                <br />
                terpetakan dalam <span>satu lensa.</span>
              </h1>
              <p>
                Dari suara masyarakat menjadi informasi, bukti, dan perbaikan layanan publik. Telusuri peta aspirasi 3D,
                jejaring topik semantik, hingga progres tindak lanjut secara transparan.
              </p>

              <div className="hero-v3-actions">
                <Button asChild className="hero-cta-primary">
                  <Link to="/terhubung/baru">
                    <SquarePen size={17} /> Sampaikan aspirasi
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
                <Link className="hero-demo-link" to="/dashboard">
                  Buka Mode Demo (Simulasi) <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>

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

        {/* FLOATING TELEMETRY RIBBON */}
        <section className="telemetry-band">
          <div className="l-wrap telemetry-grid">
            {[
              {
                label: 'Aspirasi publik',
                sub: 'Terverifikasi moderasi',
                n: data.length,
                accent: '#2563EB',
                icon: MessagesSquare,
                path: '/terhubung/publik',
              },
              {
                label: 'Wilayah terpantau',
                sub: 'Node spasial aktif',
                n: new Set(data.map((a) => a.region)).size,
                accent: '#0284C7',
                icon: MapPin,
                path: '/terhubung/kebutuhan',
              },
              {
                label: 'Program simulasi',
                sub: 'Target & realisasi terukur',
                n: programs.length,
                accent: '#059669',
                icon: Landmark,
                path: '/terhubung/program',
              },
              {
                label: 'Contoh pemeriksaan',
                sub: 'Verifikasi klaim & sumber',
                n: factCases.length,
                accent: '#4F46E5',
                icon: FileCheck2,
                path: '/terhubung/factcheck',
              },
            ].map((s) => (
              <Link to={s.path} key={s.label} className="telemetry-card">
                <div className="telemetry-card-top">
                  <span className="telemetry-icon" style={{ color: s.accent, background: `${s.accent}15` }}>
                    <s.icon size={20} />
                  </span>
                  <ArrowUpRight size={16} className="telemetry-arrow" />
                </div>
                <strong>{s.n.toLocaleString('id-ID')}</strong>
                <div className="telemetry-label">
                  <b>{s.label}</b>
                  <small>{s.sub}</small>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* BENTO INTELLIGENCE HUB (#jelajahi) */}
        <section className="l-wrap bento-section" id="jelajahi">
          <div className="bento-head">
            <div>
              <div className="eyebrow">
                <span className="dash" /> PANTAUAN PUBLIK LANGSUNG
              </div>
              <h2>Denyut aspirasi masyarakat</h2>
              <p className="muted">
                Saring kategori di bawah ini untuk melihat sampel aspirasi warga dan proporsi kebutuhan teratas.
              </p>
            </div>
            <Link className="btn primary" to="/terhubung/dashboard">
              Buka Command Center <ArrowUpRight size={16} />
            </Link>
          </div>

          <div className="bento-cat-bar" role="group" aria-label="Filter kategori beranda">
            <button
              type="button"
              className={'bento-cat-pill ' + (!activeCat ? 'active' : '')}
              onClick={() => setActiveCat('')}
            >
              Semua kategori ({data.length})
            </button>
            {rank.slice(0, 5).map((c) => (
              <button
                key={c.name}
                type="button"
                className={'bento-cat-pill ' + (activeCat === c.name ? 'active' : '')}
                onClick={() => setActiveCat(activeCat === c.name ? '' : c.name)}
              >
                <i style={{ background: getCategoryColor(c.name) }} />
                {c.name}
                <span>{c.value}</span>
              </button>
            ))}
          </div>

          <div className="bento-grid">
            <article className="bento-card bento-feed">
              <div className="bento-card-head">
                <div>
                  <span className="bento-kicker">
                    <MessagesSquare size={15} /> ALIRAN ASPIRASI TERBARU
                  </span>
                  <h3>Suara warga yang lolos peninjauan</h3>
                </div>
                <span className="bento-badge">Data simulasi</span>
              </div>
              <div className="bento-feed-list">
                {feedRows.map((a) => {
                  const color = getCategoryColor(a.category)
                  return (
                    <Link
                      key={a.id}
                      className="bento-feed-item"
                      to={'/aspirasi?id=' + a.id}
                      style={{ borderLeftColor: color }}
                    >
                      <div className="bento-feed-top">
                        <span className="bento-feed-cat" style={{ color }}>
                          <i style={{ background: color }} /> {a.category}
                        </span>
                        <span className="bento-feed-status">{a.status}</span>
                      </div>
                      <strong>{a.title}</strong>
                      <p>{a.body}</p>
                      <div className="bento-feed-foot">
                        <span>
                          <MapPin size={12} /> {a.region}
                        </span>
                        <span>{formatDate(a.date)}</span>
                        <span className="bento-feed-go">
                          Detail <ArrowUpRight size={13} />
                        </span>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </article>

            <div className="bento-side">
              <article className="bento-card">
                <div className="bento-card-head">
                  <div>
                    <span className="bento-kicker">
                      <ChartNoAxesColumnIncreasing size={15} /> DISTRIBUSI KEBUTUHAN
                    </span>
                    <h3>Kebutuhan teratas</h3>
                  </div>
                </div>
                <div className="bento-rank-list">
                  {rank.slice(0, 5).map((c) => {
                    const pct = Math.round((c.value / Math.max(1, data.length)) * 100)
                    const color = getCategoryColor(c.name)
                    return (
                      <Link
                        className="bento-rank-row"
                        key={c.name}
                        to={'/aspirasi?kategori=' + encodeURIComponent(c.name)}
                      >
                        <div className="bento-rank-label">
                          <span>
                            <i style={{ background: color }} /> {c.name}
                          </span>
                          <strong>
                            {c.value} <small>({pct}%)</small>
                          </strong>
                        </div>
                        <div className="bento-rank-track">
                          <span
                            style={{
                              width: `${Math.max(8, (c.value / (rank[0]?.value || 1)) * 100)}%`,
                              background: color,
                            }}
                          />
                        </div>
                      </Link>
                    )
                  })}
                </div>
                <Link className="text-link bento-more" to="/terhubung/kebutuhan">
                  Buka Semantic Topic Network & Peta <ArrowRight size={15} />
                </Link>
              </article>

              <article className="bento-obsidian">
                <div className="bento-obsidian-kicker">
                  <Sparkles size={14} /> TATA KELOLA & AKUNTABILITAS
                </div>
                <h3>Independen, Teraudit, & Tanpa Sensor Politik</h3>
                <p>
                  Setiap publikasi melewati pemeriksaan privasi dan pencatatan alasan keputusan agar kritik warga tetap
                  aman dan dapat ditelusuri.
                </p>
                <div className="bento-obsidian-stats">
                  <div>
                    <strong>{Math.round((resolvedCount / Math.max(1, data.length)) * 100)}%</strong>
                    <span>Tuntas di sampel</span>
                  </div>
                  <div>
                    <strong>RLS</strong>
                    <span>Proteksi peran server</span>
                  </div>
                  <div>
                    <strong>100%</strong>
                    <span>Jejak linimasa</span>
                  </div>
                </div>
                <Link className="bento-obsidian-link" to="/terhubung/transparansi">
                  Pelajari metodologi & privasi <ArrowUpRight size={15} />
                </Link>
              </article>
            </div>
          </div>
        </section>

        {/* 4-PILLAR INTERACTIVE ARCHITECTURE SHOWCASE */}
        <section className="pillars-v3" id="cara-kerja">
          <div className="l-wrap">
            <div className="bento-head">
              <div>
                <div className="eyebrow">
                  <span className="dash" /> ARSITEKTUR PLATFORM
                </div>
                <h2>Dari aspirasi menuju bukti dan tindak lanjut</h2>
              </div>
            </div>

            <div className="pillars-v3-grid">
              {pillars.map((p) => (
                <Link key={p.en} to={p.path} className="pillar-card-v3">
                  <div className="pillar-card-top">
                    <span className="pillar-icon-v3">
                      <p.icon size={20} />
                    </span>
                    <span className="pillar-step">{p.step}</span>
                  </div>

                  {/* Bespoke Mini Visual Preview per Feature */}
                  <div className="pillar-preview" aria-hidden="true">
                    {p.visual === 'stepper' && (
                      <div className="mini-stepper">
                        <span className="done" />
                        <i />
                        <span className="done" />
                        <i />
                        <span className="active" />
                        <i />
                        <span />
                      </div>
                    )}
                    {p.visual === 'bars' && (
                      <div className="mini-bars">
                        <span style={{ height: '42%', background: '#60A5FA' }} />
                        <span style={{ height: '78%', background: '#2563EB' }} />
                        <span style={{ height: '94%', background: '#38BDF8' }} />
                        <span style={{ height: '60%', background: '#4F46E5' }} />
                        <span style={{ height: '35%', background: '#059669' }} />
                      </div>
                    )}
                    {p.visual === 'verdict' && (
                      <div className="mini-verdict">
                        <CheckCircle2 size={15} />
                        <span>Didukung 2 Sumber</span>
                      </div>
                    )}
                    {p.visual === 'progress' && (
                      <div className="mini-prog">
                        <div>
                          <span>8 / 12 ruas</span>
                          <b>67%</b>
                        </div>
                        <i>
                          <b style={{ width: '67%' }} />
                        </i>
                      </div>
                    )}
                  </div>

                  <small className="pillar-en">{p.en}</small>
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                  <div className="pillar-foot">
                    <span>{p.metric}</span>
                    <ArrowRight size={16} />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* EDITORIAL & EVIDENCE SPOTLIGHT */}
        <section className="l-wrap bento-section">
          <div className="bento-head">
            <div>
              <div className="eyebrow">
                <span className="dash" /> MEJA REDAKSI & BUKTI
              </div>
              <h2>Informasi publik dan pemeriksaan klaim</h2>
            </div>
          </div>

          <div className="spotlight-grid">
            {[
              {
                icon: BookOpen,
                k: 'INFORMASI PUBLIK · JURNAL',
                t: articles[0].title,
                summary: articles[0].summary,
                to: '/terhubung/artikel',
                accent: '#2563EB',
                meta: `${articles[0].minutes} menit baca`,
              },
              {
                icon: ShieldCheck,
                k: 'AI FACTCHECK · VERIFIKASI',
                t: factCases[0].title,
                summary: factCases[0].claim,
                to: '/terhubung/factcheck',
                accent: '#4F46E5',
                meta: factCases[0].verdict,
              },
              {
                icon: Compass,
                k: 'PROGRAM PEMERINTAH · INDIKATOR',
                t: programs[0].title,
                summary: programs[0].description,
                to: '/terhubung/program',
                accent: '#059669',
                meta: `${programs[0].realized}/${programs[0].target} ${programs[0].unit}`,
              },
            ].map((e) => (
              <Link key={e.to} to={e.to} className="spotlight-card">
                <div className="spotlight-banner" style={{ '--spot-accent': e.accent } as React.CSSProperties}>
                  <span className="spotlight-icon">
                    <e.icon size={20} />
                  </span>
                  <span className="spotlight-pill">{e.meta}</span>
                </div>
                <div className="spotlight-body">
                  <small>{e.k}</small>
                  <strong>{e.t}</strong>
                  <p>{e.summary}</p>
                  <span className="spotlight-cta">
                    Buka selengkapnya <ArrowUpRight size={15} />
                  </span>
                </div>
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
              Pelajari independensi platform, alur perlindungan privasi warga, dan transparansi data kami.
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
            <Link to="/terhubung/dashboard">Command Center</Link>
            <Link to="/terhubung/transparansi">Metodologi & Privasi</Link>
            <Link to="/preview-guide">Panduan Preview</Link>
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
          <Link to="/preview-guide" onClick={() => setMenu(false)}>
            Panduan preview
          </Link>
        </div>
      </Overlay>
    </div>
  )
}
