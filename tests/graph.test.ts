import { describe, expect, it } from 'vitest'
import { graphIds } from '../src/library/catalog'
import { exampleBoard, maze, paint, stroke, around, type Board } from '../src/graph/board'
import { solve } from '../src/graph/search'

// Đối chiếu bằng cách nới lỏng cạnh, độc lập với hàng đợi, heap và thứ tự duyệt của Lab.
function reference({ cells, width, height, start, goal }: Board, weighted: boolean) {
  const dist = Array<number>(cells.length).fill(Infinity)
  dist[start] = 0
  for (let pass = 1; pass < cells.length; pass++) {
    let changed = false
    for (let i = 0; i < cells.length; i++) {
      if (!cells[i] || !isFinite(dist[i])) continue
      const col = i % width,
        row = Math.floor(i / width)
      for (const [x, y] of [
        [col - 1, row],
        [col + 1, row],
        [col, row - 1],
        [col, row + 1],
      ]) {
        if (x < 0 || x >= width || y < 0 || y >= height) continue
        const at = y * width + x
        if (!cells[at]) continue
        const via = dist[i] + (weighted ? cells[at] : 1)
        if (via < dist[at]) {
          changed = true
          dist[at] = via
        }
      }
    }
    if (!changed) break
  }
  return dist[goal]
}
describe('Tìm đường trên lưới', () => {
  it('phân biệt đường ít bước với đường ít chi phí', () => {
    const board = exampleBoard()
    expect(board.cells.length).toBe(153)
    expect(solve(board, 'bfs').frames.at(-1)).toMatchObject({ length: 14, cost: 26 })
    for (const id of ['a-star', 'dijkstra'] as const)
      expect(solve(board, id).frames.at(-1)).toMatchObject({ length: 20, cost: 20 })
  })
  it('duyệt đúng thứ tự trên một lưới 3 × 2, không vòng qua mép', () => {
    const board = { width: 3, height: 2, cells: [1, 1, 1, 1, 1, 1], start: 0, goal: 3 }
    expect(around(board, 2)).toEqual([5, 1])
    expect(solve(board, 'bfs').visits.map((v) => v.cell)).toEqual([0, 1, 3])
    expect(solve(board, 'dfs').visits.map((v) => v.cell)).toEqual([0, 1, 2, 5, 4, 3])
    expect(solve(board, 'a-star').visits.map((v) => v.cell)).toEqual([0, 3])
  })
  it('không bịa đường đi khi hết ô, xóa tường khôi phục đường', () => {
    const sample = exampleBoard(true)
    const cut = stroke(sample, 'wall', 8, 144, 5)
    for (const id of graphIds) {
      const t = solve(cut, id)
      expect(t.frames.at(-1)).toMatchObject({
        phase: 'absent',
        length: null,
        cost: null,
        count: 72,
      })
      expect(t.path).toEqual([])
      expect(solve(paint(cut, 'erase', 76, 5), id).frames.at(-1)?.phase).toBe('found')
    }
  })
  it('tường và trọng số không ghi đè hai đầu, di chuyển không làm mất dữ liệu', () => {
    const map = exampleBoard(true)
    const filled = stroke(map, 'weight', 68, 84, 8)
    expect(filled.cells.filter((x) => x === 8)).toHaveLength(15)
    expect(paint(filled, 'start', 70, 5)).toBe(filled)
    expect(paint(filled, 'goal', map.start, 5)).toBe(filled)
    expect(paint(filled, 'start', 0, 5).start).toBe(0)
    expect(paint(filled, 'goal', 1, 5).goal).toBe(1)
    expect(map.cells.every((v) => v === 1)).toBe(true)
  })
  it('tái tạo mê cung có đường nối mọi ô trống', () => {
    expect(maze(42)).toEqual(maze(42))
    expect(maze(42).cells).not.toEqual(maze(43).cells)
    for (let i = 0; i < 60; i++) {
      const board = maze(i)
      const queue = [board.start]
      const set = new Set(queue)
      for (const here of queue)
        for (const next of around(board, here))
          if (board.cells[next] && !set.has(next)) {
            queue.push(next)
            set.add(next)
          }
      expect(set.size).toBe(board.cells.filter(Boolean).length)
      expect(set.has(board.goal)).toBe(true)
      expect(set.size).toBe(89)
      const cost = solve(board, 'bfs').frames.at(-1)!.cost
      for (const id of graphIds) expect(solve(board, id).frames.at(-1)!.cost).toBe(cost)
    }
  })
  it('đối chiếu 120 lưới ngẫu nhiên có trọng số, nhiều điểm đầu và đích', () => {
    let state = 837
    function next(max: number) {
      state = (state * 48271) % 2147483647
      return state % max
    }
    for (let i = 0; i < 120; i++) {
      const width = 2 + next(16),
        height = 2 + next(8)
      const cells = Array.from({ length: width * height }, () => (next(4) === 0 ? 0 : 1 + next(9)))
      const start = next(cells.length),
        goal = (start + 1 + next(cells.length - 1)) % cells.length
      cells[start] = cells[goal] = 1
      const board = { width, height, cells, start, goal }
      const steps = reference(board, false),
        cost = reference(board, true)
      for (const id of graphIds) {
        const { rank, path, visits, frames } = solve(board, id)
        const last = frames.at(-1)!
        expect(last.count).toBe(visits.length)
        expect(
          visits.every(
            (v, i) => rank[v.cell] === i + 1 && cells[v.cell] > 0 && frames[i + 1].count === i + 1,
          ),
        ).toBe(true)
        if (!isFinite(steps)) {
          expect(last.phase).toBe('absent')
          continue
        }
        expect(last.phase).toBe('found')
        expect(path[0]).toBe(start)
        expect(path.at(-1)).toBe(goal)
        expect(last.length).toBe(path.length - 1)
        expect(new Set(path).size).toBe(path.length)
        let running = 0
        expect(
          path.every((at, i) => {
            if (!i) return true
            running += cells[at]
            const frame = frames[visits.length + i]
            return (
              around(board, path[i - 1]).includes(at) &&
              cells[at] !== 0 &&
              frame.length === i &&
              frame.cost === running &&
              frame.cell === at
            )
          }),
        ).toBe(true)
        expect(last.cost).toBe(running)
        if (id === 'bfs') expect(last.length).toBe(steps)
        if (id === 'dijkstra' || id === 'a-star') expect(last.cost).toBe(cost)
      }
    }
  })
})
