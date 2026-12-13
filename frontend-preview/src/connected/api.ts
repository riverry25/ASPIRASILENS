import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | undefined
export function database() {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key?.startsWith('sb_publishable_')) throw Error('Konfigurasi Supabase belum lengkap.')
  return (client ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: true } }))
}
export type Account = { role: string; alias: string | null; region: string | null }
export type EventRow = { kind: string; note: string; date: string }
export type Row = {
  id: string
  title: string
  body: string
  region: string
  category: string
  publication: string
  created_at?: string
  stage: string
  history: EventRow[]
}
export type Article = {
  id: string
  title: string
  body: string
  target: number | null
  realized: number | null
  unit: string | null
  period: string | null
}
export function message(error: unknown) {
  if (error && typeof error === 'object' && 'code' in error && error.code === 'PGRST202')
    return 'Fungsi database belum tersedia. Periksa penerapan skrip 001_integrasi.sql di proyek tujuan.'
  return 'Permintaan gagal. Periksa koneksi, hak akses, dan status terbaru sebelum mencoba lagi.'
}
export async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await database().rpc(name, args)
  if (error) throw error
  return data as T
}
