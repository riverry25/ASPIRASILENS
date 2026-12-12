import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { simulationHref, type Reference } from './simulation'

export default function SimulationReference({ reference, embedded, className, children }: {
  reference: Reference
  embedded: boolean
  className?: string
  children: ReactNode
}) {
  const href = simulationHref(reference, embedded)
  return href ? <Link className={className} to={href}>{children}</Link>
    : <span className={className}>{children} · contoh simulasi</span>
}
