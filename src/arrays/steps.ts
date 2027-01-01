import type { ArrayId } from '../library/catalog'
import type { Kind, Pointers, Frame } from './frame'
import type { Item } from '../merge/model'

export const sample = [8, 3, 5, 1, 9, 4, 2, 7, 6]
export function ordered(values: readonly number[]) {
  return [...values].sort((a, b) => a - b)
}

export function makeSteps(
  id: Exclude<ArrayId, 'merge-sort'>,
  input: readonly number[],
  target: number,
): Frame[] {
  const items = (id === 'binary-search' ? ordered(input) : input).map((value, id) => ({
    value,
    id,
  }))
  const frames: Frame[] = []
  const n = items.length
  let calls: readonly string[] = []
  let comparisons = 0,
    swaps = 0,
    writes = 0
  let range: [number, number] = [0, n - 1]
  const value = (i: number) => items[i].value
  // Bỏ qua thao tác ghi phục vụ việc lưu và phát lại mô phỏng.
  function record(
    kind: Kind,
    message: string,
    pointers: Pointers = {},
    active: number[] = [],
    held?: Item,
  ) {
    if (kind === 'compare') comparisons++
    if (kind === 'swap') {
      swaps++
      writes += 2
    }
    if (kind === 'shift' || kind === 'insert') writes++
    const snapshot = items.slice()
    const hole = held ? pointers.i : undefined
    // Phần tử nằm trong biến tạm vẫn mang ID cũ để theo dõi chuyển động.
    if (held && hole !== undefined) snapshot[hole] = held
    frames.push({
      kind,
      calls,
      message,
      items: snapshot,
      active,
      range,
      comparisons,
      swaps,
      writes,
      pointers,
      pivot: pointers.p,
      hole,
      key: held?.value,
    })
  }
  function swap(i: number, j: number, why: string, pointers: Pointers = { i, j }) {
    if (i === j) return
    const moved = 'Đổi chỗ ' + value(i) + ' và ' + value(j) + '. '
    ;[items[i], items[j]] = [items[j], items[i]]
    record('swap', moved + why, pointers, [i, j])
  }
  if (id === 'linear-search' || id === 'binary-search') {
    const binary = id === 'binary-search'
    record(
      'start',
      binary
        ? 'Dãy đã được sắp xếp. Tìm ' + target + ' bằng cách kiểm tra phần tử giữa đoạn từ L đến R.'
        : 'Tìm ' + target + ' bằng cách lần lượt kiểm tra từng phần tử từ trái sang phải.',
    )
    let lo = 0,
      hi = n - 1
    while (lo <= hi) {
      const mid = binary ? Math.floor((lo + hi) / 2) : lo
      const v = value(mid)
      const pointers = binary ? { L: lo, M: mid, R: hi } : { i: mid }
      range = [lo, hi]
      if (v === target) {
        record(
          'compare',
          'Giá trị ở chỉ số ' + mid + ' bằng ' + target + '. Dừng tìm kiếm.',
          pointers,
          [mid],
        )
        record(
          'found',
          'Tìm thấy ' + target + ' ở chỉ số ' + mid + ' (phần tử thứ ' + (mid + 1) + ').',
          pointers,
          [mid],
        )
        return frames
      }
      const nextLo = !binary || v < target ? mid + 1 : lo
      const nextHi = binary && v > target ? mid - 1 : hi
      const next =
        nextLo > nextHi
          ? 'Không còn phần tử nào cần xét.'
          : binary
            ? 'Thu hẹp phạm vi còn các chỉ số từ ' + nextLo + ' đến ' + nextHi + '.'
            : 'Chuyển sang chỉ số ' + nextLo + '.'
      record(
        'compare',
        'Ở chỉ số ' +
          mid +
          ', ' +
          v +
          (v < target ? ' nhỏ hơn ' : ' lớn hơn ') +
          target +
          '. ' +
          next,
        pointers,
        [mid],
      )
      lo = nextLo
      hi = nextHi
    }
    range = [lo, hi]
    record('absent', 'Không tìm thấy ' + target + ' trong dãy.')
    return frames
  }

  record('start', 'Dãy ban đầu gồm ' + n + ' số. Mục tiêu là sắp xếp từ nhỏ đến lớn.')
  if (id === 'bubble-sort') {
    for (let end = n - 1; end > 0; end--) {
      let changed = false
      range = [0, end]
      for (let i = 0; i < end; i++) {
        const j = i + 1,
          bigger = value(i) > value(j)
        record(
          'compare',
          value(i) +
            (bigger ? ' lớn hơn ' : ' không lớn hơn ') +
            value(j) +
            (bigger ? '. Cần đổi chỗ hai số liền kề.' : '. Giữ nguyên thứ tự.'),
          { i, j },
          [i, j],
        )
        if (bigger) {
          swap(i, j, 'Số lớn hơn dịch sang phải.')
          changed = true
        }
      }
      if (!changed) break
    }
  }
  if (id === 'insertion-sort') {
    for (let end = 1; end < n; end++) {
      range = [0, end]
      const key = items[end]
      let i = end
      while (i > 0) {
        const j = i - 1
        const shift = value(j) > key.value
        record(
          'compare',
          'So sánh khóa ' +
            key.value +
            ' với ' +
            value(j) +
            '. ' +
            (shift
              ? 'Dịch ' + value(j) + ' sang phải.'
              : i === end
                ? 'Khóa đã ở đúng vị trí.'
                : 'Chèn khóa ngay sau số này.'),
          { i, j },
          [i, j],
          i === end ? undefined : key,
        )
        if (!shift) break
        items[i] = items[j]
        i--
        record(
          'shift',
          'Ghi ' +
            value(i + 1) +
            ' vào ô ' +
            (i + 1) +
            '. Ô ' +
            i +
            ' đang trống, khóa ' +
            key.value +
            ' vẫn được giữ riêng.',
          { i, j: i + 1 },
          [i, i + 1],
          key,
        )
      }
      if (i !== end) {
        items[i] = key
        record(
          'insert',
          'Ghi khóa ' + key.value + ' vào ô ' + i + '. Đoạn từ 0 đến ' + end + ' đã có thứ tự.',
          { i },
          [i],
        )
      }
    }
  }
  if (id === 'selection-sort') {
    for (let start = 0; start < n - 1; start++) {
      range = [start, n - 1]
      let min = start
      for (let j = start + 1; j < n; j++) {
        const next = value(j) < value(min) ? j : min
        record(
          'compare',
          'So sánh ' +
            value(min) +
            ' với ' +
            value(j) +
            '. Giá trị nhỏ nhất đã gặp là ' +
            value(next) +
            ' ở chỉ số ' +
            next +
            '.',
          { i: min, j },
          [min, j],
        )
        min = next
      }
      swap(start, min, 'Đưa số nhỏ nhất về đầu đoạn đang xét.')
    }
  }
  if (id === 'quick-sort') {
    function sort(lo: number, hi: number) {
      if (lo >= hi) return
      const parent = calls
      calls = [...parent, 'sort_range(' + lo + ', ' + hi + ')']
      range = [lo, hi]
      const pivot = value(hi)
      let i = lo
      record(
        'pivot',
        'Chọn ' + pivot + ' ở chỉ số ' + hi + ' làm chốt cho đoạn từ ' + lo + ' đến ' + hi + '.',
        { i, p: hi },
        [hi],
      )
      for (let j = lo; j < hi; j++) {
        const left = value(j) <= pivot
        record(
          'compare',
          value(j) +
            (left ? ' không lớn hơn ' : ' lớn hơn ') +
            'chốt ' +
            pivot +
            '. ' +
            (left
              ? i === j
                ? 'Giữ số này trong nhóm bên trái.'
                : 'Chuyển số này đến chỉ số ' + i + '.'
              : 'Giữ số này trong nhóm bên phải.'),
          { i, j, p: hi },
          [j, hi],
        )
        if (left) {
          swap(i, j, 'Mở rộng nhóm bên trái.', { i, j, p: hi })
          i++
        }
      }
      swap(i, hi, 'Chốt ' + pivot + ' đã ở đúng vị trí ' + i + '.', { i, j: hi, p: i })
      sort(lo, i - 1)
      sort(i + 1, hi)
      calls = parent
    }
    sort(0, n - 1)
  }
  range = [0, n - 1]
  record(
    'done',
    'Đã sắp xếp xong. Các số trong dãy lần lượt là ' + items.map((x) => x.value).join(', ') + '.',
  )
  return frames
}
