import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Edit3, FilePlus2, ShieldCheck, Trash2 } from 'lucide-react'
import { useMemory, usePreview, roles } from '../state'
import { categories, hasPersonalData, institutionRegion, regions } from '../community/data'
import { initialSources, initialCollections, sampleComments, modelRegistry, type ManagedRecord } from './services'
import { Overlay } from '../components/shared'
import { Dialog, Empty, Metric, Section, SummaryTable, Tabs } from './parts'

const panels = ['Direktori', 'Referensi', 'Audit & keamanan'] as const
type Panel = (typeof panels)[number]
const entities = ['Sumber data', 'Koleksi konten', 'Akun kerja'] as const
type Entity = (typeof entities)[number]
const accounts: ManagedRecord[] = roles.map((role, i) => ({
  id: 'USR-0' + (i + 1),
  name: 'Akun demo ' + (i + 1),
  description: role
}))
export default function Admin() {
  const { logs, log, notify, items } = usePreview()
  const [sources, setSources] = useMemory('op:sources', initialSources)
  const [collections, setCollections] = useMemory('op:collections', initialCollections)
  const [users, setUsers] = useMemory('op:users', accounts)
  const [comments] = useMemory('op:comments', sampleComments)
  const [serials, setSerials] = useMemory<Record<string, number>>('op:directory-serials', {})
  const [tab, setTab] = useState<Panel>('Direktori')
  const [entity, setEntity] = useState<Entity>(entities[0])
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<ManagedRecord | null>(null)
  const [removing, setRemoving] = useState<ManagedRecord | null>(null)
  const [detail, setDetail] = useState<ManagedRecord | null>(null)
  const [auditQuery, setAuditQuery] = useState('')
  const audit = logs
    .map((entry, i) => ({ entry, id: logs.length - i }))
    .filter((r) => r.entry.toLowerCase().includes(auditQuery.trim().toLowerCase()))
  const [error, setError] = useState('')
  const [reference, setReference] = useState('Kategori')
  const records = entity === entities[0] ? sources : entity === entities[1] ? collections : users
  const update = entity === entities[0] ? setSources : entity === entities[1] ? setCollections : setUsers
  const filtered = records.filter((row) =>
    (row.name + ' ' + row.id + ' ' + row.description).toLowerCase().includes(query.trim().toLowerCase())
  )
  function save(e: FormEvent) {
    e.preventDefault()
    if (!editing) return
    const name = editing.name.trim(),
      description = editing.description.trim()
    if (name.length < 3 || !description || hasPersonalData(name + ' ' + description)) {
      setError('Isi nama minimal 3 karakter dan keterangan sintetis tanpa data kontak.')
      return
    }
    if (records.some((r) => r.id !== editing.id && r.name.toLowerCase() === name.toLowerCase())) {
      setError('Nama tersebut telah dipakai. Pilih nama lain.')
      return
    }
    const prefix = entity === entities[0] ? 'SRC' : entity === entities[1] ? 'COL' : 'USR'
    const next = Math.max(serials[prefix] ?? 0, ...records.map((r) => Number(r.id.split('-')[1]) || 0)) + 1
    if (!editing.id) setSerials((old) => ({ ...old, [prefix]: next }))
    const item = { id: editing.id || prefix + '-' + String(next).padStart(2, '0'), name, description }
    update((old) => (editing.id ? old.map((r) => (r.id === item.id ? item : r)) : [...old, item]))
    log(entity + ' ' + item.id + ' ' + (editing.id ? 'diubah' : 'ditambahkan'))
    notify('Direktori diperbarui.')
    setEditing(null)
  }
  const refs: Record<string, { heads: string[]; rows: (string | number)[][] }> = {
    Kategori: {
      heads: ['Kategori', 'Aspirasi'],
      rows: categories.map((c) => [c, items.filter((i) => i.category === c).length])
    },
    Wilayah: { heads: ['Wilayah', 'Aspirasi'], rows: regions.map((r) => [r, items.filter((i) => i.region === r).length]) },
    Instansi: {
      heads: ['Instansi fiktif', 'Wilayah', 'Kanal'],
      rows: [['Unit Layanan Demo', institutionRegion, 'Simulasi']]
    },
    Model: { heads: ['Model', 'Pendekatan', 'Status'], rows: modelRegistry.map((r) => [...r]) },
    Role: {
      heads: ['Role', 'Lingkup simulasi'],
      rows: roles.map((r, i) => [
        r,
        [
          'Baca konten publik',
          'Ajukan & pantau aspirasi sendiri',
          'Tanggapi dalam wilayah tugas',
          'Tinjau kelayakan publikasi',
          'Kelola entitas & audit'
        ][i]
      ])
    }
  }
  return (
    <div className="op-workspace">
      <div className="op-metrics">
        <Metric name="Akun direktori" value={users.length} caption="Identitas kerja sintetis" />
        <Metric name="Sumber terdaftar" value={sources.length} caption="Kanal social listening" />
        <Metric name="Aktivitas tercatat" value={logs.length} caption="Perubahan selama sesi" />
      </div>
      <Tabs value={tab} values={panels} onChange={setTab} />
      {tab === 'Direktori' && (
        <Section
          title="Direktori operasional"
          kicker="ADMINISTRASI"
          action={
            <button
              className="btn primary"
              onClick={() => {
                setError('')
                setEditing({ id: '', name: '', description: entity === entities[2] ? 'Masyarakat' : '' })
              }}
            >
              <FilePlus2 size={16} />
              Tambah entitas
            </button>
          }
        >
          <div className="op-filters">
            <label className="field">
              Jenis entitas
              <select
                value={entity}
                onChange={(e) => {
                  setEntity(e.target.value as Entity)
                  setQuery('')
                }}
              >
                {entities.map((e) => (
                  <option key={e}>{e}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Pencarian
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nama atau ID" />
            </label>
          </div>
          {entity === entities[2] && (
            <p>Akun kerja adalah entri direktori. Akses reviewer dipilih melalui kontrol peran preview.</p>
          )}
          {filtered.length ? (
            <div className="table-wrap op-table">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nama</th>
                    <th>{entity === entities[2] ? 'Role' : 'Keterangan'}</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id}>
                      <td>{r.id}</td>
                      <td>
                        <button className="op-text-action" onClick={() => setDetail(r)}>
                          {r.name}
                          <ArrowUpRight size={14} />
                        </button>
                      </td>
                      <td>{r.description}</td>
                      <td>
                        <div className="op-mini-actions">
                          <button
                            className="op-icon"
                            aria-label={'Edit ' + r.name}
                            onClick={() => {
                              setError('')
                              setEditing({ ...r })
                            }}
                          >
                            <Edit3 size={16} />
                          </button>
                          <button className="op-icon" aria-label={'Hapus ' + r.name} onClick={() => setRemoving(r)}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>Tidak ada entitas yang cocok. Coba nama lain atau tambahkan entitas.</Empty>
          )}
        </Section>
      )}
      {tab === 'Referensi' && (
        <Section title="Referensi sistem" kicker="KONTRAK SIMULASI">
          <div className="op-chip-row">
            {Object.keys(refs).map((key) => (
              <button key={key} aria-pressed={reference === key} onClick={() => setReference(key)}>
                {key}
              </button>
            ))}
          </div>
          <SummaryTable {...refs[reference]} />
        </Section>
      )}
      {tab === 'Audit & keamanan' && (
        <div className="op-cols">
          <Section title="Jejak perubahan" kicker="AUDIT LOG">
            <label className="field">
              Cari aktivitas
              <input
                type="search"
                value={auditQuery}
                onChange={(e) => setAuditQuery(e.target.value)}
                placeholder="ID atau jenis tindakan"
              />
            </label>
            {audit.length ? (
              <ol className="op-log">
                {audit.map(({ entry, id }) => (
                  <li key={id}>
                    <small>EVENT {String(id).padStart(3, '0')}</small>
                    {entry}
                  </li>
                ))}
              </ol>
            ) : (
              <Empty>Belum ada aktivitas yang cocok. Perubahan direktori dan tindakan moderasi muncul pada sesi ini.</Empty>
            )}
          </Section>
          <Section title="Lingkungan preview" kicker="KEAMANAN">
            <div className="op-symbol">
              <ShieldCheck />
            </div>
            <dl className="op-definition">
              <dt>Akses</dt>
              <dd>Role simulasi di browser</dd>
              <dt>Penyimpanan</dt>
              <dd>Memori sesi lokal</dd>
              <dt>Koneksi produksi</dt>
              <dd>Tidak dikonfigurasi</dd>
            </dl>
            <Link className="btn" to="/demo/pengaturan">
              Pengaturan sistem
              <ArrowUpRight size={14} />
            </Link>
          </Section>
        </div>
      )}
      {editing && (
        <Dialog title={(editing.id ? 'Edit ' : 'Tambah ') + entity.toLowerCase()} onClose={() => setEditing(null)}>
          <form onSubmit={save}>
            <label className="field">
              Nama sintetis
              <input
                autoFocus
                maxLength={64}
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              />
            </label>
            <label className="field">
              {entity === entities[2] ? 'Role direktori' : 'Keterangan'}
              {entity === entities[2] ? (
                <select
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                >
                  {roles.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              ) : (
                <input
                  maxLength={90}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                />
              )}
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="btn primary">Simpan entitas</button>
          </form>
        </Dialog>
      )}
      {detail && (
        <Overlay open drawer title={detail.name} onClose={() => setDetail(null)}>
          <div className="op-admin-detail">
            <dl className="op-definition">
              <dt>ID direktori</dt>
              <dd>{detail.id}</dd>
              <dt>Jenis entitas</dt>
              <dd>{entity}</dd>
              <dt>Keterangan</dt>
              <dd>{detail.description}</dd>
              {entity === entities[0] && (
                <>
                  <dt>Komentar terkait</dt>
                  <dd>{comments.filter((c) => c.source === detail.id).length}</dd>
                </>
              )}
            </dl>
            <button
              className="btn"
              onClick={() => {
                setError('')
                setEditing({ ...detail })
                setDetail(null)
              }}
            >
              Edit entitas
            </button>
          </div>
        </Overlay>
      )}
      {removing && (
        <Dialog title="Hapus entitas simulasi?" onClose={() => setRemoving(null)}>
          {entity === entities[0] && comments.some((c) => c.source === removing.id) ? (
            <>
              <p>Sumber ini memiliki komentar terkait. Referensi sumber diperlukan untuk menelusuri asal komentar.</p>
              <button className="btn" onClick={() => setRemoving(null)}>
                Kembali ke direktori
              </button>
            </>
          ) : (
            <>
              <p>{removing.name} akan dihapus dari direktori sesi ini.</p>
              <div className="op-chip-row">
                <button className="btn" onClick={() => setRemoving(null)}>
                  Batal
                </button>
                <button
                  className="btn primary"
                  onClick={() => {
                    update((old) => old.filter((r) => r.id !== removing.id))
                    log(entity + ' ' + removing.id + ' dihapus')
                    setRemoving(null)
                    notify('Entitas dihapus dari direktori sesi.')
                  }}
                >
                  Hapus entitas
                </button>
              </div>
            </>
          )}
        </Dialog>
      )}
    </div>
  )
}
