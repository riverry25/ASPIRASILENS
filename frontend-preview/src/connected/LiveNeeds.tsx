import { useMemo, useState } from 'react'
import { Inbox, RefreshCw } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useAllPublic } from './LiveData'
import { IndonesiaMap3D } from './IndonesiaMap3D'

export function LiveNeeds() {
  const [version, setVersion] = useState(0)
  const [selectedRegion, setSelectedRegion] = useState('')
  const { data, error } = useAllPublic(version)
  const refresh = () => setVersion((v) => v + 1)

  const filtered = useMemo(() => {
    if (!data) return []
    if (!selectedRegion) return data
    const q = selectedRegion.toLowerCase()
    return data.filter((r) => r.region.trim().toLowerCase() === q)
  }, [data, selectedRegion])

  const categoryRank = useMemo(() => {
    const map = new Map<string, number>()
    for (const r of filtered) {
      map.set(r.category, (map.get(r.category) ?? 0) + 1)
    }
    return Array.from(map.entries())
      .map(([name, jumlah]) => ({ name, jumlah }))
      .sort((a, b) => b.jumlah - a.jumlah)
  }, [filtered])

  if (error) {
    return (
      <section className="panel stack">
        <p role="alert">{error}</p>
        <button className="btn" onClick={refresh}>
          <RefreshCw size={15} /> Muat ulang
        </button>
      </section>
    )
  }

  if (!data) {
    return (
      <section className="panel stack" role="status">
        <div className="skel-line" style={{ width: '45%' }} />
        <div className="skel-line" style={{ width: '80%' }} />
        <p className="muted">Memuat analisis kebutuhan dari Supabase…</p>
      </section>
    )
  }

  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <p className="muted">
          Menampilkan agregat dari <strong>{filtered.length}</strong> aspirasi publik
          {selectedRegion ? ` di wilayah ${selectedRegion}` : ' di seluruh wilayah'}.
        </p>
        <button className="btn" onClick={refresh}>
          <RefreshCw size={15} /> Muat ulang
        </button>
      </div>

      <IndonesiaMap3D items={data} selectedRegion={selectedRegion} onSelectRegion={setSelectedRegion} />

      {!filtered.length ? (
        <section className="panel stack">
          <div className="row" style={{ alignItems: 'center', gap: 10 }}>
            <Inbox size={20} />
            <strong>Belum ada aspirasi publik pada filter wilayah ini.</strong>
          </div>
        </section>
      ) : (
        <section className="dash-split">
          <article className="panel stack">
            <div>
              <span className="eyebrow-tag">DISTRIBUSI KEBUTUHAN</span>
              <h3>Kategori Paling Banyak Dilaporkan</h3>
            </div>
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryRank} layout="vertical" margin={{ top: 6, right: 28, left: 20, bottom: 6 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#dce3e5" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 12, fill: '#101f30' }} />
                  <Tooltip
                    formatter={(val) => [`${val} laporan`, 'Jumlah']}
                    contentStyle={{ borderRadius: 10, borderColor: '#cbd5e1', fontSize: 13 }}
                  />
                  <Bar dataKey="jumlah" fill="#0d9488" radius={[0, 6, 6, 0]} maxBarSize={26}>
                    <LabelList dataKey="jumlah" position="right" style={{ fontSize: 12, fill: '#101f30', fontWeight: 600 }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </article>

          <article className="panel stack">
            <div>
              <span className="eyebrow-tag">PERINGKAT KATEGORI</span>
              <h3>Ringkasan Prioritas</h3>
            </div>
            <div className="exec-table">
              {categoryRank.map((c) => {
                const pct = Math.round((c.jumlah / filtered.length) * 100)
                return (
                  <div key={c.name} className="exec-row">
                    <div>
                      <strong>{c.name}</strong>
                      <div className="prog-track" style={{ marginTop: 6 }}>
                        <div className="prog-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <div className="exec-num">
                      <strong>{c.jumlah}</strong>
                      <span>{pct}%</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </article>
        </section>
      )}
    </div>
  )
}
