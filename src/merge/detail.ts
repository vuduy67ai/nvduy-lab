import { mergePasses } from './model'
import type { Frame } from '../arrays/frame'

export interface MergeFrame extends Frame {
  pass: number
}
export function mergeDetails(values: readonly number[]) {
  const lastPass = Math.ceil(Math.log2(values.length))
  const frames: MergeFrame[] = []
  const ends = [0]
  let comparisons = 0,
    writes = 0
  const passes = mergePasses(values, ({ kind, source, output, i, j, chosen, pass, start, end }) => {
    const n = source.length
    const v = source[chosen].value
    const k = output.length - (kind === 'write' ? 1 : 0)
    let message: string
    if (kind === 'compare' && i !== undefined && j !== undefined) {
      comparisons++
      message =
        source[i].value === source[j].value
          ? 'Hai đầu dãy đều bằng ' + v + '. Chọn bên trái trước để giữ thứ tự ban đầu.'
          : 'So sánh ' +
            source[i].value +
            ' và ' +
            source[j].value +
            '. Chọn ' +
            v +
            ' để ghi vào ô ' +
            k +
            '.'
    } else {
      writes++
      message =
        (i === undefined || j === undefined ? 'Chỉ còn một nhóm có dữ liệu. ' : '') +
        'Ghi ' +
        v +
        ' từ ô ' +
        chosen +
        ' vào ô ' +
        k +
        ' của mảng đích.'
    }
    frames.push({
      kind,
      pass,
      message,
      items: source,
      output: output.slice(),
      k,
      range: [start, end - 1],
      pointers: { i, j },
      active: kind === 'compare' ? [i!, j!] : [chosen],
      comparisons,
      writes,
      swaps: 0,
    })
    if (output.length === n) {
      // Vị trí 0 dành cho trạng thái đầu, được thêm sau khi sinh xong các lượt.
      ends.push(frames.length + 1)
      frames.push({
        kind: pass === lastPass ? 'done' : 'merged',
        pass,
        items: output,
        output,
        message:
          'Kết thúc lượt ' +
          pass +
          '. ' +
          (pass === lastPass
            ? 'Toàn bộ dãy đã được sắp xếp.'
            : 'Dùng kết quả này làm đầu vào cho lượt tiếp theo.'),
        active: [],
        pointers: {},
        range: [0, n - 1],
        comparisons,
        writes,
        swaps: 0,
      })
    }
  })
  frames.unshift({
    kind: 'start',
    pass: 0,
    items: passes[0].items,
    pointers: {},
    active: [],
    range: [0, values.length - 1],
    comparisons: 0,
    writes: 0,
    swaps: 0,
    message: 'Bắt đầu với các nhóm một phần tử. Trộn từng cặp nhóm liền kề từ trái sang phải.',
  })
  return { frames, ends, passes }
}
