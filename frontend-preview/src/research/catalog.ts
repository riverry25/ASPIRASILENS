export type Program = {
  id: string
  title: string
  category: string
  region: string
  description: string
  objective: string
  unit: string
  target: number
  realized: number
  previous: number
  period: string
  status: string
  response: string
  followUp: string
}
export const programs: Program[] = [
  {
    id: 'jalur-rimbun',
    title: 'Jalur Rimbun',
    category: 'Infrastruktur',
    region: 'Bandung',
    description: 'Perbaikan jalur pejalan kaki di sekitar halte dan sekolah.',
    objective: 'Membuka akses jalan kaki yang rata, bersambung, dan mudah digunakan.',
    target: 12,
    realized: 8,
    previous: 5,
    unit: 'ruas',
    period: 'Semester II 2026',
    status: 'Berjalan',
    response: 'Tim wilayah menjadwalkan pemeriksaan permukaan pada ruas yang baru ditata.',
    followUp: 'Pemeriksaan empat ruas tersisa.',
  },
  {
    id: 'pilah-kampung',
    title: 'Pilah Kampung',
    category: 'Lingkungan',
    region: 'Semarang',
    description: 'Penyediaan titik pemilahan sampah lingkungan.',
    objective: 'Mendekatkan tempat pemilahan ke permukiman.',
    target: 20,
    realized: 14,
    previous: 9,
    unit: 'titik',
    period: 'Semester II 2026',
    status: 'Berjalan',
    response: 'Tim simulasi sedang mencocokkan lokasi dengan catatan warga.',
    followUp: 'Konfirmasi akses pada enam lokasi.',
  },
  {
    id: 'ruang-baca',
    title: 'Ruang Baca Bersama',
    category: 'Pendidikan',
    region: 'Yogyakarta',
    description: 'Penataan sudut baca bersama untuk pembaca usia sekolah.',
    objective: 'Menyediakan sudut baca dengan koleksi dan jadwal pelayanan.',
    target: 6,
    realized: 6,
    previous: 4,
    unit: 'ruang',
    period: 'Semester I 2026',
    status: 'Selesai',
    response: 'Seluruh ruang masuk daftar pemeliharaan berkala.',
    followUp: 'Pemantauan penggunaan ruang.',
  },
  {
    id: 'sehat-keliling',
    title: 'Layanan Sehat Keliling',
    category: 'Kesehatan',
    region: 'Makassar',
    description: 'Penyusunan jadwal kunjungan kesehatan di lingkungan permukiman.',
    objective: 'Memperluas jangkauan kunjungan layanan dasar.',
    target: 16,
    realized: 6,
    previous: 3,
    unit: 'kunjungan',
    period: 'Semester II 2026',
    status: 'Berjalan',
    response: 'Jadwal putaran berikutnya sedang ditinjau.',
    followUp: 'Publikasi jadwal kunjungan.',
  },
  {
    id: 'loket-dekat',
    title: 'Loket Dekat Warga',
    category: 'Pelayanan publik',
    region: 'Medan',
    description: 'Persiapan loket informasi layanan lingkungan.',
    objective: 'Memudahkan akses informasi persyaratan layanan.',
    target: 5,
    realized: 0,
    previous: 0,
    unit: 'loket',
    period: 'Semester II 2026',
    status: 'Persiapan',
    response: 'Lokasi masih dalam pemeriksaan kelayakan.',
    followUp: 'Pemetaan titik layanan.',
  },
  {
    id: 'pasar-tumbuh',
    title: 'Pasar Tumbuh',
    category: 'Ekonomi',
    region: 'Surabaya',
    description: 'Sesi pendampingan pencatatan usaha untuk pelaku pasar.',
    objective: 'Menyediakan pelatihan yang dapat diikuti pedagang pasar.',
    target: 8,
    realized: 8,
    previous: 6,
    unit: 'sesi',
    period: 'Semester I 2026',
    status: 'Selesai',
    response: 'Ringkasan kegiatan telah dihimpun pada berkas demonstrasi.',
    followUp: 'Evaluasi kebutuhan materi lanjutan.',
  },
]
export const periodDates = (p: Program) =>
  p.period === 'Semester I 2026' ? ['10 Januari', '12 April', '28 Juni'] : ['10 Juli', '12 Oktober', '6 Desember']
