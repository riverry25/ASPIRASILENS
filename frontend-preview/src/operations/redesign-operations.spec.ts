import { expect, test } from '@playwright/test'

test('lab shows the normalized token and preserves the original sample', async ({ page }) => {
  await page.goto('/demo/laboratorium')
  await page.getByRole('button', { name: 'Coba sebagai Moderator' }).click()
  const original = 'Jalan blm tersedia utk pejalan kaki.'
  await page.getByLabel('Teks sintetis').fill(original)
  await page.getByRole('button', { name: 'Jalankan pipeline' }).click()
  await page.getByRole('button', { name: /04 Normalisasi/ }).click()
  await expect(page.locator('.op-token-view .changed')).toHaveText(['belum', 'untuk'])
  await expect(page.getByLabel('Teks sintetis')).toHaveValue(original)
  await page.getByRole('button', { name: 'Dataset', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Kanal data' })).toBeVisible()
})

test('social listening topic distribution reflects current source and filters the actual comments', async ({ page }) => {
  await page.goto('/demo/social-listening')
  await page.getByRole('button', { name: 'Coba sebagai Administrator' }).click()
  await page.getByRole('button', { name: /Dialog ruang publik/ }).click()
  await page.getByText('Telusuri distribusi topik', { exact: true }).click()
  await page.getByRole('button', { name: /Lingkungan\s*2/ }).click()
  await expect(page.getByLabel('Topik', { exact: true })).toHaveValue('Lingkungan')
  await expect(page.locator('article.op-comment')).toHaveCount(2)
})
