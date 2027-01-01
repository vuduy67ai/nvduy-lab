import { describe, expect, it } from 'vitest'
import { makeSteps } from '../src/arrays/steps'
import type { Frame } from '../src/arrays/frame'
import { mergeDetails } from '../src/merge/detail'
import { mergePasses } from '../src/merge/model'
import { arrange, fromSeed } from '../src/simulation/dataset'

const asc = (a: number, b: number) => a - b
const inputs: number[][] = [[0, 99], [99, 0], [0, 1, 0, 99, 0], Array(16).fill(7)]
for (let n = 2; n <= 16; n++) {
  const random = fromSeed(String(31 * n), n)!.values
  inputs.push(random, arrange(random, 'asc'), arrange(random, 'desc'), arrange(random, 'almost'))
}
function valid(frames: Frame[], n: number) {
  let cmp = 0,
    swaps = 0,
    writes = 0
  return frames.every((frame) => {
    if (frame.kind === 'compare') cmp++
    if (frame.kind === 'swap') {
      swaps++
      writes += 2
    }
    if (['shift', 'insert', 'write'].includes(frame.kind)) writes++
    const slots = [...Object.values(frame.pointers), frame.k, frame.hole, ...frame.active]
    return (
      frame.comparisons === cmp &&
      frame.swaps === swaps &&
      frame.writes === writes &&
      slots.every((i) => i === undefined || (Number.isInteger(i) && i >= 0 && i < n)) &&
      frame.items.length === n &&
      frame.message.trim().length > 0
    )
  })
}
describe('Mảng và bộ đếm', () => {
  it('giữ nguyên dữ liệu khi đổi dạng dãy, kể cả khi trùng giá trị', () => {
    for (const input of inputs) {
      const sorted = input.slice().sort(asc)
      const original = Object.freeze(input.slice())
      expect(arrange(original, 'asc')).toEqual(sorted)
      expect(arrange(original, 'desc')).toEqual(sorted.slice().reverse())
      const near = arrange(original, 'almost')
      expect(near.slice().sort(asc)).toEqual(sorted)
      expect(near.filter((x, i) => x !== sorted[i])).toHaveLength(
        sorted[0] === sorted.at(-1) ? 0 : 2,
      )
      expect(near.filter((x, i) => i > 0 && x < near[i - 1])).toHaveLength(
        sorted[0] === sorted.at(-1) ? 0 : 1,
      )
    }
  })
  for (const id of ['bubble-sort', 'insertion-sort', 'selection-sort', 'quick-sort'] as const) {
    it(id + ' khớp từng thao tác và chỉ số với 4 dạng dãy', () => {
      for (const input of inputs) {
        const steps = makeSteps(id, Object.freeze(input.slice()), 0)
        expect(valid(steps, input.length)).toBe(true)
        expect(steps.at(-1)!.items.map((item) => item.value)).toEqual(input.slice().sort(asc))
        if (id === 'quick-sort') {
          expect(steps.every((f) => f.pivot === f.pointers.p)).toBe(true)
          let pivot = 0
          expect(
            steps.every((f) => {
              if (f.kind === 'pivot') pivot = f.items[f.pivot!].value
              return f.pivot === undefined || f.items[f.pivot].value === pivot
            }),
          ).toBe(true)
        }
      }
      const last = makeSteps(id, [3, 1, 2], 0).at(-1)!
      expect([last.comparisons, last.swaps, last.writes]).toEqual([
        id === 'quick-sort' ? 2 : 3,
        id === 'insertion-sort' ? 0 : 2,
        4,
      ])
    })
  }
  it('Insertion Sort chỉ ghi khi có dịch chuyển, giữ thứ tự số trùng', () => {
    expect(makeSteps('insertion-sort', [1, 2, 2, 3], 0).at(-1)!.writes).toBe(0)
    const steps = makeSteps('insertion-sort', [3, 2, 2, 0], 0)
    expect(
      steps.filter((f) => f.hole !== undefined).every((f) => f.items[f.hole!].value === f.key),
    ).toBe(true)
    expect(steps.at(-1)!.items.map((item) => item.id)).toEqual([3, 1, 2, 0])
  })
  it('Merge Sort khớp từng lượt về ID, số lần ghi, so sánh và thứ tự khi trùng', () => {
    for (const input of inputs) {
      const passes = mergePasses(input)
      const { frames, ends } = mergeDetails(input)
      expect(valid(frames, input.length)).toBe(true)
      expect(ends).toHaveLength(passes.length)
      expect(ends.at(-1)).toBe(frames.length - 1)
      let comparisons = 0
      passes.forEach((pass, i) => {
        comparisons += pass.comparisons
        const end = frames[ends[i]]
        expect(end.items).toEqual(pass.items)
        expect([end.comparisons, end.swaps, end.writes]).toEqual([comparisons, 0, input.length * i])
        if (i > 0) expect(end.output).toEqual(pass.items)
      })
      expect(
        frames.every(
          (f) =>
            f.kind !== 'write' ||
            (f.output!.length === f.k! + 1 && f.output![f.k!].id === f.items[f.active[0]].id),
        ),
      ).toBe(true)
      expect(frames.at(-1)!.items).toEqual(
        input.map((value, id) => ({ value, id })).sort((a, b) => a.value - b.value),
      )
    }
    expect(mergeDetails([4, 2, 3, 1]).frames.at(-1)).toMatchObject({
      comparisons: 5,
      swaps: 0,
      writes: 8,
    })
  })
  for (const id of ['linear-search', 'binary-search'] as const) {
    it(id + ' chỉ đếm các lần xét giá trị và giữ đúng thứ tự dãy tìm kiếm', () => {
      for (const input of inputs) {
        const expected = id === 'linear-search' ? input : input.slice().sort(asc)
        for (const goal of [0, 99, input[0], input.at(-1)!]) {
          const frames = makeSteps(id, Object.freeze(input.slice()), goal)
          expect(valid(frames, input.length)).toBe(true)
          expect(
            frames.every(
              (f) => !f.writes && !f.swaps && f.items.every((x, i) => x.value === expected[i]),
            ),
          ).toBe(true)
          const last = frames.at(-1)!
          expect(last.kind).toBe(expected.includes(goal) ? 'found' : 'absent')
          if (last.kind === 'found') expect(expected[last.active[0]]).toBe(goal)
        }
      }
    })
  }
})
