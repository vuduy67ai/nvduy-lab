import type { GraphId } from '../library/catalog'
import { around, type Board } from './board'

interface Visit {
  cell: number
  cost: number
  depth: number
  h: number
}
export interface GraphFrame {
  phase: 'ready' | 'visit' | 'path' | 'found' | 'absent'
  cell: number
  count: number
  length: number | null
  cost: number | null
}
type Candidate = { cell: number; score: number; h: number; serial: number }
// Hàng đợi ưu tiên ổn định. Khi cùng f, A* ưu tiên ô gần đích hơn.
function first(a: Candidate, b: Candidate) {
  return (a.score - b.score || a.h - b.h || a.serial - b.serial) < 0
}
class Heap {
  private nodes: Candidate[] = []
  push(node: Candidate) {
    let i = this.nodes.length
    while (i > 0) {
      const p = (i - 1) >> 1
      if (!first(node, this.nodes[p])) break
      this.nodes[i] = this.nodes[p]
      i = p
    }
    this.nodes[i] = node
  }
  pop() {
    if (!this.nodes.length) return
    const root = this.nodes[0],
      last = this.nodes.pop()!
    if (this.nodes.length) {
      let i = 0
      while (i * 2 + 1 < this.nodes.length) {
        let child = i * 2 + 1
        if (child + 1 < this.nodes.length && first(this.nodes[child + 1], this.nodes[child]))
          child++
        if (!first(this.nodes[child], last)) break
        this.nodes[i] = this.nodes[child]
        i = child
      }
      this.nodes[i] = last
    }
    return root
  }
}
export function route(board: Board, id: GraphId, record = false) {
  const { cells, start, goal, width: w } = board
  const visits: Visit[] = [],
    rank = new Uint16Array(cells.length)
  const cost = Array<number>(cells.length).fill(Infinity),
    parent = Array<number>(cells.length).fill(-1)
  const depth = Array<number>(cells.length).fill(0)
  cost[start] = 0
  const h = (i: number) =>
    id === 'a-star'
      ? Math.abs((goal % w) - (i % w)) + Math.abs(Math.floor(goal / w) - Math.floor(i / w))
      : 0
  function visit(cell: number) {
    rank[cell] = !record
      ? 1
      : visits.push({ cell, cost: cost[cell], depth: depth[cell], h: h(cell) })
  }
  function link(at: number, next: number) {
    cost[next] = cost[at] + cells[next]
    depth[next] = depth[at] + 1
    parent[next] = at
  }
  if (id === 'bfs') {
    const queue = [start]
    for (let head = 0; head < queue.length; head++) {
      const at = queue[head]
      visit(at)
      if (at === goal) break
      for (const next of around(board, at)) {
        if (!cells[next] || cost[next] !== Infinity) continue
        link(at, next)
        queue.push(next)
      }
    }
  } else if (id === 'dfs') {
    const stack = [start]
    visit(start)
    while (stack.length && rank[goal] === 0) {
      const at = stack.at(-1)!
      const next = around(board, at).find((i) => cells[i] && !rank[i])
      if (next === undefined) {
        stack.pop()
        continue
      }
      link(at, next)
      visit(next)
      stack.push(next)
    }
  } else {
    // Dijkstra có h = 0. Manhattan nhất quán do mỗi bước đi ngang/dọc tốn ít nhất 1.
    const heap = new Heap()
    let serial = 0
    const enqueue = (cell: number) =>
      heap.push({ cell, score: cost[cell] + h(cell), h: h(cell), serial: serial++ })
    enqueue(start)
    for (let item = heap.pop(); item; item = heap.pop()) {
      const at = item.cell
      if (rank[at]) continue
      visit(at)
      if (at === goal) break
      for (const next of around(board, at)) {
        if (!cells[next] || rank[next] || cost[at] + cells[next] >= cost[next]) continue
        link(at, next)
        enqueue(next)
      }
    }
  }
  // Lưu thứ hạng từng ô, không sao chép toàn bộ lưới cho từng bước.
  const path: number[] = []
  if (rank[goal]) {
    for (let cur = goal; cur !== -1; cur = parent[cur]) path.push(cur)
    path.reverse()
  }
  return { visits, rank, path, cost }
}
export function solve(board: Board, id: GraphId) {
  const { start, goal } = board
  const { visits, rank, path, cost } = route(board, id, true)
  const frames: GraphFrame[] = [{ phase: 'ready', cell: start, count: 0, length: null, cost: null }]
  visits.forEach(({ cell }, i) =>
    frames.push({ phase: 'visit', count: i + 1, cell, length: null, cost: null }),
  )
  const count = visits.length
  if (rank[goal]) {
    path.forEach((cell, length) => {
      if (length === 0 && path.length > 1) return
      frames.push({
        phase: cell === goal ? 'found' : 'path',
        cell,
        count,
        length,
        cost: cost[cell],
      })
    })
  } else frames.push({ phase: 'absent', cell: -1, count, length: null, cost: null })
  return { frames, rank, path, visits }
}
export type Trace = ReturnType<typeof solve>
