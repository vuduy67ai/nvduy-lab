import { describe, it, expect } from 'vitest'
import { program, languages, type Language } from '../src/inspect/source'
import { timeline, type Input } from '../src/inspect/model'
import { cases } from './cases'
import { mergePasses } from '../src/merge/model'
import { makeSteps } from '../src/arrays/steps'
import { solve } from '../src/graph/search'
import { exampleBoard } from '../src/graph/board'
import { graphIds } from '../src/library/catalog'
import { dataset, defaults, train } from '../src/ml/model'
const data = cases()
const variants: Input[] = [{ type: 'passes', id: 'merge-sort', frames: mergePasses([4, 2, 3, 1]) }]
for (const id of ['binary-search', 'linear-search'] as const) {
  variants.push({ type: 'array', id, goal: 99, frames: makeSteps(id, [0, 1, 2], 99) })
}
for (const id of graphIds) {
  const board = exampleBoard()
  board.cells = board.cells.map((_, i) => Number(i === board.start || i === board.goal))
  variants.push({ type: 'grid', id, trace: solve(board, id), board })
}
for (const [x, rate] of [
  [-3.8, 1],
  [-2, 1],
  [0, 0.01],
]) {
  const id = 'gradient-descent'
  const s = { ...defaults(id), rate, steps: 10 }
  const d = { ...dataset('curve'), query: { x, y: 0 } }
  variants.push({ type: 'model', id, settings: s, data: d, frames: train(id, d, s) })
}
describe('Mã nguồn và lịch sử', () => {
  it('mỗi thuật toán đều có mặt', () => expect(new Set(data.map((x) => x.id)).size).toBe(17))
  for (const lang of Object.keys(languages) as Language[]) {
    it('từng thao tác trỏ đúng một dòng ' + lang, () => {
      for (const input of [...data, ...variants]) {
        const listing = program(input, lang)
        const { events } = timeline(input)
        expect(listing.text).not.toMatch(/@\w+|undefined\)|NaN/)
        for (const tag of new Set(events.map((e) => e.tag))) {
          const offset = listing.offsets[tag]
          expect(listing.lines[offset], input.id + ' ' + tag).toBeTruthy()
          expect(listing.text.split('\n')[offset + listing.first - 1]).toBe(listing.lines[offset])
        }
      }
    })
  }
  it('tua ngược qua nhiều mốc giữ đúng giá trị mảng và từng lời gọi', () => {
    for (const input of data) {
      if (input.type !== 'array') continue
      const h = timeline(input)
      for (let i = h.events.length - 1; i >= 0; i--) {
        const f = input.frames[i],
          s = h.at(i)
        expect(s.vars.a).toBe(
          '[' + f.items.map((a, j) => (f.hole === j ? '·' : a.value)).join(', ') + ']',
        )
        expect(s.stack.slice(1)).toEqual(f.calls ?? [])
        if (f.pointers.i !== undefined) expect(s.vars.i).toBe(String(f.pointers.i))
        s.vars.a = 'test'
        expect(h.at(i).vars.a).not.toBe('test')
      }
      expect(() => h.at(-1)).toThrow()
    }
  })
  it('độ sâu stack DFS khớp quá trình quay lui, bỏ hết lời gọi visit khi tô đường', () => {
    const board = exampleBoard()
    const trace = solve(board, 'dfs')
    const h = timeline({ type: 'grid', id: 'dfs', board, trace })
    trace.visits.forEach((v, i) => {
      const state = h.at(i + 1)
      expect(state.stack).toHaveLength(v.depth + 2)
      expect(state.stack.at(-1)).toBe('visit(' + state.vars.u + ')')
    })
    expect(h.at(h.events.length - 1).stack).toEqual(['dfs()'])
  })
  it('chuyển từ theo lượt sang từng bước giữ cùng dữ liệu chạy thử', () => {
    const detail = data.find((c) => c.id === 'merge-sort')!
    if (detail.type !== 'array') throw Error()
    const values = detail.frames[0].items.map((x) => x.value)
    const overview: Input = { type: 'passes', id: 'merge-sort', frames: mergePasses(values) }
    const listing = program(overview, 'py')
    expect(listing.text).toEqual(program(detail, 'py').text)
    expect(listing.offsets.merging).toBeGreaterThan(0)
  })
  it('mã JavaScript chạy thật cho đúng kết quả của mô hình học máy', () => {
    for (const id of ['logistic-regression', 'neural-network', 'knn'] as const) {
      const settings = { ...defaults(id), holdout: true, hidden: 3 }
      const data = dataset('binary', 42, 3, 'ring')
      const frames = train(id, data, settings)
      const { text } = program({ type: 'model', id, settings, data, frames }, 'js')
      const printed: unknown[] = []
      new Function('console', text)({ log: (v: unknown) => printed.push(v) })
      const last = frames.at(-1)!
      if (last.kind === 'neighbors') expect(printed).toEqual(['AB'[last.decision!]])
      else {
        const expected =
          last.kind === 'net' ? last.weights : 'v' in last ? [last.w, last.v, last.b] : []
        const actual = printed[0] as number[]
        expect(actual).toHaveLength(expected.length)
        actual.forEach((v, i) => expect(v).toBeCloseTo(expected[i], 9))
      }
    }
  })
  it('lịch sử bằng 0 khi chưa chạy, khung cuối đúng cả sau 200 vòng', () => {
    const id = 'logistic-regression'
    const settings = { ...defaults(id), rate: 0.01, steps: 200 }
    const data = dataset('binary', 6)
    const frames = train(id, data, settings)
    const h = timeline({ type: 'model', id, settings, data, frames })
    for (const i of [0, 16, 63, 123, 199, 200, 32, 0]) expect(h.at(i).vars.t).toBe(String(i))
  })
})
