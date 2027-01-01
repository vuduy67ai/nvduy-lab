import type { MLId } from '../library/catalog'
export type XY = { x: number; y: number }
export type Sample = XY & { label: 0 | 1 }
export type Data = { points: Sample[]; query: XY; seed?: number }
export type Source = 'cluster' | 'binary' | 'line' | 'curve'
export const sourceFor: Record<MLId, Source> = {
  'k-means': 'cluster',
  knn: 'binary',
  'linear-regression': 'line',
  'logistic-regression': 'binary',
  'gradient-descent': 'curve',
}
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
export function round(n: number, digits = 2) {
  const factor = 10 ** digits
  return String(Math.round(n * factor) / factor).replace('.', ',')
}
export function dataset(source: Source, seed = 42, k = 3): Data {
  let state = seed + 1
  function random() {
    state = (state * 48271) % 2147483647
    return state / 2147483647
  }
  const jitter = () => random() + random() + random() - 1.5
  const points: Sample[] = []
  const push = (x: number, y: number, label: 0 | 1 = 0) =>
    points.push({ x: clamp(x, -4.76, 4.76), y: clamp(y, -2.26, 2.26), label })
  if (source === 'cluster') {
    // Bộ sinh ba cụm của portfolio 8.9.Last R2, chuyển sang hệ trục của Lab.
    const centers =
      k === 3
        ? [
            [-3, -0.58],
            [0, 0.88],
            [3, -0.58],
          ]
        : Array.from({ length: k }, (_, i) => {
            const theta = (i * 2 * Math.PI) / k + 0.25
            return [3.48 * Math.cos(theta), 1.48 * Math.sin(theta)]
          })
    for (let i = 0; i < 72; i++) {
      const [cx, cy] = centers[i % k]
      push(cx + 1.42 * jitter(), cy + 1.06 * jitter())
    }
  } else if (source === 'binary') {
    for (let i = 0; i < 44; i++) {
      const label = i % 2 === 0 ? 0 : 1
      const sign = label === 0 ? -1 : 1
      push(sign * 1.55 + 2.95 * jitter(), sign * 0.51 + 1.88 * jitter(), label)
    }
  } else if (source === 'line') {
    for (let i = 0; i < 26; i++) {
      const x = random() * 9.3 - 4.65
      push(x, 0.38 * x + 0.24 + 0.8 * jitter())
    }
  }
  return { seed, points, query: source === 'curve' ? { x: -3.8, y: 0 } : { x: 0.48, y: 0.26 } }
}

export type Settings = {
  k: number
  median: boolean
  rate: number
  steps: number
  curvature: number
  target: number
}
export const defaults = (id: MLId): Settings => ({
  k: id === 'knn' ? 5 : 3,
  median: false,
  rate: id === 'gradient-descent' ? 0.15 : id === 'logistic-regression' ? 0.5 : 0.3,
  steps: 60,
  curvature: 1,
  target: 1,
})
export const distance2 = (a: XY, b: XY) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2
const manhattan = (a: XY, b: XY) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
function medianOf(group: XY[], axis: 'x' | 'y') {
  const sorted = group.map((p) => p[axis]).sort((a, b) => a - b)
  const n = sorted.length
  return (sorted[(n - 1) >> 1] + sorted[n >> 1]) / 2
}
export type Phase =
  | 'ready'
  | 'assign'
  | 'move'
  | 'stable'
  | 'neighbor'
  | 'vote'
  | 'update'
  | 'limit'
  | 'outside'
  | 'cycle'
