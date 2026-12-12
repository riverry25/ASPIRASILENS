import { publicItems, categoryCounts, type Aspiration } from '../community/data'
import type { Reference } from './simulation'
import { programs } from './catalog'
export const prompts = [
  'Bagaimana cara menyampaikan aspirasi?',
  'Apa kebutuhan masyarakat yang paling banyak dilaporkan?',
  'Jelaskan grafik aspirasi masyarakat.',
  'Bagaimana perkembangan program pemerintah?',
  'Bagaimana cara memeriksa informasi publik?',
  'Bantu saya menyusun aspirasi.',
]
export type Reply = { text: string; ref?: Reference }
export function answer(prompt: string, items: Aspiration[], embedded = false): Reply {
  const question = prompt.trim().toLocaleLowerCase('id').replace(/[?!.]/g, '')
  const intent = prompts.findIndex((q) => q.toLocaleLowerCase('id').replace(/[?!.]/g, '') === question)
  const published = publicItems(items)
  const top = categoryCounts(published).find((c) => c.value > 0)
  switch (intent) {
    case 0:
      return {
        text: embedded ? 'Masuk dengan akun Masyarakat dan buka Sampaikan Aspirasi. Periksa privasi sebelum mengirim. Nomor pelacakan tersedia di Aspirasi Saya.' : 'Gunakan peran Masyarakat dan buka Sampaikan Aspirasi. Isi judul, jenis, wilayah umum, dan deskripsi. Periksa privasi dan ringkasan sebelum mengirim simulasi. Nomor pelacakan tersedia di Aspirasi Saya.',
        ref: { title: 'Formulir aspirasi', scope: 'baru' },
      }
    case 1:
      return {
        text: top
          ? 'Dalam ' +
            published.length +
            ' aspirasi publik sintetis, ' +
            top.name +
            ' berada di urutan teratas dengan ' +
            top.value +
            ' laporan. Frekuensi laporan hanya menggambarkan isi koleksi preview.'
          : 'Belum ada aspirasi publik untuk menghitung kebutuhan.',
        ref: { title: 'Distribusi kebutuhan', scope: 'kebutuhan' },
      }
    case 2:
      return {
        text:
          'Grafik tren menghitung aspirasi publik menurut tanggal. Pilih satu periode dan wilayah untuk membaca perubahan pada cakupan yang sama. Koleksi yang dapat ditelusuri saat ini memuat ' +
          published.length +
          ' aspirasi publik sintetis.',
        ref: { title: 'Ringkasan dan filter', scope: 'dashboard' },
      }
    case 3: {
      const p = programs[0]
      return {
        text:
          'Pada contoh ' +
          p.title +
          ', register ' +
          p.period.toLowerCase() +
          ' mencatat ' +
          p.realized +
          ' dari ' +
          p.target +
          ' ' +
          p.unit +
          '. Buka indikator dan bukti untuk melihat cakupan pemeriksaan serta tindak lanjut.',
        ref: { title: p.title, scope: 'program', exampleId: p.id },
      }
    }
    case 4:
      return {
        text: 'Buka AI FactCheck dan pilih sebuah klaim contoh. Perhatikan periode, kutipan, dan cakupan dokumen sebelum membaca kesimpulan. Masukan di luar contoh akan memiliki status belum cukup bukti.',
        ref: { title: 'Meja pemeriksaan', scope: 'factcheck' },
      }
    case 5:
      return {
        text: 'Mulai dengan pengamatan, dampak, dan usulan. Contoh sintetis: “Permukaan jalur menuju halte tidak rata. Pengguna kursi roda harus berputar. Mohon periksa ruas tersebut.” Gunakan lokasi umum dan hindari identitas pribadi.',
        ref: { title: 'Panduan menulis aspirasi', scope: 'artikel', exampleId: 'aspirasi-jelas' },
      }
    default:
      return {
        text: 'Asisten ini menggunakan jawaban terprogram. AI sungguhan belum terhubung untuk menjawab pertanyaan tersebut. Pilih salah satu pertanyaan contoh untuk menelusuri sumber preview.',
      }
  }
}
