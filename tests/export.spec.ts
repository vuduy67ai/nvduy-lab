import { test, expect } from '@playwright/test'
test('giữ vị trí của cả ba tâm cụm khi xuất biểu đồ K-Means', async ({ page }) => {
  await page.goto('ml/k-means')
  const centers = page.locator('svg .cluster-center')
  await expect(centers).toHaveCount(3)
  const transforms = await centers.evaluateAll((nodes) =>
    nodes.map((n) => (n as SVGElement).style.transform),
  )
  await page.evaluate(() => {
    const decode = HTMLImageElement.prototype.decode
    HTMLImageElement.prototype.decode = function () {
      if (this.src.startsWith('data:image/svg+xml')) {
        const src = decodeURIComponent(this.src.slice(this.src.indexOf(',') + 1))
        const svg = new DOMParser().parseFromString(src, 'image/svg+xml')
        const coords = Array.from(
          svg.querySelectorAll<SVGElement>('.cluster-center'),
          (n) => n.style.transform,
        )
        document.body.dataset.exportCenters = JSON.stringify(coords)
      }
      return decode.call(this)
    }
  })
  await page.getByRole('button', { name: 'Chia sẻ', exact: true }).click()
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Xuất PNG' }).click(),
  ])
  expect(file.suggestedFilename()).toMatch(/k-means\.png$/)
  await expect(page.locator('body')).toHaveAttribute(
    'data-export-centers',
    JSON.stringify(transforms),
  )
})
test('cho phép tải lại sau khi đường truyền bị ngắt khi mở trang', async ({ page }) => {
  const chunk = /\/(Info-[\w-]+\.js|Info\.tsx)(\?.*)?$/
  await page.route(chunk, (route) => route.abort(), { times: 1 })
  await page.goto('huong-dan')
  await expect(page.getByRole('alert')).toContainText('Chưa mở được nội dung')
  await page.getByRole('button', { name: 'Tải lại trang' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hướng dẫn thực nghiệm')
})
