/* AspirasiLens Design System V3.0 — Precision Civic Intelligence Semantic Tokens */

export const CATEGORY_COLORS: Record<string, string> = {
  infrastruktur: '#2563EB',
  pendidikan: '#4F46E5',
  kesehatan: '#E11D48',
  ekonomi: '#D97706',
  'ekonomi / ketenagakerjaan': '#D97706',
  'ekonomi & ketenagakerjaan': '#D97706',
  lingkungan: '#059669',
  'pelayanan publik': '#0284C7',
  'perlindungan sosial': '#7C3AED',
  'sosial / perlindungan': '#7C3AED',
  'sosial & perlindungan': '#7C3AED',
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
  Ditindaklanjuti: '#0284C7',
  Diselesaikan: '#059669',
}

export const STAGE_ORDER = ['Diterima', 'Diteruskan', 'Ditanggapi', 'Ditindaklanjuti', 'Diselesaikan'] as const
