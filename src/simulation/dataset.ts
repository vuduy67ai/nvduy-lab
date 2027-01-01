export interface DataSet {
  values: number[]
  seed?: string
}

export function randomSeed() {
  return String(100000 + Math.floor(Math.random() * 900000))
}

// Cho phép dán mã đầy đủ (độ dài-seed) để khôi phục dãy trên thuật toán khác.
export function fromSeed(raw: string, count: number, sorted = false): Required<DataSet> | null {
  const parts = /^(?:(\d{1,2})-)?(\d{1,9})$/.exec(raw.trim())
  if (!parts) return null
  const size = parts[1] ? Number(parts[1]) : count
  if (!Number.isInteger(size) || size < 2 || size > 16) return null
  const seed = Number(parts[2])
  let cursor = seed + 1
  // Park–Miller. Giữ công thức ổn định để các mã cũ luôn cho cùng kết quả.
  const values = Array.from({ length: size }, () => {
    cursor = (cursor * 48271) % 2147483647
    return cursor % 100
  })
  if (sorted) values.sort((a, b) => a - b)
  return { values, seed: size + '-' + seed }
}

export type Preset = 'asc' | 'desc' | 'almost'
// Giữ lại độ dài và các giá trị, kể cả số trùng. Dãy gần tăng dần
// được tạo bằng cách đổi đúng một cặp liền kề có hai giá trị khác nhau.
export function arrange(values: readonly number[], preset: Preset) {
  const result = [...values].sort((a, b) => a - b)
  if (preset === 'desc') return result.reverse()
  if (preset === 'almost') {
    const middle = Math.floor(result.length / 2)
    for (let step = 0; step < result.length - 1; step++) {
      const i = (middle - 1 + step) % (result.length - 1)
      if (result[i] !== result[i + 1]) {
        ;[result[i], result[i + 1]] = [result[i + 1], result[i]]
        break
      }
    }
  }
  return result
}
