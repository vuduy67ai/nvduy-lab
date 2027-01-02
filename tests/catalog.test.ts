import { describe, it, expect } from 'vitest'
import { algorithms, filterLibrary, lookup } from '../src/library/catalog'
import { makeSteps, ordered } from '../src/arrays/steps'

describe('Thư viện', () => {
  it('mỗi đường dẫn xác định một thuật toán', () => {
    expect(new Set(algorithms.map((a) => a.path)).size).toBe(17)
    expect(lookup('merge-sort').path).toBe('/sorting/merge-sort')
  })
  it('hỗ trợ tên tiếng Việt, từ khóa và giao các bộ lọc', () => {
    expect(filterLibrary('NỔI bọt')).toEqual([lookup('bubble-sort')])
    expect(filterLibrary('  SAP XEP NHANH  ')).toEqual([lookup('quick-sort')])
    expect(filterLibrary('chia doi', 'searching', 'medium')).toEqual([lookup('binary-search')])
    expect(filterLibrary('A*')).toEqual([lookup('a-star')])
    expect(filterLibrary('hoc may')).toHaveLength(6)
    expect(filterLibrary('mang no ron')).toEqual([lookup('neural-network')])
    expect(filterLibrary('k nearest')).toEqual([lookup('knn')])
    expect(filterLibrary('', 'graph')).toHaveLength(4)
    expect(filterLibrary('quick-sort', 'searching')).toEqual([])
    expect(filterLibrary('', 'sorting')).toHaveLength(5)
  })
})
describe('Các thí nghiệm mảng', () => {
  for (const algo of ['bubble-sort', 'selection-sort', 'insertion-sort', 'quick-sort'] as const) {
    it(algo + ' sắp xếp đúng và bảo toàn từng phần tử', () => {
      const inputs = [
        [0, 0],
        [1, 2],
        [99, 0],
        [7, 9, 2, 2, 1],
        Array.from({ length: 16 }, (_, i) => 16 - i),
        Array.from({ length: 16 }, (_, i) => i),
        Array(16).fill(3),
      ]
      for (let n = 2; n <= 16; n++)
        inputs.push(Array.from({ length: n }, (_, i) => (i * 7 + n) % 11))
      for (const input of inputs) {
        const expected = ordered(input)
        const frames = makeSteps(algo, Object.freeze(input), 0)
        const last = frames.at(-1)!
        expect(last.items.map((item) => item.value)).toEqual(expected)
        expect(last.kind).toBe('done')
        expect(last.comparisons).toBe(frames.filter((f) => f.kind === 'compare').length)
        expect(last.swaps).toBe(frames.filter((f) => f.kind === 'swap').length)
        expect(
          frames.every(
            (f) =>
              f.items.length === input.length &&
              new Set(f.items.map((x) => x.id)).size === input.length &&
              f.items.every((x) => x.value === input[x.id]),
          ),
        ).toBe(true)
        expect(frames.every((f) => f.active.every((i) => i >= 0 && i < input.length))).toBe(true)
      }
    })
  }
  for (const algo of ['binary-search', 'linear-search'] as const) {
    it(algo + ' tìm đúng chỉ số hoặc xác nhận vắng mặt', () => {
      const data = [8, 1, 9, 11, 0, 0, 4, 99, 6]
      const values = algo === 'binary-search' ? ordered(data) : data
      for (const goal of [8, 1, 0, 6, 11, 99, 37, 5, 98]) {
        const result = makeSteps(algo, data, goal).at(-1)!
        expect(result.kind).toEqual(data.includes(goal) ? 'found' : 'absent')
        if (result.kind === 'found') expect(values[result.active[0]]).toBe(goal)
        expect(result.comparisons).toBeLessThanOrEqual(algo === 'binary-search' ? 4 : data.length)
      }
    })
  }
})
