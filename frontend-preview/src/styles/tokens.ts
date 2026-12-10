/* AspirasiLens V4 presentation tokens */

/**
 * Restrained category palette (used only when differentiating categories on maps/graphs/tags;
 * single-series bar charts should use PRIMARY_DATA_COLOR or SECONDARY_DATA_COLOR instead).
 */
export const PRIMARY_DATA_COLOR = '#355F97'
export const SECONDARY_DATA_COLOR = '#3868C9'
export const MAP_HIGHLIGHT_COLOR = '#E8B794'
export const MAP_CANVAS_COLOR = '#0C121B'
export const MAP_BORDER_COLOR = '#79C6D0'

export const CATEGORY_COLORS: Record<string, string> = {
  infrastruktur: '#087F8C',
  pendidikan: '#3868C9',
  kesehatan: '#BE123C',
  ekonomi: '#B45309',
  'ekonomi / ketenagakerjaan': '#B45309',
  'ekonomi & ketenagakerjaan': '#B45309',
  lingkungan: '#15803D',
  'pelayanan publik': '#0E7490',
  'perlindungan sosial': '#6D28D9',
  'sosial / perlindungan': '#6D28D9',
  'sosial & perlindungan': '#6D28D9',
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

export type StageVisual = {
  fg: string
  bg: string
  border: string
  tone: 'received' | 'forwarded' | 'responded' | 'progress' | 'resolved' | 'rejected'
}

export const STAGE_COLORS: Record<string, string> = {
  Diterima: '#64748B',
  Dianalisis: '#64748B',
  'Dalam peninjauan': '#A16207',
  Diteruskan: '#A16207',
  Ditanggapi: '#1D4ED8',
  Ditindaklanjuti: '#0E7490',
  Diselesaikan: '#15803D',
  Ditolak: '#B91C1C',
}

export function getStageVisual(stage: string): StageVisual {
  const v = stage.trim().toLowerCase()
  if (v === 'diselesaikan' || v === 'disetujui' || v === 'publik') {
    return { fg: '#15803D', bg: '#DCFCE7', border: '#BBF7D0', tone: 'resolved' }
  }
  if (v === 'ditindaklanjuti') {
    return { fg: '#0E7490', bg: '#CFFAFE', border: '#A5F3FC', tone: 'progress' }
  }
  if (v === 'ditanggapi') {
    return { fg: '#1D4ED8', bg: '#DBEAFE', border: '#BFDBFE', tone: 'responded' }
  }
  if (v === 'diteruskan' || v === 'menunggu' || v === 'dalam peninjauan' || v === 'revisi') {
    return { fg: '#A16207', bg: '#FEF3C7', border: '#FDE68A', tone: 'forwarded' }
  }
  if (v === 'ditolak' || v === 'eskalasi' || v === 'gagal') {
    return { fg: '#B91C1C', bg: '#FEE2E2', border: '#FECACA', tone: 'rejected' }
  }
  return { fg: '#475569', bg: '#F1F5F9', border: '#E2E8F0', tone: 'received' }
}

export const STAGE_ORDER = ['Diterima', 'Diteruskan', 'Ditanggapi', 'Ditindaklanjuti', 'Diselesaikan'] as const
