import { useState } from 'react'
import { evaluateFixture, evaluationExamples, sentimentClasses, type Sentiment } from './evaluation'
import { Section, SummaryTable } from './parts'

const results = evaluateFixture(evaluationExamples)
const formatter = new Intl.NumberFormat('id-ID', { style: 'percent', maximumFractionDigits: 1 })
const percent = (n: number | null) => (n === null ? 'Tidak tersedia' : formatter.format(n))
export default function Evaluation() {
  const [cell, setCell] = useState<{ reference: Sentiment; prediction: Sentiment }>({ reference: 'Netral', prediction: 'Negatif' })
  const examples = evaluationExamples.filter((row) => row.reference === cell.reference && row.prediction === cell.prediction)
  return (
    <Section title="Confusion matrix & analisis kesalahan" kicker="DATA SINTETIS — BUKAN HASIL TRAINING.">
      <p>
        Label rujukan dan prediksi pada {results.total} kalimat ini ditulis untuk demonstrasi. Pilih sel untuk melihat kalimat yang dihitung.
      </p>
      <div className="op-cols">
        <div className="table-wrap op-table op-eval-matrix">
          <table>
            <caption>Baris menunjukkan rujukan, kolom menunjukkan prediksi.</caption>
            <thead>
              <tr>
                <th scope="col">Rujukan ↓</th>
                {sentimentClasses.map((label) => (
                  <th scope="col" key={label}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sentimentClasses.map((reference, i) => (
                <tr key={reference}>
                  <th scope="row">{reference}</th>
                  {sentimentClasses.map((prediction, j) => (
                    <td key={prediction}>
                      <button
                        aria-label={reference + ' ke ' + prediction + ' · ' + results.matrix[i][j] + ' contoh'}
                        aria-pressed={cell.reference === reference && cell.prediction === prediction}
                        onClick={() => setCell({ reference, prediction })}
                      >
                        {results.matrix[i][j]}
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="op-step-output" aria-live="polite">
          <span>{cell.reference === cell.prediction ? 'KLASIFIKASI SESUAI' : 'SALAH KLASIFIKASI'}</span>
          <h3>
            {cell.reference} → {cell.prediction}
          </h3>
          {examples.length ? (
            examples.map((row) => (
              <p key={row.id}>
                <strong>{row.id}</strong> · {row.text}
              </p>
            ))
          ) : (
            <p>Sel ini tidak memuat contoh.</p>
          )}
        </div>
      </div>
      <h3>Metrik fixture</h3>
      <p>
        Accuracy {percent(results.accuracy)} ({results.correct} dari {results.total} label sesuai). Rata-rata makro memberi bobot yang sama pada
        setiap kelas.
      </p>
      <SummaryTable
        heads={['Kelas', 'Rekaman', 'Precision', 'Recall', 'F1-score']}
        rows={[
          ...results.perClass.map((row) => [row.label, row.support, percent(row.precision), percent(row.recall), percent(row.f1)]),
          ['Rata-rata makro', results.total, percent(results.macro.precision), percent(results.macro.recall), percent(results.macro.f1)]
        ]}
      />
    </Section>
  )
}
