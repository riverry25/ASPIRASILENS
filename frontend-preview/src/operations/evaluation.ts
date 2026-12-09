export const sentimentClasses = ['Positif', 'Netral', 'Negatif'] as const
export type Sentiment = (typeof sentimentClasses)[number]
export interface EvaluationExample {
  id: string
  text: string
  reference: Sentiment
  prediction: Sentiment
}
export const evaluationExamples: EvaluationExample[] = [
  { id: 'E-01', text: 'Jalur baru memudahkan akses kursi roda.', reference: 'Positif', prediction: 'Positif' },
  { id: 'E-02', text: 'Terima kasih, penyeberangan semakin aman.', reference: 'Positif', prediction: 'Positif' },
  { id: 'E-03', text: 'Ternyata layanan kini jauh lebih cepat.', reference: 'Positif', prediction: 'Netral' },
  { id: 'E-04', text: 'Loket dibuka pukul delapan pagi.', reference: 'Netral', prediction: 'Netral' },
  { id: 'E-05', text: 'Apakah perbaikan jalan dimulai bulan ini?', reference: 'Netral', prediction: 'Negatif' },
  { id: 'E-06', text: 'Jalur sepeda tertutup material proyek.', reference: 'Negatif', prediction: 'Negatif' },
  { id: 'E-07', text: 'Lampu di halte masih rusak.', reference: 'Negatif', prediction: 'Negatif' },
  { id: 'E-08', text: 'Warga masih harus berjalan jauh untuk mendapatkan air.', reference: 'Negatif', prediction: 'Netral' }
]
const ratio = (a: number, b: number) => (b > 0 ? a / b : null)
function mean(values: (number | null)[]) {
  const defined = values.filter((n): n is number => n !== null)
  return ratio(
    defined.reduce((sum, n) => sum + n, 0),
    defined.length
  )
}
export function evaluateFixture(rows: EvaluationExample[]) {
  const matrix = sentimentClasses.map((reference) =>
    sentimentClasses.map((prediction) => rows.filter((row) => row.reference === reference && row.prediction === prediction).length)
  )
  const perClass = sentimentClasses.map((label, i) => {
    const correct = matrix[i][i]
    const support = matrix[i].reduce((sum, n) => sum + n, 0)
    const predicted = matrix.reduce((sum, row) => sum + row[i], 0)
    return {
      label,
      correct,
      support,
      precision: ratio(correct, predicted),
      recall: ratio(correct, support),
      f1: ratio(2 * correct, predicted + support)
    }
  })
  const correct = perClass.reduce((sum, row) => sum + row.correct, 0)
  const macro = {
    precision: mean(perClass.map((row) => row.precision)),
    recall: mean(perClass.map((row) => row.recall)),
    f1: mean(perClass.map((row) => row.f1))
  }
  return { matrix, perClass, correct, total: rows.length, accuracy: ratio(correct, rows.length), macro }
}
