import { test, expect, type Page } from '@playwright/test'

const errors: string[] = []
test.beforeEach(({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
})
test.afterEach(() => expect(errors).toEqual([]))
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const cells = (p: Page) => p.locator('.ml-matrix td[data-right]')

test('mạng nơ-ron bao được vòng tròn, ít nơ-ron hơn thì không', async ({ page: p }) => {
  await p.goto('ml/neural-network')
  await expect(p.locator('.sample-dot')).toHaveCount(78)
  await expect(p.locator('.sample-dot[data-held]')).toHaveCount(26)
  await expect(p.locator('.ml-scores')).toContainText('Chưa học vòng nào')
  await button(p, 'Đến cuối').click()
  await expect(p.locator('.metrics')).toContainText('52/52')
  await expect(cells(p)).toHaveText(['13', '0', '0', '13'])
  await expect(p.getByRole('img', { name: /4 nơ-ron ẩn/ })).toBeVisible()

  await p.getByLabel('Số nơ-ron ẩn').selectOption('1')
  await button(p, 'Đến cuối').click()
  await expect(p.locator('.ml-accuracy')).toContainText('61,5%')
  await expect(p.locator('.ml-neuron')).toHaveCount(1)
  await p.getByLabel('Đường của từng nơ-ron').uncheck()
  await expect(p.locator('.ml-neuron')).toHaveCount(0)

  await p.getByLabel('Giữ lại 1/3 số điểm để kiểm tra').uncheck()
  await expect(p.locator('.sample-dot[data-held]')).toHaveCount(0)
  await expect(p.locator('.ml-matrix caption')).toContainText('78 điểm đã học')
  await p.getByLabel('Kiểu mẫu').selectOption('xor')
  await expect(p.locator('.metrics')).toContainText('/78')
  await button(p, 'Mẫu gốc').click()
  await expect(p.getByLabel('Kiểu mẫu')).toHaveValue('ring')
  await expect(p.getByLabel('Số nơ-ron ẩn')).toHaveValue('4')
})

test('K tự hạ khi giữ lại điểm kiểm tra, vùng bỏ phiếu hiện ở bước cuối', async ({ page: p }) => {
  await p.goto('ml/knn')
  await expect(p.locator('.ml-votes')).toHaveCount(0)
  await button(p, 'Đến cuối').click()
  await expect(p.locator('.ml-votes .ml-border')).toHaveAttribute('d', /^M/)
  await p.getByLabel('Số láng giềng').selectOption('1')
  await expect(p.locator('.ml-scores')).toContainText('tự bỏ phiếu cho chính nó')
  await p.getByLabel('Giữ lại 1/3 số điểm để kiểm tra').check()
  await expect(p.locator('.ml-key')).toContainText('30 điểm học')
  await expect(p.locator('.ml-matrix caption')).toContainText('14 điểm kiểm tra')
})

test('so sánh ba mô hình trên cùng điểm kiểm tra', async ({ page: p }) => {
  await p.goto('ml/neural-network')
  await p.getByRole('link', { name: 'So sánh', exact: true }).click()
  await expect(p.locator('.cmp-lane h2')).toHaveText(['Logistic Regression', 'Neural Network'])
  await button(p, 'Thêm thuật toán').click()
  await expect(p.locator('.cmp-lane h2')).toHaveText([
    'Logistic Regression',
    'Neural Network',
    'KNN',
  ])
  await button(p, 'Đến cuối').click()
  await p.getByLabel('Chỉ số so sánh').selectOption('Tỉ lệ đúng')
  const scores = p.locator('.cmp-bar b')
  await expect(scores.nth(1)).toHaveText('100')
  expect(Number((await scores.nth(0).innerText()).replace(',', '.'))).toBeLessThan(70)
  await button(p, 'Bỏ KNN').click()
  await expect(p.getByLabel('K', { exact: true })).toHaveCount(0)
})

test('kết quả tự kiểm tra còn nguyên sau khi tải lại và xóa được', async ({ page: p }) => {
  await p.goto('ml/neural-network')
  await button(p, 'Học tập').click()
  await p.locator('.answers button').first().click()
  await expect(p.locator('.tally')).toContainText('/1 câu')
  // Quay lại đúng bước cũ rồi chọn lại thì không được tính thêm.
  await button(p, 'Xem bước này').click()
  await button(p, 'Bước trước').click()
  await p.locator('.answers button').last().click()
  await expect(p.locator('.tally')).toContainText('/1 câu')
  await p.goto('thu-vien')
  const row = p.locator('.entry', { hasText: 'Neural Network' })
  await expect(row.locator('.entry-tally')).toContainText('/1 câu')
  await expect(p.locator('.library-progress')).toContainText('ở 1 thuật toán')
  await button(p, 'Xóa kết quả').click()
  await expect(p.locator('.library-progress')).toHaveCount(0)
  await p.reload()
  await expect(p.locator('.entry')).toHaveCount(17)
  await expect(p.locator('.entry-tally')).toHaveCount(0)
})

test('khung 8 dấu vuông bám theo mục dưới con trỏ khi cuộn trang', async ({ page: p }) => {
  await p.goto('thu-vien')
  const rows = p.locator('.results li')
  await rows.nth(1).hover()
  await expect(rows.nth(1).locator('.hover-frame i')).toHaveCount(8)
  await p.mouse.wheel(0, 300)
  await expect(rows.nth(1).locator('.hover-frame')).toHaveCount(0)
  await expect(p.locator('.hover-frame')).toHaveCount(1)
  await p.mouse.move(2, 2)
  await expect(p.locator('.hover-frame')).toHaveCount(0)
})

test('phần cuối trang hiện ra khi cuộn tới', async ({ page: p }) => {
  await p.goto('./')
  const name = p.locator('.foot-name')
  await expect(name).toHaveAttribute('data-waiting', '')
  await name.scrollIntoViewIfNeeded()
  await p.mouse.wheel(0, 3000)
  await expect(name).not.toHaveAttribute('data-waiting')
  await expect(p.locator('[data-waiting]')).toHaveCount(0)
  await expect(
    p.getByRole('navigation', { name: 'Điều hướng cuối trang' }).getByRole('link'),
  ).toHaveCount(8)
})

test.describe('giảm chuyển động', () => {
  test.use({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } })
  test('không ẩn nội dung và không tràn ngang', async ({ page: p }) => {
    for (const path of ['./', 'thu-vien', 'ml/neural-network', 'so-sanh?from=neural-network']) {
      await p.goto(path)
      await expect(p.locator('h1')).toBeVisible()
      await expect(p.locator('[data-waiting]')).toHaveCount(0)
      const extra = await p.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(extra, path).toBe(0)
    }
  })
})
