import { it, expect, describe } from 'vitest'
import { algorithms } from '../src/library/catalog'
import { capture, readHash, routeOf, hashOf, parse } from '../src/share/format'
import { initial, extra, groupFor, prepare, jobs, type Group } from '../src/compare/study'
import { predict } from '../src/learn/quiz'
import { lessons } from '../src/learn/lessons'
import { mergePasses } from '../src/merge/model'
import { makeSteps } from '../src/arrays/steps'
import { fromSeed } from '../src/simulation/dataset'
import { exampleBoard } from '../src/graph/board'
import { solve } from '../src/graph/search'
import { train, dataset, defaults } from '../src/ml/model'
import type { Input } from '../src/inspect/model'

const shared = { inputs: {}, samples: {}, params: {} }
const groups: Group[] = ['sorting', 'searching', 'graph', 'line', 'curve', 'binary', 'cluster']
function examples() {
  const inputs: Input[] = []
  for (const { id } of algorithms) {
    const plan = jobs(initial(groupFor(id), shared, id)).find((x) => x.id === id)!
    const lane = prepare(plan)
    if (lane.kind === 'graph')
      inputs.push({ type: 'grid', id: lane.job.id, board: lane.job.board, trace: lane.trace })
    else if (lane.kind === 'model')
      inputs.push({
        type: 'model',
        id: lane.job.id,
        settings: lane.job.s,
        data: lane.job.data,
        frames: lane.frames,
      })
    else
      inputs.push({
        type: 'array',
        id: lane.job.id,
        frames: lane.frames,
        goal: id.endsWith('search') ? 7 : undefined,
      })
  }
  const settings = { ...defaults('k-means'), median: true }
  const data = dataset('cluster')
  inputs.push({
    type: 'model',
    id: 'k-means',
    settings,
    data,
    frames: train('k-means', data, settings),
  })
  inputs.push({ type: 'passes', id: 'merge-sort', frames: mergePasses([8, 4, 3, 3, 1]) })
  return inputs
}
describe('Bài học và câu hỏi theo mô phỏng', () => {
  it('đủ nội dung và mỗi bước chưa kết thúc có một đáp án duy nhất', () => {
    const list = examples()
    expect(list).toHaveLength(19)
    for (const input of list) {
      const lesson = lessons[input.id]
      expect(Object.values(lesson).every((s) => s.length > 4)).toBe(true)
      const n = input.type === 'grid' ? input.trace.frames.length : input.frames.length
      for (let i = 0; i < n - 1; i++) {
        const q = predict(input, i)!
        expect(q.answer).toBeTruthy()
        expect(q.options).toContain(q.answer)
        expect(q.explanation.length).toBeGreaterThan(5)
        expect(q.options.length).toBeGreaterThan(1)
        expect(new Set(q.options).size).toBe(q.options.length)
        expect(q.options.every(Boolean)).toBe(true)
      }
      expect(predict(input, n - 1)).toBeNull()
    }
  })
  it('kết quả phụ thuộc dữ liệu đang dùng và chỉ số bắt đầu từ 0', () => {
    for (const n of [2, 9, 16]) {
      const frames = makeSteps('binary-search', Array(n).fill(2), 3)
      const q = predict({ type: 'array', id: 'binary-search', frames, goal: 3 }, 0)!
      expect(q.answer).toBe(String(Math.floor((n - 1) / 2)))
    }
    const board = exampleBoard()
    board.cells.fill(0)
    board.cells[board.start] = board.cells[board.goal] = 1
    expect(predict({ type: 'grid', board, id: 'bfs', trace: solve(board, 'bfs') }, 1)?.answer).toBe(
      'Không có đường',
    )
  })
})
describe('Dữ liệu chia sẻ', () => {
  it('khôi phục cấu hình đơn bằng cả JSON và URL, gồm chế độ xem', () => {
    for (const input of examples()) {
      const v = capture(input, input.type === 'passes' ? 1.25 : 1, 1.5, {
        numbered: true,
        guides: false,
      })
      expect(parse(JSON.stringify(v))).toEqual(v)
      expect(readHash(hashOf(v), routeOf(v))).toEqual(v)
    }
  })
  it('bảng so sánh giữ đúng lựa chọn và dữ liệu ở cả bảy nhóm', () => {
    for (const group of groups) {
      let c = initial(group, shared)
      c = { ...c, ...extra(c) }
      c = { ...c, ...extra(c) }
      const parsed = parse(JSON.stringify(capture(c, 3, 2)))
      const next = { ...initial(group, shared), ...JSON.parse(JSON.stringify(parsed)) }
      expect(jobs(next)).toEqual(jobs(c))
      expect(readHash(hashOf(parsed), '/so-sanh')).toEqual(parsed)
    }
  })
  it('mở được liên kết cũ chưa có số nơ-ron và tập kiểm tra', () => {
    const v = capture(initial('binary', shared), 0, 1)
    const { hidden, holdout, ...old } = v.settings!
    expect([hidden, holdout]).toEqual([4, false])
    expect(parse(JSON.stringify({ ...v, settings: old }))).toEqual(v)
  })
  it('giữ kiểu mẫu, tập kiểm tra và thứ tự cột khi so sánh ba mô hình', () => {
    let c = initial('binary', shared, 'neural-network')
    expect(c.picks).toEqual(['logistic-regression', 'neural-network'])
    expect(c.data.shape).toBe('ring')
    expect(c.settings).toMatchObject({ holdout: true, hidden: 4, steps: 100, k: 5 })
    c = { ...c, ...extra(c) }
    const v = parse(JSON.stringify(capture(c, 3, 1)))
    expect(v.picks).toEqual(c.picks)
    expect(v.data).toEqual(c.data)
    expect(v.settings).toEqual(c.settings)
    for (const bad of [
      { ...v, settings: { ...c.settings, hidden: 5 } },
      { ...v, settings: { ...c.settings, holdout: 'x' } },
      { ...v, data: { ...c.data, shape: 'toString' } },
      { ...v, picks: ['knn'] },
      { ...v, data: { ...c.data, points: c.data.points.slice(0, 6) } },
    ])
      expect(() => parse(JSON.stringify(bad))).toThrow()
  })
  it('giữ nguyên dữ liệu lớn nhất xuất ra và dãy sinh từ seed', () => {
    const c = initial('cluster', shared)
    const points = Array.from({ length: 500 }, (_, i) => c.data.points[i % 72])
    const snap = capture({ ...c, data: { ...c.data, points } }, 2, 1)
    expect(readHash(hashOf(snap), '/so-sanh').data?.points).toEqual(points)
    const numbers = fromSeed('16-204', 16, true)!
    const seed = capture({ ...initial('searching', shared), numbers }, 2, 1)
    expect(parse(JSON.stringify(seed)).numbers).toEqual(numbers)
  })
  it('loại dữ liệu sai, giới hạn kích thước và không sao chép trường tùy ý', () => {
    const a = capture(initial('sorting', shared), 0, 1)
    const graph = capture(initial('graph', shared), 0, 1)
    const b = capture(initial('binary', shared), 0, 1)
    const invalid = [
      null,
      [],
      {},
      { ...a, version: 42 },
      { ...a, speed: 200 },
      { ...a, step: -1 },
      { ...a, numbers: { values: [1, 222] } },
      { ...a, picks: ['dfs', 'knn'] },
      { ...a, picks: ['merge-sort', 'merge-sort'] },
      { ...graph, board: { ...graph.board, goal: -1 } },
      { ...graph, board: { ...graph.board, cells: [] } },
      { ...b, settings: { ...b.settings, k: 2 } },
      { ...b, data: { ...b.data, query: { x: 999, y: 0 } } },
      { ...b, data: { ...b.data, points: Array(125).fill({ x: 0, y: 0, label: 1 }) } },
    ]
    for (const x of invalid) expect(() => parse(JSON.stringify(x))).toThrow()
    expect(() => parse(' '.repeat(150000))).toThrow()
    expect(() => readHash('#lab=bad!', '/so-sanh')).toThrow()
    expect(() => readHash(hashOf(b), '/graph/bfs')).toThrow()
    expect(parse(JSON.stringify({ ...a, unknownField: 'test' }))).not.toHaveProperty('unknownField')
  })
})