type Base = { phase: Phase; iteration: number }
export type Cluster = Base & {
  kind: 'cluster'
  centers: XY[]
  labels: number[]
  loss: number
  changes: number
}
export type Neighbors = Base & {
  kind: 'neighbors'
  nearest: number[]
  a: number
  b: number
  radius: number
  decision: 0 | 1 | null
}
export type Fit = Base & {
  kind: 'line' | 'binary'
  w: number
  v: number
  b: number
  loss: number
  correct: number
}
export type Curve = Base & { kind: 'curve'; w: number; loss: number; slope: number }
export type Frame = Cluster | Neighbors | Fit | Curve
// Lloyd, với biến thể L1 của bản gốc. Tách bước gán điểm và cập nhật tâm để tua độc lập.
export function clusters(points: XY[], k: number, median = false, recordSteps = true): Cluster[] {
  if (!Number.isInteger(k) || k < 1 || k > points.length) throw Error('Số tâm không hợp lệ')
  const dist = median ? manhattan : distance2
  let centers: XY[] = points.slice(0, k).map(({ x, y }) => ({ x, y }))
  const frames: Cluster[] = []
  let prior: number[] = []
  for (let iteration = 0; iteration <= 100; iteration++) {
    const groups: XY[][] = Array.from({ length: k }, () => [])
    const labels = points.map((p) => {
      let best = 0
      let min = dist(p, centers[0])
      for (let j = 1; j < k; j++) {
        const d = dist(p, centers[j])
        if (d < min) {
          best = j
          min = d
        }
      }
      groups[best].push(p)
      return best
    })
    const changes = labels.reduce((n, l, i) => n + Number(l !== prior[i]), 0)
    const record = (phase: Phase) =>
      frames.push({
        kind: 'cluster',
        phase,
        iteration,
        centers,
        labels,
        changes,
        loss: points.reduce((s, p, i) => s + dist(p, centers[labels[i]]), 0),
      })
    if (iteration === 0) {
      if (recordSteps) record('ready')
      prior = labels
      continue
    }
    if (iteration > 1 && !changes) {
      record('stable')
      break
    }
    if (recordSteps) record('assign')
    centers = groups.map((g, i) => {
      if (!g.length) return centers[i]
      const axis = (a: 'x' | 'y') =>
        median ? medianOf(g, a) : g.reduce((s, p) => s + p[a], 0) / g.length
      return { x: axis('x'), y: axis('y') }
    })
    if (recordSteps || iteration === 100) record(iteration === 100 ? 'limit' : 'move')
    prior = labels
  }
  return frames
}
// K lẻ và hai lớp. Các điểm cách đều được xét theo thứ tự nhập.
export function neighbors(points: Sample[], query: XY, k: number, recordSteps = true): Neighbors[] {
  if (k < 1 || k > points.length || k % 2 !== 1)
    throw Error('K phải là số lẻ trong phạm vi bộ dữ liệu')
  const order = points
    .map((p, index) => ({ index, d: distance2(p, query) }))
    .sort((a, b) => a.d - b.d || a.index - b.index)
    .slice(0, k)
  if (!recordSteps) {
    const nearest = order.map((x) => x.index)
    const b = nearest.reduce((sum, i) => sum + points[i].label, 0)
    return [
      {
        kind: 'neighbors',
        phase: 'vote',
        iteration: k,
        nearest,
        a: k - b,
        b,
        radius: Math.sqrt(order[k - 1].d),
        decision: b > k / 2 ? 1 : 0,
      },
    ]
  }
  const frames: Neighbors[] = [
    {
      kind: 'neighbors',
      phase: 'ready',
      iteration: 0,
      nearest: [],
      radius: 0,
      a: 0,
      b: 0,
      decision: null,
    },
  ]
  for (const { index, d } of order) {
    const last = frames.at(-1)!
    const b = last.b + points[index].label
    const nearest = [...last.nearest, index]
    frames.push({
      kind: 'neighbors',
      phase: 'neighbor',
      iteration: nearest.length,
      nearest,
      radius: Math.sqrt(d),
      a: nearest.length - b,
      b,
      decision: null,
    })
  }
  const last = frames.at(-1)!
  frames.push({ ...last, phase: 'vote', decision: last.a > last.b ? 0 : 1 })
  return frames
}

export const sigmoid = (z: number) =>
  z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z))
