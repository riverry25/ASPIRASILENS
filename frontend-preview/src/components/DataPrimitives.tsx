import type { ReactNode } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  CircleDot,
  Forward,
  Inbox,
  MessageSquare,
  Radio,
  Wrench,
  XCircle,
} from 'lucide-react'
import { getStageVisual } from '../styles/tokens'

/**
 * Semantic status badge combining accessible icon + text + exact V3 semantic color pair.
 * Never relies on color alone.
 */
export function StatusBadge({ value }: { value: string }) {
  const visual = getStageVisual(value)
  const v = value.trim().toLowerCase()
  const Icon =
    v === 'diselesaikan' || v === 'disetujui' || v === 'publik'
      ? CheckCircle2
      : v === 'ditindaklanjuti'
        ? Wrench
        : v === 'ditanggapi'
          ? MessageSquare
          : v === 'diteruskan' || v === 'menunggu' || v === 'dalam peninjauan' || v === 'revisi'
            ? Forward
            : v === 'ditolak' || v === 'eskalasi'
              ? XCircle
              : CircleDot

  const label = value ? value.charAt(0).toUpperCase() + value.slice(1) : value

  return (
    <span
      className="v3-status-badge"
      data-tone={visual.tone}
      style={{
        color: visual.fg,
        backgroundColor: visual.bg,
        borderColor: visual.border,
      }}
    >
      <Icon size={12} aria-hidden="true" />
      <span>{label}</span>
    </span>
  )
}

/**
 * Standard OWID / ONS-inspired chart container with title, context, source, sample count,
 * unit, and collapsible accessible data table.
 */
export function ChartFrame({
  kicker,
  title,
  subtitle,
  source,
  sampleLabel,
  unit,
  badge,
  tableHeaders,
  tableRows,
  children,
}: {
  kicker?: string
  title: string
  subtitle?: string
  source: string
  sampleLabel?: string
  unit?: string
  badge?: ReactNode
  tableHeaders?: [string, ...string[]]
  tableRows?: Array<Array<string | number>>
  children: ReactNode
}) {
  return (
    <article className="v3-chart-frame">
      <div className="v3-chart-head">
        <div>
          {kicker && <span className="eyebrow-tag">{kicker}</span>}
          <h3>{title}</h3>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {badge}
      </div>

      {children}

      <div className="v3-chart-meta">
        <span>
          Sumber: {source}
          {sampleLabel ? ` · ${sampleLabel}` : ''}
          {unit ? ` · Satuan: ${unit}` : ''}
        </span>
      </div>

      {tableHeaders && tableRows && tableRows.length > 0 && (
        <div className="v3-chart-table">
          <details>
            <summary>Lihat tabel data</summary>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {tableHeaders.map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((row, idx) => (
                    <tr key={idx}>
                      {row.map((cell, ci) => (
                        <td key={ci} style={typeof cell === 'number' ? { fontVariantNumeric: 'tabular-nums' } : undefined}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      )}
    </article>
  )
}

/**
 * Calm, honest empty state with high-contrast actions (never white-on-white).
 */
export function CalmEmptyState({
  icon,
  title,
  description,
  actions,
}: {
  icon?: ReactNode
  title: string
  description: string
  actions?: ReactNode
}) {
  return (
    <section className="v3-empty-calm" role="status">
      <span className="v3-empty-icon" aria-hidden="true">
        {icon ?? <Inbox size={20} />}
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {actions && <div className="row" style={{ justifyContent: 'center', marginTop: 4 }}>{actions}</div>}
    </section>
  )
}

/**
 * Calm mode pill distinguishing live public data from demo simulations without technical backend jargon.
 */
export function DataModePill({ mode }: { mode: 'live' | 'demo' }) {
  if (mode === 'demo') {
    return (
      <span className="preview-pill" title="Menampilkan data simulasi lokal">
        <AlertCircle size={13} aria-hidden="true" />
        Mode Simulasi
      </span>
    )
  }
  return (
    <span className="live-pill" title="Menampilkan data publik yang tersimpan di ruang terhubung">
      <Radio size={12} aria-hidden="true" />
      <span>Data Publik Langsung</span>
    </span>
  )
}