export type Evidence = { source: string; date: string; quote: string; scope: string }
export type FactCase = {
  id: string
  title: string
  claim: string
  verdict: string
  reason: string
  evidence: Evidence[]
}
const logRuas: Evidence = {
  source: 'Register ruas · lampiran A',
  date: '6 Desember 2026',
  quote: 'Delapan dari dua belas ruas masuk daftar pekerjaan tuntas.',
  scope: 'Jumlah ruas di register akhir periode.',
}
const fieldRuas: Evidence = {
  source: 'Catatan inspeksi · sampel B',
  date: '4 Desember 2026',
  quote: 'Tim pemeriksa mengunjungi tiga dari delapan ruas yang dicatat selesai.',
  scope: 'Pemeriksaan sampel mencakup tiga ruas.',
}
const library: Evidence = {
  source: 'Berita acara ruang · lampiran C',
  date: '28 Juni 2026',
  quote: 'Enam ruang baca telah diserahterimakan.',
  scope: 'Ketersediaan ruang pada akhir semester pertama.',
}
export const factCases: FactCase[] = [
  {
    id: 'ruas',
    title: 'Realisasi jalur pejalan kaki',
    claim: 'Delapan ruas Jalur Rimbun tercatat selesai pada semester kedua.',
    verdict: 'Didukung bukti',
    reason:
      'Jumlah dan periode pada klaim sesuai dengan register sintesis. Catatan lapangan memberi konteks tentang luas pemeriksaan.',
    evidence: [logRuas, fieldRuas],
  },
  {
    id: 'seluruh-ruas',
    title: 'Cakupan perbaikan jalur',
    claim: 'Seluruh dua belas ruas Jalur Rimbun telah selesai.',
    verdict: 'Bertentangan dengan bukti',
    reason: 'Register mencatat delapan ruas selesai dari target dua belas pada periode yang sama.',
    evidence: [logRuas, fieldRuas],
  },
  {
    id: 'ruang',
    title: 'Ruang baca dan jam layanan',
    claim: 'Enam ruang baca tersedia dan semuanya buka setiap malam.',
    verdict: 'Bukti sebagian',
    reason: 'Jumlah ruang tercantum di berita acara. Jadwal malam masing-masing ruang belum tercatat.',
    evidence: [
      library,
      {
        source: 'Daftar perlengkapan · lampiran D',
        date: '20 Juni 2026',
        quote: 'Rak dan meja telah ditempatkan di ruang baca.',
        scope: 'Inventaris peralatan tanpa jadwal layanan.',
      },
    ],
  },
  {
    id: 'kunjungan',
    title: 'Dampak kunjungan kesehatan',
    claim: 'Semua warga kini mendapat kunjungan layanan kesehatan setiap pekan.',
    verdict: 'Belum cukup bukti',
    reason:
      'Daftar yang tersedia berisi jumlah kegiatan. Cakupan seluruh warga dan frekuensi individual belum dapat ditentukan.',
    evidence: [
      {
        source: 'Rekap kunjungan · lampiran E',
        date: '6 Desember 2026',
        quote: 'Enam kunjungan layanan telah dicatat semester ini.',
        scope: 'Unit pengukuran berupa kunjungan layanan.',
      },
    ],
  },
]
export type Article = {
  id: string
  title: string
  category: string
  summary: string
  date: string
  minutes: number
  art: 'street' | 'book' | 'map'
  paragraphs: string[]
  reference: string
  href: string
}
export const articles: Article[] = [
  {
    id: 'jalur-warga',
    title: 'Membaca kota dari jalur pejalan kaki',
    category: 'Informasi program',
    summary:
      'Satu ruas yang diperbaiki menyimpan dua cerita. Catatan pekerjaan menunjukkan capaiannya, sementara aspirasi warga membantu membaca pengalaman sehari-hari.',
    date: '8 Desember 2026',
    minutes: 2,
    art: 'street',
    reference: 'Register simulasi Jalur Rimbun',
    href: '/demo/program?id=jalur-rimbun',
    paragraphs: [
      'Pada program contoh Jalur Rimbun, tim wilayah menargetkan perbaikan dua belas ruas. Register semester kedua mencatat delapan ruas selesai. Satuan ruas memudahkan pembaca membandingkan target dan realisasi dalam periode yang sama.',
      'Pengalaman warga menambah konteks. Permukaan yang sudah diperbaiki tetap perlu dilihat bersama akses menuju halte, penyeberangan, dan sekolah. Komentar yang masuk dapat membantu merumuskan pertanyaan untuk pemeriksaan lapangan.',
      'Buka rincian program untuk membandingkan catatan capaian, persepsi masyarakat, dan batas pemeriksaan pada skenario ini.',
    ],
  },
  {
    id: 'aspirasi-jelas',
    title: 'Tiga unsur dalam aspirasi yang mudah ditindaklanjuti',
    category: 'Edukasi',
    summary: 'Lokasi, pengamatan, dan usulan membantu pembaca memahami masalah yang sama.',
    date: '7 Desember 2026',
    minutes: 2,
    art: 'book',
    reference: 'Panduan alur aspirasi',
    href: '/demo/transparansi',
    paragraphs: [
      'Mulailah dengan wilayah umum. Sebutkan fasilitas atau layanan yang dimaksud tanpa menyertakan alamat rumah atau identitas seseorang.',
      'Pisahkan hal yang terlihat dari dugaan penyebab. Tuliskan dampaknya pada kegiatan sehari-hari dan usulan perbaikan yang konkret.',
      'Sebelum mengirim contoh, periksa kembali informasi pribadi. Nomor pelacakan muncul setelah pengiriman simulasi selesai.',
    ],
  },
  {
    id: 'peta-kebutuhan',
    title: 'Apa yang dapat dibaca dari peta kebutuhan?',
    category: 'Edukasi',
    summary: 'Sebaran aspirasi membantu mencari pola dan mengenali wilayah yang kurang terdengar.',
    date: '6 Desember 2026',
    minutes: 2,
    art: 'map',
    reference: 'Analisis kebutuhan pada data preview',
    href: '/demo/kebutuhan',
    paragraphs: [
      'Peta mengelompokkan laporan menurut wilayah yang disebutkan. Banyaknya laporan dipengaruhi oleh siapa yang menggunakan platform.',
      'Wilayah dengan sedikit laporan tetap dapat memiliki kebutuhan besar. Bandingkan periode, kategori, dan cakupan sumber sebelum menafsirkan perbedaan.',
    ],
  },
  {
    id: 'tinjau-konten',
    title: 'Bagaimana keputusan moderasi dicatat?',
    category: 'Kebijakan',
    summary: 'Alasan keputusan memudahkan peninjauan dan koreksi terhadap isi aspirasi.',
    date: '4 Desember 2026',
    minutes: 1,
    art: 'book',
    reference: 'Kebijakan moderasi preview',
    href: '/demo/transparansi',
    paragraphs: [
      'Dalam simulasi, moderator memeriksa risiko privasi dan kesesuaian konten. Alasan keputusan menyertai tindakan yang membutuhkan penjelasan.',
      'Kritik terhadap layanan tetap merupakan bentuk partisipasi yang sah. Status publikasi dan penyelesaian layanan memiliki riwayat tersendiri.',
    ],
  },
  {
    id: 'titik-pilah',
    title: 'Mengikuti pertambahan titik pemilahan',
    category: 'Informasi program',
    summary: 'Membandingkan lokasi yang direncanakan dengan catatan pelaksanaan.',
    date: '2 Desember 2026',
    minutes: 1,
    art: 'map',
    reference: 'Ringkasan program Pilah Kampung',
    href: '/demo/program?id=pilah-kampung',
    paragraphs: [
      'Program Pilah Kampung menggunakan titik pemilahan sebagai satuan capaian. Setiap titik dihitung sekali dalam periode contoh.',
      'Capaian fisik memberi gambaran pelaksanaan. Data tentang pemakaian titik dan pengangkutan sampah masih dibutuhkan untuk menilai manfaatnya.',
    ],
  },
]
export const checkClaim = (value: string) =>
  factCases.find((c) => c.claim.toLocaleLowerCase('id') === value.trim().toLocaleLowerCase('id'))
export function filterPrograms(
  query: string,
  filters: Partial<Record<'region' | 'category' | 'period' | 'status', string>>,
) {
  return programs.filter(
    (p) =>
      [p.title, p.description].join(' ').toLocaleLowerCase('id').includes(query.trim().toLocaleLowerCase('id')) &&
      Object.entries(filters).every(([key, value]) => !value || p[key as keyof Program] === value),
  )
}
export function filterArticles(query: string, category: string, savedOnly: boolean, saved: string[]) {
  return articles.filter(
    (a) =>
      (!savedOnly || saved.includes(a.id)) &&
      (!category || a.category === category) &&
      (a.title + ' ' + a.summary).toLocaleLowerCase('id').includes(query.trim().toLocaleLowerCase('id')),
  )
}
