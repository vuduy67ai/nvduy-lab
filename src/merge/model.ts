import { lookup } from '../library/catalog'
export const example = [14, 6, 12, 3, 15, 9, 4, 1, 13, 7, 16, 8, 11, 2, 10, 5]
export const labPath = lookup('merge-sort').path
export type Item = { id: number; value: number }
export type Pass = { items: Item[]; width: number; comparisons: number; writes: number }
interface MergeAction {
  source: Item[]
  output: Item[]
  kind: 'compare' | 'write'
  pass: number
  i?: number
  j?: number
  chosen: number
  start: number
  end: number
}

// Mỗi lượt đọc từ mảng nguồn và ghi sang một mảng đích. Trang chủ chỉ cần
// các lượt. Trang thực nghiệm dùng thêm callback để theo dõi từng thao tác.
export function mergePasses(
  input: readonly number[],
  observe?: (action: MergeAction) => void,
): Pass[] {
  const passes: Pass[] = [
    { items: input.map((value, id) => ({ value, id })), width: 1, comparisons: 0, writes: 0 },
  ]
  for (let width = 1; width < input.length; width *= 2) {
    const source = passes.at(-1)!.items,
      output: Item[] = []
    let comparisons = 0
    for (let start = 0; start < input.length; start += 2 * width) {
      const mid = Math.min(start + width, input.length),
        end = Math.min(start + 2 * width, input.length)
      let left = start,
        right = mid
      while (left < mid || right < end) {
        const i = left < mid ? left : undefined
        const j = right < end ? right : undefined
        const takeLeft = j === undefined || (i !== undefined && source[i].value <= source[j].value)
        const chosen = takeLeft ? left : right
        if (i !== undefined && j !== undefined) {
          comparisons++
          observe?.({
            kind: 'compare',
            source,
            output,
            pass: passes.length,
            i,
            j,
            chosen,
            start,
            end,
          })
        }
        output.push(source[chosen])
        observe?.({ kind: 'write', source, output, pass: passes.length, i, j, chosen, start, end })
        if (takeLeft) left++
        else right++
      }
    }
    passes.push({ items: output, width: width * 2, comparisons, writes: output.length })
  }
  return passes
}
export function shuffle(values: readonly number[]) {
  const result = values.slice()
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  if (result.every((v, i) => v === values[i])) result.push(result.shift()!)
  return result
}
export function parseList(raw: string) {
  const tokens = raw.trim().split(/[\s,;]+/)
  if (tokens.length < 2 || tokens.length > 16 || tokens.some((t) => !/^\d{1,2}$/.test(t)))
    return null
  return tokens.map(Number)
}
export const fmt = (x: number) => String(x).padStart(2, '0')

// Mỗi bước lấy đúng một số từ đầu dãy trái hoặc phải.
export function mergeWalk(left: number[], right: number[]) {
  let i = 0,
    j = 0
  const out: number[] = []
  const snapshots = []
  while (i < left.length || j < right.length) {
    const a = left[i],
      b = right[j]
    const takeLeft = b === undefined || (a !== undefined && a <= b)
    const why =
      a === undefined
        ? 'Dãy trái đã hết.'
        : b === undefined
          ? 'Dãy phải đã hết.'
          : a === b
            ? 'Hai số bằng nhau, ưu tiên số bên trái.'
            : takeLeft
              ? a + ' nhỏ hơn ' + b + '.'
              : b + ' nhỏ hơn ' + a + '.'
    snapshots.push({
      i,
      j,
      out: out.slice(),
      why: why + ' Lấy ' + (takeLeft ? a : b) + ' từ dãy ' + (takeLeft ? 'trái.' : 'phải.'),
    })
    out.push(takeLeft ? left[i++] : right[j++])
  }
  snapshots.push({
    i,
    j,
    out,
    why: 'Đã trộn xong. Các số trong dãy kết quả đã theo thứ tự tăng dần.',
  })
  return snapshots
}
