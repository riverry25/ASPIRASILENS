import type { ReactNode } from 'react'
import { Overlay } from '../components/shared'
import { SearchX } from 'lucide-react'

export function Section({ kicker, title, children, action }: { kicker?: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <section className="op-section">
      <div className="op-section-head">
        <div>
          {kicker && <small>{kicker}</small>}
          <h2>{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
export function Tabs<T extends string>({ values, value, onChange }: { values: readonly T[]; value: T; onChange: (next: T) => void }) {
  return (
    <nav aria-label="Bagian halaman" className="op-tabs">
      {values.map((item) => (
        <button type="button" key={item} aria-pressed={item === value} onClick={() => onChange(item)}>
          {item}
        </button>
      ))}
    </nav>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="op-empty">
      <SearchX size={22} />
      <p>{children}</p>
    </div>
  )
}
export function Metric({ name, value, caption }: { name: string; value: string | number; caption: string }) {
  return (
    <div className="op-metric">
      <span>{name}</span>
      <strong>{value}</strong>
      <small>{caption}</small>
    </div>
  )
}
export function Dialog({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <Overlay title={title} open onClose={onClose}>
      <div className="op-workspace">{children}</div>
    </Overlay>
  )
}
export function SummaryTable({ heads, rows }: { heads: string[]; rows: (string | number)[][] }) {
  return (
    <div className="table-wrap op-table">
      <table>
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, c) => (
                <td key={c}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
