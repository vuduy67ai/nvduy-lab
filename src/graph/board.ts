// 0 là tường, 1 là ô thường. Chi phí được tính khi đi vào ô.
export interface Board {
  width: number
  height: number
  cells: number[]
  start: number
  goal: number
  seed?: number
}
export type Brush = 'wall' | 'weight' | 'erase' | 'start' | 'goal'
const sample = [
  '.................',
  '..###......#.....',
  '....#..###.#.###.',
  '.#..#..#...#...#.',
  '.S.....555.....G.',
  '...##....#..#....',
  '.#..#..###..###..',
  '.#.....#.........',
  '.................',
]
export function exampleBoard(empty = false): Board {
  const text = sample.join('')
  return {
    width: sample[0].length,
    height: sample.length,
    start: text.indexOf('S'),
    goal: text.indexOf('G'),
    cells: Array.from(text, (c) => (empty ? 1 : c === '#' ? 0 : c === '5' ? 5 : 1)),
  }
}
export function cellName(board: Pick<Board, 'width'>, index: number) {
  return String.fromCharCode(65 + (index % board.width)) + (Math.floor(index / board.width) + 1)
}
export function around(board: Board, i: number) {
  const { width: w, height: h } = board
  const ids: number[] = []
  if (i >= w) ids.push(i - w)
  if (i % w < w - 1) ids.push(i + 1)
  if (i < (h - 1) * w) ids.push(i + w)
  if (i % w) ids.push(i - 1)
  return ids
}
export function paint(board: Board, brush: Brush, at: number, weight: number): Board {
  if (at === board.start || at === board.goal || at < 0 || at >= board.cells.length) return board
  if (brush === 'start' || brush === 'goal') {
    if (board.cells[at] !== 1) return board
    return { ...board, [brush]: at, seed: undefined }
  }
  const value = brush === 'wall' ? 0 : brush === 'erase' ? 1 : weight
  if (board.cells[at] === value) return board
  const cells = board.cells.slice()
  cells[at] = value
  return { ...board, cells, seed: undefined }
}
// Điền cả những ô con trỏ đã lướt qua giữa hai sự kiện pointermove.
export function stroke(board: Board, brush: Brush, from: number, to: number, weight: number) {
  if (brush === 'start' || brush === 'goal' || from === to) return paint(board, brush, to, weight)
  const w = board.width,
    x = from % w,
    y = Math.floor(from / w)
  const dx = (to % w) - x,
    dy = Math.floor(to / w) - y
  const n = Math.max(Math.abs(dx), Math.abs(dy))
  for (let i = 0; i <= n; i++) {
    const at = Math.round(y + (dy * i) / n) * w + Math.round(x + (dx * i) / n)
    board = paint(board, brush, at, weight)
  }
  return board
}
// DFS ngẫu nhiên trên các ô cách nhau hai bước, phá tường nối từng cặp.
// Mỗi ô chỉ được thêm một lần. Mê cung luôn liên thông và có thể tái tạo.
export function maze(seed: number): Board {
  const { width, height } = exampleBoard()
  const cells = Array<number>(width * height).fill(0)
  const board = { width, height, cells, start: 0, goal: cells.length - 1, seed }
  let state = seed + 1
  const stack = [0]
  cells[0] = 1
  while (stack.length) {
    const here = stack.at(-1)!
    const options = around(board, here)
      .map((x) => 2 * x - here)
      .filter(
        (i) =>
          cells[i] === 0 &&
          Math.abs((i % width) - (here % width)) +
            Math.abs(Math.floor(i / width) - Math.floor(here / width)) ===
            2,
      )
    if (!options.length) {
      stack.pop()
      continue
    }
    state = (state * 48271) % 2147483647
    const next = options[state % options.length]
    cells[(here + next) / 2] = cells[next] = 1
    stack.push(next)
  }
  return board
}
