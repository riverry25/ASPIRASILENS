import { canonicalPaths, type Scope } from '../routes'
import type { MemoryStore } from '../state'

export type SimulationProps = { store: MemoryStore; embedded?: boolean }
export type Reference = { title: string; scope: Scope; exampleId?: string }

export function simulationHref({ scope, exampleId }: Reference, embedded: boolean) {
  const path = canonicalPaths[scope]
  if (embedded) return exampleId ? undefined : path
  return '/demo' + path + (exampleId ? '?id=' + encodeURIComponent(exampleId) : '')
}
