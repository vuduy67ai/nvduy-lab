import { test, expect, type Page } from '@playwright/test'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const grid = (p: Page) => p.getByRole('grid')
const cell = (p: Page, i: number) => grid(p).locator('[data-idx="' + i + '"]')
const stats = (p: Page) => p.locator('.metrics dd')
const slider = (p: Page) => p.getByRole('slider')
const errors: string[] = []
test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
})
test.afterEach(() => expect(errors).toEqual([]))

async function point(p: Page, i: number) {
  const rect = (await grid(p).boundingBox())!
  return {
    x: rect.x + (((i % 17) + 0.5) * rect.width) / 17,
    y: rect.y + ((Math.floor(i / 17) + 0.5) * rect.height) / 9,
  }
}
async function draw(p: Page, from: number, to: number) {
  const a = await point(p, from),
    b = await point(p, to)
  await p.mouse.move(a.x, a.y)
  await p.mouse.down()
  await p.mouse.move(b.x, b.y)
  await p.mouse.up()
}
test('thư viện, đổi thuật toán, kết quả và thứ tự duyệt trên cùng bản đồ', async ({ page: p }) => {
  await p.goto('thu-vien')
  await button(p, 'Đồ thị').click()
  await expect(p.locator('.entry')).toHaveCount(4)
  await p.locator('.entry').first().click()
  await expect(grid(p)).toBeVisible()
  for (const [name, values] of [
    ['BFS', ['94', '14', '26']],
    ['DFS', ['37', '36', '36']],
    ['Dijkstra', ['113', '20', '20']],
    ['A*', ['42', '20', '20']],
  ] as const) {
    await p.getByRole('link', { name, exact: true }).click()
    await expect(p.locator('h1')).toHaveText(name)
    await slider(p).press('End')
    await expect(stats(p)).toHaveText([...values])
    await expect(grid(p).locator('[data-path=true]')).toHaveCount(Number(values[1]) + 1)
    await expect(grid(p).locator('[data-seen=true]')).toHaveCount(Number(values[0]))
  }
  await p.getByRole('checkbox').check()
  await expect(grid(p).locator('[role=gridcell] .ordinal')).toHaveCount(40)
  await button(p, 'Danh sách ô đã duyệt').click()
  await expect(p.locator('.graph-log li')).toHaveCount(42)
  await expect(p.locator('.graph-log li').first()).toContainText('B5')
  await expect(p.locator('.graph-log li').last()).toContainText('P5')
  await button(p, 'Bước trước').click()
  await expect(stats(p)).toHaveText(['42', '19', '19'])
  await button(p, 'Về đầu').click()
  await expect(stats(p)).toHaveText(['0', '–', '–'])
  await p.locator('.return-link').click()
  await expect(p.locator('.entry')).toHaveCount(4)
})

test('quét nhanh, ngăn đường, tẩy, thay trọng số, kéo hai điểm và mở lại bản đồ', async ({
  page: p,
}) => {
  await p.goto('graph/bfs')
  await button(p, 'Làm trống').click()
  await draw(p, 8, 144)
  await expect(grid(p).locator('[data-type=wall]')).toHaveCount(9)
  await slider(p).press('End')
  await expect(p.locator('.explanation')).toContainText('Không có đường')
  await expect(stats(p)).toHaveText(['72', '–', '–'])
  await button(p, 'Tẩy').click()
  await cell(p, 76).click()
  await expect(slider(p)).toHaveValue('0')
  await slider(p).press('End')
  await expect(stats(p).nth(2)).toHaveText('14')
  await p.getByLabel('Chi phí của ô').selectOption('9')
  await cell(p, 76).click()
  await expect(cell(p, 76)).toHaveAttribute('data-type', 'weight')
  await slider(p).press('End')
  await expect(stats(p).nth(2)).toHaveText('22')
  await draw(p, 69, 0)
  await draw(p, 83, 152)
  await expect(cell(p, 0)).toHaveAttribute('data-type', 'start')
  await expect(cell(p, 152)).toHaveAttribute('data-type', 'goal')
  await p.getByRole('link', { name: 'Dijkstra', exact: true }).click()
  await expect(cell(p, 0)).toHaveAttribute('data-type', 'start')
  await expect(cell(p, 152)).toHaveAttribute('data-type', 'goal')
  await expect(cell(p, 76)).toHaveAttribute('data-type', 'weight')
  await p.locator('.return-link').click()
  await p.locator('.entry', { hasText: 'DFS' }).click()
  await expect(grid(p).locator('[data-type=wall]')).toHaveCount(8)
})

test('mê cung tái tạo từ seed, phím tắt, tua và chạy khi bật giảm chuyển động', async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.goto('graph/a-star')
  await p.getByLabel('Mã mê cung').fill('31415')
  await button(p, 'Tạo mê cung').click()
  const wall = grid(p).locator('[data-type=wall]')
  await expect(wall).toHaveCount(64)
  const ids = await wall.evaluateAll((els) => els.map((e) => e.getAttribute('data-idx')))
  await button(p, 'Làm trống').click()
  await expect(wall).toHaveCount(0)
  await button(p, 'Tạo mê cung').click()
  await expect(wall).toHaveCount(64)
  expect(await wall.evaluateAll((els) => els.map((e) => e.getAttribute('data-idx')))).toEqual(ids)
  await p.getByLabel('Tốc độ').selectOption('3')
  await button(p, 'Chạy thử').click()
  await expect(stats(p).first()).not.toHaveText('0')
  await button(p, 'Tạm dừng').click()
  await button(p, 'Toàn màn hình').click()
  await expect(p.locator('.stage')).toHaveClass(/expanded/)
  await slider(p).press('End')
  await expect(p.locator('.explanation')).toContainText('Đã tìm thấy đường')
  await button(p, 'Thoát toàn màn hình').click()
  await expect(p.locator('.stage')).not.toHaveClass(/expanded/)
  await button(p, 'Làm trống').click()
  await grid(p).press('Home')
  await grid(p).press('ArrowRight')
  await grid(p).press('Enter')
  await expect(cell(p, 1)).toHaveAttribute('data-type', 'wall')
  await grid(p).press('Delete')
  await expect(cell(p, 1)).toHaveAttribute('data-type', 'empty')
  await p.getByRole('link', { name: 'Cách đọc biểu đồ' }).click()
  await expect(p.locator('#tim-duong')).toBeInViewport()
})
test.describe('đồ thị cảm ứng', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 704 } })
  test('chạm đổi vị trí, vẽ bằng một ngón và xoay ngang', async ({ page: p }) => {
    await p.goto('graph/dfs')
    await button(p, 'Làm trống').tap()
    await button(p, 'Đầu').tap()
    await cell(p, 20).tap()
    await button(p, 'Đích').tap()
    await cell(p, 71).tap()
    await expect(cell(p, 20)).toHaveAttribute('data-type', 'start')
    await expect(cell(p, 71)).toHaveAttribute('data-type', 'goal')
    await button(p, 'Tường').tap()
    const cdp = await p.context().newCDPSession(p)
    const a = await point(p, 40),
      b = await point(p, 47)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [b] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(grid(p).locator('[data-type=wall]')).toHaveCount(8)
    await button(p, 'Chuyển sang giao diện sáng').tap()
    await slider(p).press('End')
    await expect(p.locator('.explanation')).toContainText('Đã tìm thấy đường')
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    await p.setViewportSize({ width: 844, height: 390 })
    await button(p, 'Toàn màn hình').tap()
    await expect(p.locator('.stage')).toHaveClass(/expanded/)
    await expect(p.locator('.transport')).toBeInViewport({ ratio: 1 })
  })
})
