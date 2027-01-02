import { describe, it, expect } from 'vitest'
import { algorithms, graphIds, mlIds } from '../src/library/catalog'
import { numeric, measure } from '../src/compare/compute'
import {
  extra,
  groupFor,
  indexAt,
  initial,
  jobs,
  prepare,
  prepareLanes,
  report,
  requestedGroup,
  sorts,
  span,
  title,
  type Shared,
} from '../src/compare/study'
import { fromSeed } from '../src/simulation/dataset'
import { maze, exampleBoard } from '../src/graph/board'
import { solve, route } from '../src/graph/search'
import { dataset, defaults, sourceFor, train } from '../src/ml/model'

const shared: Shared = { inputs: {}, samples: {}, params: {} }
describe('So sánh trên dữ liệu chung', () => {
  it('chọn đúng bài toán cho mọi thí nghiệm và chỉ cho phép 2–4 cột khác nhau', () => {
    for (const { id } of algorithms) {
      const group = groupFor(id)
      expect(requestedGroup('?from=' + id)).toEqual({ group, id })
      let c = initial(group, shared, id)
      for (let i = 2; i <= 4; i++) {
        const plans = jobs(c)
        expect(plans).toHaveLength(i)
        expect(plans.map((x) => x.id)).toContain(id)
        expect(new Set(plans.map(title)).size).toBe(i)
        const add = extra(c)
        if (!add) break
        c = { ...c, ...add }
      }
      expect(extra(c)).toBeNull()
      const count = group === 'binary' ? 3 : ['cluster', 'searching'].includes(group) ? 2 : 4
      expect(jobs(c)).toHaveLength(count)
    }
    expect(requestedGroup('?topic=ml&task=constructor').group).toBe('binary')
    expect(requestedGroup('?topic=xyz&from=abc').group).toBe('sorting')
  })
  it('giữ nguyên kết quả ở cột hoàn tất trước và khôi phục bước khi tua ngược', () => {
    const lanes = jobs(initial('sorting', shared)).map(prepare)
    const last = span(lanes)
    expect(last).toBe(63)
    expect(indexAt(lanes[0], last)).toBe(33)
    expect(indexAt(lanes[1], last)).toBe(63)
    expect(report(lanes[0], last)).toEqual(report(lanes[0], 33))
    expect(report(lanes[0], 32)).not.toEqual(report(lanes[0], 33))
    expect(indexAt(lanes[1], -3)).toBe(0)
    expect(report(lanes[0], last).stats).toEqual([
      ['So sánh', 17],
      ['Đổi chỗ', 10],
      ['Ghi', 20],
    ])
  })
  it('cả hai phép tìm kiếm dùng chung dãy tăng dần và giữ nguyên dãy của trang gốc', () => {
    const values = [5, 0, 0, 3, 6]
    for (const goal of [0, 6, 4, 99]) {
      const c = initial(
        'searching',
        { ...shared, inputs: { 'linear-search': { values } } },
        'linear-search',
        goal,
      )
      expect(c.numbers.values).toEqual([0, 0, 3, 5, 6])
      const plans = jobs(c)
      for (const p of plans) {
        if (p.kind !== 'numbers') throw Error()
        expect(p.goal).toBe(goal)
        expect(p.values).toBe(c.numbers.values)
        const last = prepare(p).frames.at(-1)!
        if (!('active' in last)) throw Error()
        expect(numeric(p.id, p.values, goal)).toBe(last.kind === 'found' ? last.active[0] : -1)
      }
    }
    expect(values).toEqual([5, 0, 0, 3, 6])
  })
  it('phép đo sắp xếp và hoạt ảnh có cùng kết quả, kể cả giá trị trùng', () => {
    const sets = [
      [0, 0],
      [2, 1],
      [0, 1, 2, 3, 4],
      [9, 8, 7, 3, 1],
      [4, 4, 1, 1, 4, 0],
      ...Array.from({ length: 30 }, (_, i) => fromSeed(String(i), (i % 15) + 2)!.values),
    ]
    for (const values of sets) {
      const copy = values.slice()
      const sorted = values.slice().sort((a, b) => a - b)
      for (const id of sorts) {
        const l = prepare({ kind: 'numbers', values, goal: 1, id })
        if (l.kind !== 'numbers') throw Error()
        expect(l.frames.at(-1)!.items.map((x) => x.value)).toEqual(sorted)
        expect(numeric(id, values.slice(), 0)).toEqual(sorted)
        expect(values).toEqual(copy)
      }
    }
  })
  it('đo thời gian không sửa dữ liệu dùng chung', () => {
    const job = jobs(initial('sorting', shared))[0]
    const copy = structuredClone(job)
    const value = measure(job)
    expect(value.micros).toBeGreaterThan(0)
    expect(value.checksum).toBeGreaterThan(0)
    expect(job).toEqual(copy)
  })
  it('tìm đường không tạo lịch sử vẫn đúng trên bản đồ có trọng số, mê cung và đích bị chặn', () => {
    const blocked = exampleBoard()
    blocked.cells.fill(0)
    blocked.cells[blocked.start] = blocked.cells[blocked.goal] = 1
    for (const board of [
      blocked,
      exampleBoard(),
      exampleBoard(true),
      ...Array.from({ length: 30 }, (_, i) => maze(i)),
    ]) {
      for (const id of graphIds) {
        const path = route(board, id)
        const ref = solve(board, id)
        expect(path.visits).toEqual([])
        expect(path.path).toEqual(ref.path)
        expect(path.cost[board.goal]).toBe(ref.frames.at(-1)!.cost ?? Infinity)
      }
    }
  })
  it('các mô hình trả cùng kết quả dù có hay không tạo khung hình', () => {
    for (const id of mlIds) {
      for (const seed of [0, 1, 3, 17, 99]) {
        for (const rate of [0.01, 0.15, 0.5, 1]) {
          const data = dataset(sourceFor[id], seed)
          const s = { ...defaults(id), rate, median: seed % 2 === 0, curvature: seed === 3 ? 3 : 1 }
          const final = train(id, data, s).at(-1)
          expect(train(id, data, s, false)).toEqual([final])
        }
      }
    }
  })
  it('giới hạn K khi bộ mẫu được chỉnh từ trang hồi quy logistic', () => {
    const data = dataset('binary')
    data.points.length = 4
    const c = initial('binary', {
      ...shared,
      samples: { binary: data },
      params: { knn: { ...defaults('knn'), k: 15 } },
    })
    expect(c.settings.k).toBe(3)
    expect(jobs(c).map(prepare)).toHaveLength(2)
  })
})