export const score = (f: Pick<Fit, 'w' | 'v' | 'b'>, p: XY) => f.w * p.x + f.v * p.y + f.b

// Hồi quy tuyến tính dùng x/5 để cùng một tốc độ học vẫn ổn định khi kéo điểm.
// Hệ số được đổi về trục x gốc khi hiển thị. Logistic dùng trực tiếp hai đặc trưng x,y.
export function fit(
  points: Sample[],
  binary: boolean,
  rate: number,
  steps: number,
  recordSteps = true,
): Fit[] {
  if (!points.length) throw Error('Cần dữ liệu')
  let wx = 0,
    v = 0,
    b = 0
  const n = points.length
  const frames: Fit[] = []
  for (let iteration = 0; iteration <= steps; iteration++) {
    let loss = 0,
      correct = 0,
      dx = 0,
      dy = 0,
      db = 0
    for (const p of points) {
      const x = binary ? p.x : p.x / 5
      const z = wx * x + v * p.y + b
      const delta = binary ? sigmoid(z) - p.label : 2 * (z - p.y)
      if (binary) {
        loss += Math.max(z, 0) - z * p.label + Math.log1p(Math.exp(-Math.abs(z)))
        correct += Number(Number(z >= 0) === p.label)
        dy += delta * p.y
      } else loss += (z - p.y) ** 2
      dx += delta * x
      db += delta
    }
    const stable = Math.hypot(dx, dy, db) / n < 1e-4
    if (recordSteps || iteration === steps || (stable && iteration > 0))
      frames.push({
        kind: binary ? 'binary' : 'line',
        phase: !iteration ? 'ready' : stable ? 'stable' : iteration === steps ? 'limit' : 'update',
        iteration,
        w: binary ? wx : wx / 5,
        v,
        b,
        correct,
        loss: loss / n,
      })
    if (stable && iteration > 0) break
    wx -= (rate * dx) / n
    v -= (rate * dy) / n
    b -= (rate * db) / n
  }
  return frames
}
export function descent(
  start: number,
  { rate, steps, curvature: a, target }: Settings,
  recordSteps = true,
): Curve[] {
  const frames: Curve[] = []
  let w = start,
    previous = 0,
    before = 0
  for (let iteration = 0; iteration <= steps; iteration++) {
    const slope = 2 * a * (w - target)
    const loss = a * (w - target) ** 2
    const next = w - rate * slope
    const phase: Phase =
      iteration === 0
        ? 'ready'
        : Math.abs(slope) < 0.0001
          ? 'stable'
          : iteration >= 2 && Math.abs(w - before) < 1e-10
            ? 'cycle'
            : iteration === steps
              ? 'limit'
              : 'update'
    if (recordSteps || (phase !== 'ready' && phase !== 'update'))
      frames.push({ kind: 'curve', phase, iteration, w, loss, slope })
    if (phase !== 'ready' && phase !== 'update') break
    // Giữ cả bước đầu vượt miền để bộ phát luôn có trạng thái kết thúc.
    if (Math.abs(next) > 5) {
      frames.push({
        kind: 'curve',
        phase: 'outside',
        iteration: iteration + 1,
        w: next,
        slope: 2 * a * (next - target),
        loss: a * (next - target) ** 2,
      })
      break
    }
    before = previous
    previous = w
    w = next
  }
  return frames
}
export function train(id: MLId, data: Data, s: Settings, recordSteps = true): Frame[] {
  switch (id) {
    case 'k-means':
      return clusters(data.points, s.k, s.median, recordSteps)
    case 'knn':
      return neighbors(data.points, data.query, s.k, recordSteps)
    case 'linear-regression':
      return fit(data.points, false, s.rate, s.steps, recordSteps)
    case 'logistic-regression':
      return fit(data.points, true, s.rate, s.steps, recordSteps)
    case 'gradient-descent':
      return descent(data.query.x, s, recordSteps)
  }
}
