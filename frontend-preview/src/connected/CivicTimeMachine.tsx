import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Play, Pause } from 'lucide-react'
import { bucketsFor, rowDate, type GeoRow } from './geoData'
export function CivicTimeMachine({
  rows,
  until,
  select,
}: {
  rows: GeoRow[]
  until: string
  select: (date: string) => void
}) {
  const choices = useMemo(() => bucketsFor(rows), [rows]),
    dates = useMemo(() => rows.map(rowDate).filter(Boolean).sort(), [rows])
  const [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1)
  const index = choices.findIndex((c) => c.until === until)
  const onSelect = useRef(select)
  useEffect(() => {
    onSelect.current = select
  }, [select])
  const isPlayable = choices.length > 0
  useEffect(() => {
    if (!playing || !isPlayable) return
    const timer = window.setTimeout(() => {
      const next = index + 1
      if (next >= choices.length) {
        setPlaying(false)
        return
      }
      onSelect.current(choices[next].until)
    }, 1800 / speed)
    return () => clearTimeout(timer)
  }, [playing, index, choices, speed, isPlayable])
  function pick(i: number) {
    setPlaying(false)
    select(choices[i]?.until ?? '')
  }
  if (!isPlayable && !until) return null

  return (
    <section className="cmd-time-strip" aria-label="Civic Time Machine">
      <div className="geo-time-controls">
        <div className="geo-time-heading">
          <b>Civic Time Machine</b>
          {dates.length > 0 && (
            <small>
              {dates[0]} – {dates[dates.length - 1]}
            </small>
          )}
        </div>
        {isPlayable ? (
          <>
            <div className="geo-play-row">
              <button
                type="button"
                aria-label="Periode sebelumnya"
                disabled={index === -1}
                onClick={() => pick(index - 1)}
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                className="cmd-play-btn"
                aria-label={playing ? 'Jeda waktu' : 'Putar waktu'}
                onClick={() => {
                  if (!playing && (index === -1 || index === choices.length - 1)) select(choices[0].until)
                  setPlaying(!playing)
                }}
              >
                {playing ? <Pause size={13} /> : <Play size={13} />}
              </button>
              <button
                type="button"
                aria-label="Periode berikutnya"
                disabled={index === choices.length - 1}
                onClick={() => pick(index + 1)}
              >
                <ChevronRight size={15} />
              </button>
              <input
                type="range"
                aria-label="Batas waktu peta"
                aria-valuetext={until || 'Seluruh periode'}
                min={0}
                max={choices.length}
                value={index + 1}
                onChange={(e) => pick(Number(e.target.value) - 1)}
              />
              <select
                aria-label="Kecepatan waktu"
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
              >
                {[0.5, 1, 2].map((v) => (
                  <option key={v} value={v}>
                    {v}×
                  </option>
                ))}
              </select>
            </div>
            <div className="cmd-time-cards">
              {[{ label: 'Semua periode', count: rows.length, until: '' }, ...choices].map((b, i) => (
                <button
                  key={b.until}
                  type="button"
                  aria-pressed={until === b.until}
                  className={'cmd-time-card ' + (until === b.until ? 'active' : '')}
                  onClick={() => pick(i - 1)}
                >
                  <strong>{b.label}</strong>
                  <span>{b.count} aspirasi</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <p>Perlu dua tanggal berbeda untuk pemutaran. {rows.length} aspirasi dalam pilihan.</p>
        )}
        {until && (
          <small className="geo-cutoff">
            Kiriman hingga {until}. Tahap layanan mengikuti keadaan terakhir.{' '}
            <button onClick={() => pick(-1)}>Hapus batas waktu</button>
          </small>
        )}
        {dates.length < rows.length && (
          <small>{rows.length - dates.length} kiriman tanpa tanggal dikecualikan dari snapshot.</small>
        )}
      </div>
    </section>
  )
}
