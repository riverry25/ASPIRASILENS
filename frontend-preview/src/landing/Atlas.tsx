import { useState } from 'react'
import { ArrowUpRight, Layers3, LocateFixed, Map, ScanLine, ChevronLeft, ChevronRight, Network } from 'lucide-react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { counts, publicItems } from '../community/data'
import { usePreview } from '../state'
const places = [
  ['Medan', 98.67, 3.6],
  ['Bandung', 107.61, -6.92],
  ['Semarang', 110.42, -6.97],
  ['Yogyakarta', 110.36, -7.8],
  ['Surabaya', 112.75, -7.25],
  ['Makassar', 119.43, -5.15],
] as const
const pipeline = [
  ['Aspirasi', 'Teks warga masuk dengan wilayah dan kategori pilihan.'],
  ['Analisis bahasa', 'Kata penting dan topik dikelompokkan dalam simulasi NLP.'],
  ['Bukti', 'Catatan sumber dapat dibandingkan dengan klaim.'],
  ['Informasi publik', 'Hasil yang lolos peninjauan muncul pada ringkasan publik.'],
]
export default function Atlas() {
  const { items } = usePreview(),
    [selected, select] = useState(1),
    [mode, setMode] = useState(0),
    [stage, setStage] = useState(0)
  const current = places[selected],
    publicData = publicItems(items),
    total = counts(publicData, 'region').find((r) => r.name === current[0])?.value ?? 0
  const choose = (delta: number) => select((i) => (i + delta + places.length) % places.length)
  return (
    <section className="atlas" aria-label="Atlas aspirasi interaktif">
      <div className="atlas-top">
        <div>
          <span className="atlas-symbol">
            <LocateFixed size={17} />
          </span>
          <strong>Atlas aspirasi</strong>
        </div>
        <span className="live-ind">
          <i /> Simulasi
        </span>
      </div>
      {mode === 0 ? (
        <>
          <div className="atlas-map">
            <svg
              className="geo"
              viewBox="0 0 720 440"
              role="img"
              aria-label={'Persebaran enam wilayah contoh. ' + current[0] + ' memiliki ' + total + ' aspirasi publik.'}
            >
              <image href="/atlas.svg" width="720" height="440" />
              <g className="atlas-labels">
                <text x="105" y="179" transform="rotate(40 105 179)">
                  SUMATRA
                </text>
                <text x="287" y="155">
                  KALIMANTAN
                </text>
                <text x="453" y="173">
                  SULAWESI
                </text>
                <text x="255" y="330">
                  JAWA
                </text>
                <text x="646" y="247">
                  PAPUA
                </text>
                <text className="ocean" x="22" y="318">
                  SAMUDRA HINDIA
                </text>
              </g>
              {places.map(([r, lon, lat], i) => {
                const x = (lon - 93) * 14.4,
                  y = (11 - lat) * 14.8 + 30
                return (
                  <g key={r} onClick={() => select(i)} className="map-dot">
                    <circle cx={x} cy={y} r={selected === i ? 17 : 8} fill={selected === i ? '#e5bf73' : '#70ddc1'} fillOpacity=".18" />
                    <circle
                      cx={x}
                      cy={y}
                      r={selected === i ? 8 : 4}
                      fill={selected === i ? '#ffce7c' : '#8ce4cb'}
                      stroke="#123b43"
                      strokeWidth="2"
                    />
                  </g>
                )
              })}
              <path
                d={`M${(current[1] - 93) * 14.4} ${(11 - current[2]) * 14.8 + 30} l19 -27 h45`}
                fill="none"
                stroke="#f3cc86"
                strokeWidth="1.2"
              />
              <text className="pin-label" x={(current[1] - 93) * 14.4 + 20} y={(11 - current[2]) * 14.8 + 30 - 35}>
                {current[0]}
              </text>
            </svg>
            <span className="north">N ↑</span>
          </div>
          <div className="atlas-readout">
            <div>
              <small>WILAYAH TERPILIH</small>
              <strong>
                {current[0]}
                <span>{total} aspirasi publik</span>
              </strong>
            </div>
            <div className="map-arrows">
              <button aria-label="Wilayah sebelumnya" onClick={() => choose(-1)}>
                <ChevronLeft size={16} />
              </button>
              <button aria-label="Wilayah berikutnya" onClick={() => choose(1)}>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="atlas-flow">
          <Network size={32} />
          <small>ALUR INFORMASI</small>
          <motion.div key={stage} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h3>{pipeline[stage][0]}</h3>
            <p>{pipeline[stage][1]}</p>
          </motion.div>
          <div className="flow-steps">
            {pipeline.map(([name], i) => (
              <button key={name} onClick={() => setStage(i)} aria-label={name} aria-pressed={i === stage}>
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="atlas-bottom">
        <div>
          <button aria-pressed={mode === 0} onClick={() => setMode(0)}>
            <Map size={14} /> Peta
          </button>
          <button aria-pressed={mode === 1} onClick={() => setMode(1)}>
            <ScanLine size={14} /> Alur NLP
          </button>
        </div>
        <Link to="/kebutuhan" title="Jelajahi atlas">
          <Layers3 size={15} />
          <span>Jelajahi</span>
          <ArrowUpRight size={14} />
        </Link>
      </div>
    </section>
  )
}
