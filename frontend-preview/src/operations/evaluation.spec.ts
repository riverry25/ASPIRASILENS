import { expect, test } from '@playwright/test'
import { evaluateFixture, evaluationExamples } from './evaluation'

test('synthetic matrix and metrics are reproducible, including an empty input', () => {
  const result = evaluateFixture(evaluationExamples)
  expect(result.matrix).toEqual([
    [2, 1, 0],
    [0, 1, 1],
    [0, 1, 2]
  ])
  expect(result.accuracy).toBe(5 / 8)
  expect(result.perClass[0].precision).toBe(1)
  expect(result.perClass[0].recall).toBeCloseTo(2 / 3)
  expect(result.perClass[0].f1).toBeCloseTo(4 / 5)
  expect(result.macro.f1).toBeCloseTo((4 / 5 + 2 / 5 + 2 / 3) / 3)
  expect(evaluateFixture([]).accuracy).toBe(null)
  expect(evaluateFixture([]).macro.f1).toBe(null)
})

test('matrix cells reveal their fixture texts separately from model evaluation status', async ({ page }) => {
  await page.goto('/demo/laboratorium')
  await page.getByRole('button', { name: 'Coba sebagai Moderator' }).click()
  await page.getByRole('button', { name: 'Model & evaluasi', exact: true }).click()
  await expect(page.getByText('DATA SINTETIS — BUKAN HASIL TRAINING.', { exact: true })).toBeVisible()
  await expect(page.getByText('Belum dievaluasi', { exact: true }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Negatif ke Netral · 1 contoh' }).click()
  await expect(page.getByText(/Warga masih harus berjalan jauh/)).toBeVisible()
  await page.getByRole('button', { name: 'Positif ke Negatif · 0 contoh' }).click()
  await expect(page.getByText('Sel ini tidak memuat contoh.')).toBeVisible()
  await expect(page.getByText(/Accuracy 62,5/)).toBeVisible()
})
