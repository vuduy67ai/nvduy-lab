import type { ArrayId } from '../library/catalog'
import { route } from '../graph/search'
import { train, sigmoid, logit } from '../ml/model'
import type { Job } from './study'

// Không xây dựng lời giải thích hay các khung hình trong phép đo.
// Hàm sắp xếp nhận bản sao có sẵn. Hai phép tìm kiếm cùng nhận dãy đã sắp xếp.
export function numeric(id: ArrayId, a: number[], goal: number): number | number[] {
  const n = a.length
  function swap(i: number, j: number) {
    const v = a[i]
    a[i] = a[j]
    a[j] = v
  }
  function quick(lo: number, hi: number) {
    if (lo >= hi) return
    const pivot = a[hi]
    let i = lo
    for (let j = lo; j < hi; j++)
      if (a[j] <= pivot) {
        if (i !== j) swap(i, j)
        i++
      }
    if (i !== hi) swap(i, hi)
    quick(lo, i - 1)
    quick(i + 1, hi)
  }
  switch (id) {
    case 'linear-search':
      for (let i = 0; i < n; i++) if (a[i] === goal) return i
      return -1
    case 'binary-search': {
      let low = 0,
        high = n - 1
      while (low <= high) {
        const mid = (low + high) >> 1
        if (a[mid] === goal) return mid
        if (a[mid] < goal) low = mid + 1
        else high = mid - 1
      }
      return -1
    }
    case 'quick-sort':
      quick(0, n - 1)
      break
    case 'insertion-sort':
      for (let end = 1; end < n; end++) {
        const key = a[end]
        let i = end
        while (i > 0 && a[i - 1] > key) {
          a[i] = a[i - 1]
          i--
        }
        if (i !== end) a[i] = key
      }
      break
    case 'selection-sort':
      for (let i = 0; i < n - 1; i++) {
        let j = i
        for (let k = i + 1; k < n; k++) if (a[k] < a[j]) j = k
        if (i !== j) swap(i, j)
      }
      break
    case 'bubble-sort':
      for (let end = n - 1; end > 0; end--) {
        let changed = false
        for (let i = 0; i < end; i++)
          if (a[i] > a[i + 1]) {
            swap(i, i + 1)
            changed = true
          }
        if (!changed) break
      }
      break
    case 'merge-sort':
      for (let width = 1; width < n; width *= 2) {
        const out: number[] = []
        for (let start = 0; start < n; start += 2 * width) {
          const middle = Math.min(start + width, n),
            end = Math.min(start + 2 * width, n)
          let i = start,
            j = middle
          while (i < middle || j < end)
            out.push(j === end || (i < middle && a[i] <= a[j]) ? a[i++] : a[j++])
        }
        a = out
      }
      break
  }
  return a
}

function solveOnce(job: Exclude<Job, { kind: 'numbers' }>) {
  if (job.kind === 'graph') return route(job.board, job.id).path.length
  const final = train(job.id, job.data, job.s, false)[0]
  if (final.kind === 'neighbors') return final.decision!
  if (final.kind === 'binary' || final.kind === 'net') return sigmoid(logit(final, job.data.query))
  return final.loss
}

export function measure(job: Job) {
  let checksum = 0
  function batch(n: number) {
    const arrays =
      job.kind === 'numbers' && !job.id.endsWith('search')
        ? Array.from({ length: n }, () => job.values.slice())
        : null
    const start = performance.now()
    if (job.kind === 'numbers') {
      for (let i = 0; i < n; i++) {
        const result = numeric(job.id, arrays?.[i] ?? job.values, job.goal)
        checksum += typeof result === 'number' ? result : result[0]
      }
    } else {
      for (let i = 0; i < n; i++) checksum += solveOnce(job)
    }
    return performance.now() - start
  }
  // Đồng hồ trình duyệt có thể làm tròn. Hiệu chỉnh theo lô và lấy trung vị.
  batch(4)
  let n = 1
  while (n < 16384) {
    if (batch(n) >= 2 && batch(n) >= 2) break
    n *= 2
  }
  const times = Array.from({ length: 5 }, () => (batch(n) * 1000) / n).sort((a, b) => a - b)
  return { micros: times[2] || null, checksum }
}
