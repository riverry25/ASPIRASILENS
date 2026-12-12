import { useEffect, useState } from 'react'
import { message, rpc, type Row } from './api'
import { readCollection } from './readCollection'

export function useRead<T>(name: string | null, args: Record<string, unknown>, version: number, collection = false) {
  const [result, setResult] = useState<{ data?: T; error?: string }>({})
  const key = JSON.stringify(args)
  useEffect(() => {
    let active = true
    setResult({})
    if (!name) return
    const pending = collection
      ? (readCollection(name, JSON.parse(key), () => active) as Promise<T>)
      : rpc<T>(name, JSON.parse(key))
    pending
      .then((data) => {
        if (active) setResult({ data })
      })
      .catch((err) => {
        if (active) setResult({ error: message(err) })
      })
    return () => {
      active = false
    }
  }, [name, key, version, collection])
  return result
}

export function useAllPublic(version: number) {
  return useRead<Row[]>('al_list', { p_scope: 'publik' }, version, true)
}

