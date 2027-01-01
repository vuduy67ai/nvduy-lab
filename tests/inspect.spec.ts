import { test, expect, type Page } from '@playwright/test'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const language = (p: Page) => p.getByLabel('Ngôn ngữ hiển thị')
const slider = (p: Page) => p.getByRole('slider')
const line = (p: Page) => p.locator('.code-line[aria-current=step] code')
const current = (p: Page) => p.locator('.event[aria-current=step]')
const errors: string[] = []
test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
})
test.afterEach(() => expect(errors).toEqual([]))
async function jump(p: Page, i: number) {
  const n = p.getByLabel('Số bước', { exact: true })
  await n.fill(String(i))
  await n.press('Enter')
  await expect(slider(p)).toHaveValue(String(i))
}
test('mã Quick Sort, tua bằng lịch sử, stack đệ quy và các ngôn ngữ', async ({ page: p }) => {
  const requests: string[] = []
  p.on('request', (r) => requests.push(r.url()))
  await p.goto('sorting/quick-sort')
  await expect(p.locator('.metrics')).toBeVisible()
  expect(requests.some((url) => url.includes('/Inspector-'))).toBe(false)
  await button(p, 'Mã nguồn').click()
  await expect(language(p)).toHaveValue('pseudo')
  await button(p, 'Tiến một bước').click()
  await expect(line(p)).toContainText('pivot')
  await expect(p.locator('.stack li')).toHaveCount(2)
  for (const [lang, key] of [
    ['py', 'pivot, i'],
    ['cpp', 'int pivot'],
    ['js', 'let pivot'],
  ]) {
    await language(p).selectOption(lang)
    await expect(line(p)).toContainText(key)
    await expect(slider(p)).toHaveValue('1')
  }
  await button(p, 'Lịch sử').click()
  await jump(p, 17)
  await expect(current(p)).toContainText('So sánh')
  await expect(p.locator('.stack li')).toHaveCount(3)
  await current(p).click()
  await current(p).press('ArrowUp')
  await expect(slider(p)).toHaveValue('16')
  await expect(current(p)).toContainText('Chọn chốt')
  await button(p, 'Mã nguồn').click()
  await expect(language(p)).toHaveValue('js')
  await expect(line(p)).toContainText('pivot')
  await slider(p).press('End')
  await expect(line(p)).toContainText('return a')
  await expect(p.locator('.stack li')).toHaveCount(1)
  await button(p, 'Tổng quan').click()
  await expect(p.locator('.metrics')).toBeVisible()
  await button(p, 'Nhập dãy').click()
  await p.locator('#numbers').fill('9, 1, 4, 2')
  await button(p, 'Áp dụng').click()
  await button(p, 'Lịch sử').click()
  await expect(current(p)).toContainText('4 số')
  await expect(p.locator('.inspect-vars')).toContainText('[9, 1, 4, 2]')
  await p.getByLabel('Số bước', { exact: true }).fill('999')
  await expect(button(p, 'Đi tới')).toBeDisabled()
})
test('sao chép mã với dãy, mục tiêu hiện tại và tìm kiếm thất bại', async ({
  page: p,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await p.goto('searching/binary-search')
  await button(p, 'Nhập dãy').click()
  await p.locator('#numbers').fill('9, 2, 6')
  await button(p, 'Áp dụng').click()
  await p.getByLabel('Số cần tìm').fill('8')
  await button(p, 'Mã nguồn').click()
  await language(p).selectOption('py')
  await button(p, 'Sao chép mã').click()
  await expect(button(p, 'Sao chép mã')).toHaveText('Đã chép')
  const code = await p.evaluate(() => navigator.clipboard.readText())
  expect(code).toContain('print(binary_search([2, 6, 9], 8))')
  await slider(p).press('End')
  await expect(line(p)).toContainText('return -1')
  await button(p, 'Lịch sử').click()
  await expect(current(p)).toContainText('Không tìm thấy')
})
test('Merge Sort đồng bộ hai chế độ và phát tiếp sau khi tua', async ({ page: p }) => {
  await p.goto('sorting/merge-sort')
  await button(p, 'Mã nguồn').click()
  await language(p).selectOption('py')
  await button(p, 'Tiến một bước').click()
  await expect(line(p)).toContainText('width * 2')
  await button(p, 'Lịch sử').click()
  await expect(p.locator('.event')).toHaveCount(5)
  await button(p, 'Từng bước').click()
  await expect(current(p)).toContainText('Kết thúc lượt 1')
  await jump(p, 1)
  await button(p, 'Mã nguồn').click()
  await expect(line(p)).toContainText('left =')
  await button(p, 'Tiến một bước').click()
  await expect(line(p)).toContainText('out.append')
  await button(p, 'Tiếp tục').click()
  await expect(slider(p)).not.toHaveValue('2')
  await button(p, 'Tạm dừng').click()
  await button(p, 'Toàn màn hình').click()
  await expect(p.locator('.stage')).toHaveClass(/expanded/)
  await expect(line(p)).toBeVisible()
})
test('chuyển ngữ cảnh DFS và đặt lại ngăn xếp sau khi sửa lưới', async ({ page: p }) => {
  await p.goto('graph/dfs')
  await button(p, 'Lịch sử').click()
  await jump(p, 17)
  await expect(p.locator('.stack li')).toHaveCount(18)
  await expect(p.locator('.stack li').last()).toContainText('visit(J1)')
  await p.locator('[data-idx="0"]').click()
  await expect(slider(p)).toHaveValue('0')
  await expect(p.locator('.stack li')).toHaveCount(1)
  await button(p, 'Mã nguồn').click()
  await language(p).selectOption('cpp')
  await slider(p).press('End')
  await expect(line(p)).toContainText('return {path, cost}')
})
test.describe('bảng thực thi trên điện thoại', () => {
  test.use({
    viewport: { width: 320, height: 740 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  test('đổi chiều, theo dõi dòng hiện tại và tua giữa các vòng học', async ({ page: p }) => {
    await p.goto('ml/logistic-regression')
    await button(p, 'Lịch sử').tap()
    await jump(p, 36)
    await expect(current(p)).toContainText('Log loss')
    await p.setViewportSize({ width: 844, height: 390 })
    await expect
      .poll(() =>
        current(p).evaluate((el) => {
          const a = el.getBoundingClientRect(),
            b = el.parentElement!.getBoundingClientRect()
          return a.top >= b.top && a.bottom <= b.bottom
        }),
      )
      .toBe(true)
    await p.setViewportSize({ width: 320, height: 740 })
    await button(p, 'Mã nguồn').tap()
    await language(p).selectOption('py')
    await expect(line(p)).toContainText('w -=')
    await button(p, 'Lùi một bước').tap()
    await expect(slider(p)).toHaveValue('35')
    await expect(p.locator('.inspect-vars')).toContainText('35')
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  })
})
