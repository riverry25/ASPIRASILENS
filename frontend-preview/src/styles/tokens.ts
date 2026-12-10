/* AspirasiLens Design System V2.0 — Centralized Semantic & Category Tokens */

export const CATEGORY_COLORS: Record<string, string> = {
  infrastruktur: '#0D9488',
  pendidikan: '#2563EB',
  kesehatan: '#DB2777',
  ekonomi: '#D97706',
  'ekonomi / ketenagakerjaan': '#D97706',
  'ekonomi & ketenagakerjaan': '#D97706',
  lingkungan: '#16A34A',
  'pelayanan publik': '#7C3AED',
  'perlindungan sosial': '#0891B2',
  'sosial / perlindungan': '#0891B2',
  'sosial & perlindungan': '#0891B2',
  lainnya: '#64748B',
}

export function getCategoryColor(category: string): string {
  const key = category.trim().toLowerCase()
  if (CATEGORY_COLORS[key]) return CATEGORY_COLORS[key]
  for (const [k, color] of Object.entries(CATEGORY_COLORS)) {
    if (key.includes(k) || k.includes(key)) return color
  }
  return '#64748B'
}

export const STAGE_COLORS: Record<string, string> = {
  Diterima: '#64748B',
  Diteruskan: '#D97706',
  Ditanggapi: '#2563EB',
  Ditindaklanjuti: '#0D9488',
  Diselesaikan: '#16A34A',
}

export const STAGE_ORDER = ['Diterima', 'Diteruskan', 'Ditanggapi', 'Ditindaklanjuti', 'Diselesaikan'] as const
