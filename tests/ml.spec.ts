import { test, expect, type Page } from '@playwright/test'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const slider = (p: Page) => p.getByRole('slider')
const stats = (p: Page) => p.locator('.metrics dd')
const plane = (p: Page) => p.locator('.ml-plane')
const select = (p: Page, label: string, value: string) =>
  p.getByLabel(label, { exact: true }).selectOption(value)
// Đợi trang mới hiện xong, kẻo phím bấm tiếp theo rơi vào thí nghiệm cũ.
const changeLab = async (p: Page, name: string) => {
  const link = p.locator('.ml-links').getByRole('link', { name, exact: true })
  await link.click()
  await expect(link).toHaveAttribute('aria-current', 'page')
}
const errors: string[] = []
test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
})
test.afterEach(() => expect(errors).toEqual([]))
async function point(p: Page, x: number, y: number) {
  await plane(p).evaluate(async (el) => {
    await document.fonts.ready
    el.scrollIntoView({ block: 'center', behavior: 'instant' })
  })
  const rect = (await plane(p).boundingBox())!
  return { x: rect.x + x * rect.width, y: rect.y + y * rect.height }
}
async function place(p: Page, x: number, y: number) {
  const a = await point(p, x, y)
  await p.mouse.click(a.x, a.y)
}
async function drag(p: Page, x: number, y: number, dx: number, dy: number) {
  const a = await point(p, x, y),
    b = await point(p, dx, dy)
  await p.mouse.move(a.x, a.y)
  await p.mouse.down()
  await p.mouse.move(b.x, b.y, { steps: 5 })
  await p.mouse.up()
}
test('bộ lọc Học máy, K-Means, đổi cách tính tâm, tạo lại mẫu và mở hướng dẫn', async ({
  page: p,
}) => {
  await p.goto('thu-vien')
  await button(p, 'Học máy').click()
  await expect(p.locator('.entry')).toHaveCount(5)
  await p.locator('.entry', { hasText: 'K-Means' }).click()
  await expect(p.locator('.density path')).toHaveCount(24)
  await expect(p.locator('.cluster-center')).toHaveCount(3)
  await button(p, 'Bước tiếp theo').click()
  await expect(p.locator('.ml-result')).toHaveText('Gán cụm')
  await button(p, 'Bước tiếp theo').click()
  await expect(p.locator('.ml-result')).toHaveText('Dời tâm')
  await slider(p).press('End')
  await expect(stats(p)).toHaveText(['72', '3', '56,52'])
  await expect(p.locator('.ml-result')).toHaveText('Đã hội tụ')
  await button(p, 'K-Medians').click()
  await expect(slider(p)).toHaveValue('0')
  await expect(p.locator('.metrics')).toContainText('Tổng L1')
  await select(p, 'Số cụm', '8')
  await p.getByLabel('Mã seed').fill('705')
  await button(p, 'Tạo mẫu').click()
  await expect(p.locator('.cluster-center')).toHaveCount(8)
  const first = await p.locator('.sample-dot').first().getAttribute('transform')
  await button(p, 'Mẫu gốc').click()
  await expect(p.locator('.cluster-center')).toHaveCount(3)
  await p.getByRole('checkbox').uncheck()
  await expect(p.locator('.density')).toHaveCount(0)
  await select(p, 'Số cụm', '8')
  await p.getByLabel('Mã seed').fill('705')
  await button(p, 'Tạo mẫu').click()
  await expect(p.locator('.sample-dot').first()).toHaveAttribute('transform', first!)
  await p.locator('.return-link').click()
  await expect(p.locator('.entry')).toHaveCount(5)
  await p.locator('.entry', { hasText: 'K-Means' }).click()
  await expect(p.locator('.cluster-center')).toHaveCount(8)
  await p.getByRole('link', { name: 'Cách đọc biểu đồ' }).click()
  await expect(p.locator('#hoc-may')).toBeInViewport()
})
test('KNN và logistic chia sẻ truy vấn, đổi vị trí dự đoán giữ nguyên bước đang xem', async ({
  page: p,
}) => {
  await p.goto('ml/knn')
  await slider(p).press('End')
  await expect(stats(p)).toHaveText(['3', '2', 'A'])
  await expect(p.locator('.ml-nearest span')).toHaveCount(5)
  await changeLab(p, 'Logistic')
  await slider(p).press('End')
  await expect(stats(p)).toHaveText(['60', '37/44', '0,2606'])
  await expect(p.locator('.ml-result')).toHaveText('P(B) = 74,8%')
  await drag(p, 0.548, 0.448, 0.08, 0.9)
  await expect(slider(p)).toHaveValue('60')
  await expect(p.locator('.explanation')).toContainText('chọn lớp A')
  const query = await p.locator('.query-dot').getAttribute('transform')
  await changeLab(p, 'KNN')
  await expect(p.locator('.query-dot')).toHaveAttribute('transform', query!)
  await select(p, 'Số láng giềng', '3')
  await slider(p).press('End')
  await expect(stats(p)).toHaveText(['3', '0', 'A'])
  await place(p, 0.92, 0.1)
  await expect(stats(p)).toHaveText(['0', '3', 'B'])
  await button(p, 'Lớp B').click()
  await place(p, 0.04, 0.04)
  await expect(slider(p)).toHaveValue('0')
  await expect(p.locator('.sample-dot')).toHaveCount(45)
  await changeLab(p, 'Logistic')
  await expect(p.locator('.sample-dot')).toHaveCount(45)
  await expect(p.locator('.sample-dot').last()).toHaveAttribute('data-label', '1')
  await button(p, 'Xóa').click()
  await place(p, 0.04, 0.04)
  await expect(p.locator('.sample-dot')).toHaveCount(44)
})
test('đường hồi quy, kéo điểm, xóa điểm, bàn phím và giới hạn số vòng', async ({ page: p }) => {
  await p.goto('ml/linear-regression')
  await slider(p).press('End')
  await expect(stats(p)).toHaveText(['26', '47', '0,1503'])
  await place(p, 0.06, 0.07)
  await expect(slider(p)).toHaveValue('0')
  await expect(p.locator('.sample-dot')).toHaveCount(27)
  const last = p.locator('.sample-dot').last()
  const a = await last.getAttribute('transform')
  await drag(p, 0.06, 0.07, 0.94, 0.94)
  await expect(last).not.toHaveAttribute('transform', a!)
  await button(p, 'Xóa').click()
  await place(p, 0.94, 0.94)
  await expect(p.locator('.sample-dot')).toHaveCount(26)
  await button(p, 'Thêm điểm').click()
  await plane(p).press('Shift+ArrowLeft')
  await plane(p).press('Enter')
  await expect(p.locator('.sample-dot')).toHaveCount(27)
  await select(p, 'Số vòng tối đa', '10')
  await select(p, 'Tốc độ học', '0.01')
  await slider(p).press('End')
  await expect(stats(p).nth(1)).toHaveText('10')
  await expect(p.locator('.explanation')).toContainText('Đã hết số vòng')
})
test('Gradient Descent phân biệt hội tụ, dao động và bước vượt miền', async ({ page: p }) => {
  await p.goto('ml/gradient-descent')
  await slider(p).press('End')
  await expect(p.locator('.explanation')).toContainText('Đạo hàm đã gần bằng 0')
  await select(p, 'Tốc độ học', '1')
  await slider(p).press('End')
  await expect(p.locator('.explanation')).toContainText('ra ngoài miền')
  await place(p, 0.3, 0.7)
  await slider(p).press('End')
  await expect(p.locator('.explanation')).toContainText('dao động')
  await select(p, 'Độ cong a', '0.5')
  await select(p, 'Cực tiểu tại w', '-1')
  await slider(p).press('End')
  await expect(stats(p)).toHaveText(['-1', '0', '0'])
})
test.describe('biểu đồ cảm ứng', () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 320, height: 704 },
    reducedMotion: 'reduce',
  })
  test('chạm để thêm mẫu, phát, đổi giao diện và xoay ngang', async ({ page: p }) => {
    await p.goto('ml/k-means')
    await expect(p.locator('.sample-dot')).toHaveCount(72)
    const a = await point(p, 0.04, 0.05)
    await p.touchscreen.tap(a.x, a.y)
    await expect(p.locator('.sample-dot')).toHaveCount(73)
    await select(p, 'Tốc độ', '3')
    await button(p, 'Chạy thử').tap()
    await expect(p.locator('.ml-result')).toHaveText('Đã hội tụ')
    await button(p, 'Chuyển sang giao diện sáng').tap()
    await changeLab(p, 'Logistic')
    await expect(plane(p)).toBeVisible()
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    await p.setViewportSize({ width: 844, height: 390 })
    await button(p, 'Toàn màn hình').tap()
    await expect(p.locator('.stage')).toHaveClass(/expanded/)
    await expect(p.locator('.transport')).toBeInViewport({ ratio: 1 })
  })
})
