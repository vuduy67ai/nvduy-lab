import { describe, it, expect } from 'vitest'
import { example, mergePasses, mergeWalk, parseList, shuffle } from '../src/merge/model'
import { makeClock } from '../src/simulation/clock'

describe('Merge Sort', () => {
  it('trộn dãy mẫu trong bốn lượt', () => {
    const passes = mergePasses(example)
    expect(passes.map((p) => p.width)).toEqual([1, 2, 4, 8, 16])
    expect(passes[2].items.map((v) => v.value)).toEqual([
      3, 6, 12, 14, 1, 4, 9, 15, 7, 8, 13, 16, 2, 5, 10, 11,
    ])
    expect(passes[4].items.map((v) => v.value)).toEqual(Array.from({ length: 16 }, (_, k) => k + 1))
  })
  it('đếm so sánh mà bỏ qua phần chép số còn lại', () => {
    expect(mergePasses([3, 1, 2]).map((p) => p.comparisons)).toEqual([0, 1, 2])
    expect(mergePasses([4, 2, 3, 1]).map((p) => p.comparisons)).toEqual([0, 2, 3])
  })
  it('giữ thứ tự số bằng nhau và xử lý nhóm lẻ ở mọi độ dài được hỗ trợ', () => {
    for (let n = 2; n <= 16; n++) {
      const input = Object.freeze(Array.from({ length: n }, (_, i) => (i * 5 + n) % 4))
      const passes = mergePasses(input)
      expect(passes.length).toBe(Math.ceil(Math.log2(n)) + 1)
      for (const { items, width } of passes) {
        const original = input.map((value, id) => ({ value, id }))
        for (let k = 0; k < n; k += width) {
          const expected = original.slice(k, k + width).sort((a, b) => a.value - b.value)
          expect(items.slice(k, k + width)).toEqual(expected)
        }
      }
    }
  })
  it('ưu tiên số bên trái khi hai đầu bằng nhau', () => {
    const states = mergeWalk([2, 5, 8], [1, 5, 7])
    expect(states[3]).toMatchObject({ i: 2, j: 1, out: [1, 2, 5] })
    expect(states.at(-1)?.out).toEqual([1, 2, 5, 5, 7, 8])
    expect(mergeWalk([], [2, 4]).at(-1)?.out).toEqual([2, 4])
  })
  it('chỉ đổi thứ tự khi xáo trộn', () => {
    const input = Object.freeze([4, 4, 0, 2, 3])
    const result = shuffle(input)
    expect(result).not.toEqual(input)
    expect(result.sort()).toEqual([0, 2, 3, 4, 4])
  })
})
describe('Dãy nhập', () => {
  it('cho phép số 0, số 99, dấu phẩy, khoảng trắng và xuống dòng', () => {
    expect(parseList(' 00, 99 2\n03 ')).toEqual([0, 99, 2, 3])
    expect(parseList(example.join(','))).toEqual(example)
  })
  it.each(['', '5', 'c,0', '-5,2', '1.5 6', '100 2', '1e1 5', [...example, 1].join(',')])(
    'từ chối %s',
    (raw) => {
      expect(parseList(raw)).toBeNull()
    },
  )
})
it('chỉ đổi thông tin lượt khi qua mốc, dù vị trí cập nhật liên tục', () => {
  const clock = makeClock(0)
  const phases = new Set<number>()
  const off = clock.subscribe(() => phases.add(clock.phase()))
  for (const value of [0.02, 0.2, 0.8, 1, 1.125]) clock.move(value)
  expect(clock.frame()).toBe(1.125)
  off()
  clock.move(2)
  expect(Array.from(phases)).toEqual([0.5, 1, 1.5])
})
