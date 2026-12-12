import { createContext, useContext, useState, useCallback, useEffect, type Dispatch, type SetStateAction, type ReactNode } from 'react'
import { seedAspirations, type Aspiration } from './community/data'
export const roles = ['Pengunjung', 'Masyarakat', 'Instansi', 'Moderator', 'Administrator'] as const
export type Role = (typeof roles)[number]
type Setter<T> = Dispatch<SetStateAction<T>>
export type Memory = Record<string, unknown>
export type MemoryStore = { memory: Memory; setMemory: Setter<Memory> }
export type Scenario = 'Normal' | 'Memuat' | 'Kosong' | 'Gagal' | 'Berhasil'
interface PreviewState {
  items: Aspiration[]
  setItems: Setter<Aspiration[]>
  role: Role
  setRole: Setter<Role>
  logs: string[]
  log: (message: string) => void
  compact: boolean
  setCompact: Setter<boolean>
  memory: Memory
  setMemory: Setter<Memory>
  session: Memory
  setSession: Setter<Memory>
  scenario: Scenario
  setScenario: Setter<Scenario>
  reset: () => void
  notify: (message: string) => void
}
const Context = createContext<PreviewState | null>(null)
export function usePreview() {
  const value = useContext(Context)
  if (!value) throw Error('Provider preview diperlukan')
  return value
}
export function useMemory<T>(key: string, initial: T): [T, Setter<T>] {
  return storedValue(usePreview(), key, initial)
}
export function storedValue<T>({ memory, setMemory }: MemoryStore, key: string, initial: T): [T, Setter<T>] {
  function update(action: SetStateAction<T>) {
    setMemory((old) => {
      const previous = Object.hasOwn(old, key) ? (old[key] as T) : initial
      return { ...old, [key]: typeof action === 'function' ? (action as (value: T) => T)(previous) : action }
    })
  }
  return [Object.hasOwn(memory, key) ? (memory[key] as T) : initial, update]
}
export function PreviewProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState(seedAspirations),
    [role, setRole] = useState<Role>('Pengunjung'),
    [logs, setLogs] = useState<string[]>([]),
    [compact, setCompact] = useState(false)
  const [memory, setMemory] = useState<Memory>({}),
    [scenario, setScenario] = useState<Scenario>('Normal'),
    [epoch, setEpoch] = useState(0),
    [toast, setToast] = useState<{ message: string } | null>(null)
  const notify = useCallback((message: string) => setToast({ message }), [])
  const log = useCallback((message: string) => setLogs((old) => [message, ...old]), [])
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => setToast(null), 3700)
      return () => clearTimeout(id)
    }
  }, [toast])
  function reset() {
    setItems(seedAspirations())
    setLogs([])
    setRole('Pengunjung')
    setCompact(false)
    setMemory({})
    setScenario('Normal')
    setEpoch((e) => e + 1)
    notify('Data preview kembali ke kondisi awal.')
  }
  return (
    <Context.Provider
      value={{
        items,
        setItems,
        role,
        setRole,
        logs,
        log,
        compact,
        setCompact,
        memory,
        setMemory,
        session: memory,
        setSession: setMemory,
        scenario,
        setScenario,
        reset,
        notify,
      }}
    >
      <div key={epoch}>{children}</div>
      <div aria-live="polite" className="toast-region">
        {toast && <div className="toast">{toast.message}</div>}
      </div>
    </Context.Provider>
  )
}
