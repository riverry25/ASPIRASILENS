import { useEffect, useRef, type ReactNode } from 'react'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import {detailUrl} from './AtlasSpotlight'
import type { AtlasRecord } from './LivingAtlas'
import { ReportImage, reportTime } from './Publication'

export const chapters = ['Indonesia', 'Suara', 'Wilayah', 'Laporan', 'Respons', 'Partisipasi']


type Content = {
  rows: AtlasRecord[]
  status?: ReactNode
  selected?: AtlasRecord
  onSelect: (row: AtlasRecord) => void
}

export function Newsroom({ rows, status, selected, onSelect }: Content) {
  return (
    <>
      <div className="news-head">
        <div className="news-line">
          <span>Jurnal aspirasi publik</span>
          <span>Indonesia</span>
        </div>
        <h1>
          Suara dari <em>Indonesia.</em>
        </h1>
        <div className="news-line">
          <span>Laporan warga dan tanggapan instansi</span>
          <Link to="/aspirasi/baru">
            Sampaikan aspirasi <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
      <article className="news-feature">
        <div className="news-tag">Sorotan warga</div>
        {status ||
          (selected ? (
            <>
              <ReportImage report={selected} eager />
              <small>
                {selected.region} · {selected.category}
              </small>
              <h2>
                <Link to={detailUrl(selected)}>{selected.title}</Link>
              </h2>
              <p>{selected.body}</p>
              <Link to={detailUrl(selected)}>
                Baca laporan <ArrowUpRight size={16} />
              </Link>
            </>
          ) : (
            <p>Belum ada laporan publik.</p>
          ))}
      </article>
      <aside className="news-latest">
        <div className="news-tag">Laporan terbaru</div>
        {rows.slice(0, 4).map((row, i) => (
          <button key={row.id} aria-pressed={row.id === selected?.id} onClick={() => onSelect(row)}>
            <b>{String(i + 1).padStart(2, '0')}</b>
            <span>
              <small>
                {row.region} · {row.category}
              </small>
              <strong>{row.title}</strong>
              <time dateTime={row.createdAt}>{reportTime(row.createdAt)}</time>
            </span>
          </button>
        ))}
        <a href="#pulse">
          Semua laporan <ArrowDown size={16} />
        </a>
      </aside>
    </>
  )
}

export function Story({
  rows,
  status,
  selected,
  onSelect,
  step,
  onStep,
}: Content & { step: number; onStep: (n: number) => void }) {
  const column = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const elements = column.current!.querySelectorAll('article')
    // A narrow observation band keeps the map in sync without a scroll listener.
    function observe() {
      const focus = Math.round(innerHeight * (innerWidth <= 900 ? 0.68 : 0.48))
      const observer = new IntersectionObserver(
        (entries) => {
          for (const e of entries) if (e.isIntersecting) onStep(Number((e.target as HTMLElement).dataset.step))
        },
        { rootMargin: '-' + focus + 'px 0px -' + Math.max(0, innerHeight - focus - 2) + 'px 0px' },
      )
      elements.forEach((el) => observer.observe(el))
      return observer
    }
    let observer = observe()
    function resize() {
      observer.disconnect()
      observer = observe()
    }
    window.addEventListener('resize', resize)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [onStep])
  const area = selected?.region
  const local = rows.filter((r) => r.region === area)
  const regions = Array.from(new Set(rows.map((r) => r.region)))
  const empty = status || <p>Belum ada laporan publik untuk ditampilkan.</p>
  const pages = [
    <>
      <h1>
        Dari peta
        <br />
        <em>ke cerita.</em>
      </h1>
      <p>Ikuti perjalanan satu aspirasi, dari lokasi yang dilaporkan warga hingga tanggapan instansi.</p>
    </>,
    <>
      <h2>
        Di mana warga <em>bersuara?</em>
      </h2>
      {status || (
        <p>
          Ada <strong>{rows.length} aspirasi publik</strong> dari {regions.length} wilayah. Pilih wilayah untuk
          mengikuti satu laporan.
        </p>
      )}
      {regions.length > 0 && (
        <label>
          Wilayah cerita
          <select
            value={area}
            onChange={(e) => {
              const match = rows.find((r) => r.region === e.target.value)
              if (match) onSelect(match)
            }}
          >
            {regions.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      )}
    </>,
    <>
      {selected ? (
        <>
          <h2 className="story-region">{area}</h2>
          <p>{local.length} laporan publik di wilayah ini. Pilih laporan untuk dibaca pada bagian berikutnya.</p>
          <label>
            Judul laporan
            <select
              value={selected.id}
              onChange={(e) => {
                const match = local.find((r) => r.id === e.target.value)
                if (match) onSelect(match)
              }}
            >
              {local.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </label>
        </>
      ) : (
        empty
      )}
    </>,
    <>
      {selected ? (
        <>
          <ReportImage report={selected} />
          <small>
            {selected.category} · {reportTime(selected.createdAt)}
          </small>
          <h2>{selected.title}</h2>
          <p>{selected.body}</p>
          <Link to={detailUrl(selected)}>
            Detail laporan <ArrowUpRight size={15} />
          </Link>
        </>
      ) : (
        empty
      )}
    </>,
    <>
      <h2>
        Tindak lanjut <em>instansi.</em>
      </h2>
      {selected ? (
        <>
          <strong>
            {selected.title} · {selected.status}
          </strong>
          {selected.responses?.length ? (
            <ol>
              {selected.responses.map((e, i) => (
                <li key={i}>
                  <b>{e.kind}</b>
                  <time>{reportTime(e.date)}</time>
                  <p>{e.note}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p>Belum ada tanggapan instansi yang dipublikasikan untuk laporan ini.</p>
          )}
          <Link to={detailUrl(selected)}>
            Lihat riwayat <ArrowUpRight size={15} />
          </Link>
        </>
      ) : (
        empty
      )}
    </>,
    <>
      <h2>
        Kini giliran <em>Anda.</em>
      </h2>
      <p>Apa yang perlu diperbaiki di sekitar Anda? Ceritakan kondisinya dan sebutkan wilayahnya.</p>
      <Link className="story-action" to="/aspirasi/baru">
        Sampaikan Aspirasi <ArrowUpRight size={16} />
      </Link>
    </>,
  ]
  return (
    <div className="story-column" ref={column}>
      {pages.map((page, i) => (
        <article key={i} id={'bab-' + i} data-step={i} aria-current={step === i ? 'step' : undefined}>
          <div className="ad-kicker">
            0{i + 1} / 06 · {chapters[i]}
          </div>
          {page}
          <a className="story-next" href={i === 5 ? '#pulse' : '#bab-' + (i + 1)}>
            {i === 0 ? 'Gulir untuk mulai' : i === 5 ? 'Semua laporan' : chapters[i + 1]} <ArrowDown size={16} />
          </a>
        </article>
      ))}
    </div>
  )
}