it('chỉ tính lại các cột thay đổi và không dùng lại dữ liệu cũ', () => {
  for (const group of [
    'graph',
    'sorting',
    'searching',
    'cluster',
    'binary',
    'line',
    'curve',
  ] as const) {
    const c = initial(group, shared)
    const original = prepareLanes(jobs(c), [])
    const plans = jobs({ ...c, ...extra(c) })
    const next = prepareLanes(plans, original)
    original.forEach((v, i) => expect(next[i]).toBe(v))
    const changed = jobs({
      ...c,
      goal: 32,
      board: exampleBoard(true),
      numbers: { values: [2, 4, 8, 9] },
      data: dataset('binary', 10),
    })
    expect(prepareLanes(changed, next)).toEqual(changed.map(prepare))
  }
})
it('đổi vị trí truy vấn chỉ cần tính lại các láng giềng, cập nhật đúng điểm trên cả hai đồ thị', () => {
  const c = initial('binary', shared)
  const old = prepareLanes(jobs(c), [])
  const plans = jobs({ ...c, data: { ...c.data, query: { x: -1, y: 0.4 } } })
  const next = prepareLanes(plans, old)
  expect(next[0].frames).not.toBe(old[0].frames)
  expect(next[1].frames).toBe(old[1].frames)
  expect(next).toEqual(plans.map(prepare))
})
