import { useEffect, useState } from 'react'

interface PublicRow {
  id: string
  judul: string
  wilayah: string
  status_publikasi: 'disetujui'
}

async function readPublicRows(signal: AbortSignal): Promise<PublicRow[]> {
  const url = new URL('/rest/v1/aspirasi_uji', import.meta.env.VITE_ASPIRASI_UJI_URL)
  const key = import.meta.env.VITE_ASPIRASI_UJI_PUBLISHABLE_KEY
  if (!key?.startsWith('sb_publishable_') || url.protocol !== 'https:') throw Error('Konfigurasi tidak valid')
  url.search = new URLSearchParams({
    select: 'id,judul,wilayah,status_publikasi',
    status_publikasi: 'eq.disetujui',
    order: 'judul.asc,id.asc',
    limit: '50',
  }).toString()
  const response = await fetch(url, { headers: { apikey: key }, signal, redirect: 'error', credentials: 'omit' })
  if (!response.ok) throw Error('Pembacaan gagal')
  const rows = await response.json()
  if (!Array.isArray(rows) || !rows.every(row => row && typeof row.id === 'string' &&
    typeof row.judul === 'string' && typeof row.wilayah === 'string' && row.status_publikasi === 'disetujui')) {
    throw Error('Format hasil tidak sesuai')
  }
  return rows
}

export default function PublicDatabase() {
  const [attempt, setAttempt] = useState(0)
  const [rows, setRows] = useState<PublicRow[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const timeout = window.setTimeout(() => controller.abort(), 15000)
    readPublicRows(controller.signal).then(data => {
      if (active) { setRows(data); setStatus('ready') }
    }).catch(() => { if (active) setStatus('error') }).finally(() => window.clearTimeout(timeout))
    return () => { active = false; controller.abort(); window.clearTimeout(timeout) }
  }, [attempt])
  return <section className="panel stack">
    <div><h2>Aspirasi publik dari Supabase</h2><p className="muted">Data uji dari tabel aspirasi_uji · Maksimal 50 aspirasi yang disetujui.</p></div>
    {status === 'loading' && <p role="status">Memuat aspirasi…</p>}
    {status === 'error' && <p role="alert">Data belum dapat dibaca. Periksa koneksi dan konfigurasi Supabase, lalu coba lagi.</p>}
    {status === 'ready' && (rows.length ? <ul className="stack">{rows.map(row =>
      <li key={row.id}><h3>{row.judul}</h3><span>{row.wilayah} · Disetujui</span></li>)}</ul> :
      <p>Belum ada aspirasi yang disetujui untuk publikasi.</p>)}
    <button className="btn" disabled={status === 'loading'} onClick={() => { setStatus('loading'); setAttempt(n => n + 1) }}>
      {status === 'error' ? 'Coba lagi' : 'Muat ulang data'}
    </button>
  </section>
}
