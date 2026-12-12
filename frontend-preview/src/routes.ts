export const canonicalPaths = {
  dashboard: '/dashboard',
  publik: '/aspirasi',
  baru: '/aspirasi/baru',
  saya: '/aspirasi/saya',
  notifikasi: '/notifikasi',
  kebutuhan: '/kebutuhan',
  program: '/program',
  artikel: '/informasi',
  transparansi: '/transparansi',
  moderasi: '/moderasi',
  instansi: '/instansi',
  akun: '/akun',
  factcheck: '/factcheck',
  assistant: '/assistant',
} as const

export type Scope = keyof typeof canonicalPaths
