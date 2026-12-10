import type { CSSProperties } from 'react'
import { getCategoryColor } from '../styles/tokens'
export function DistributionPlot({
  rows,
  category = false,
  choose,
  value
}: {
  rows: { name: string; count: number }[]
  category?: boolean
  choose?: (choice: string) => void
  value?: string
}) {
  const max = Math.max(1, ...rows.map((r) => r.count))
  return (
    <div className="op-distribution">
      {rows.map((row) => {
        const content = (
          <>
            <span>{row.name}</span>
            <b>{row.count}</b>
            <i
              aria-hidden="true"
              style={
                {
                  '--fill': (row.count / max) * 100 + '%',
                  '--tone': category ? getCategoryColor(row.name) : 'var(--action)'
                } as CSSProperties
              }
            />
          </>
        )
        return choose ? (
          <button type="button" key={row.name} aria-pressed={value === row.name} onClick={() => choose(row.name)}>
            {content}
          </button>
        ) : (
          <div key={row.name}>{content}</div>
        )
      })}
    </div>
  )
}

export function TokenView({ step, result }: { step: number; result: { label: string; value: string }[] }) {
  const output = result[step].value
  if (step < 2 || step > 5) return <output key={step}>{output}</output>
  const tokens = output.includes(' · ') ? output.split(' · ') : output.split(' ')
  const original = result[step - 1].value.split(/ · |\s+/).filter(Boolean)
  return (
    <div key={step} className="op-token-view">
      <output>
        {tokens.map((token, i) => (
          <span key={i} className={original.includes(token) ? '' : 'changed'}>
            {token}{' '}
          </span>
        ))}
      </output>
      {step === 3 && <small>Tanda garis bawah menunjukkan token baru pada tahap normalisasi.</small>}
    </div>
  )
}
