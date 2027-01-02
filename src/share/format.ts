import { algorithms, lookup, type AlgorithmId } from '../library/catalog'
import { speeds } from '../simulation/player'
import { fromSeed, type DataSet } from '../simulation/dataset'
import type { Config, Group } from '../compare/study'
import type { Input } from '../inspect/model'
import {
  hiddenSizes,
  largestK,
  shapes,
  type Settings,
  type Data,
  type Source,
  type XY,
} from '../ml/model'
import type { Board } from '../graph/board'

export const maxBytes = 128 * 1024
export type Snapshot = {
  version: 1
  mode: 'lab' | 'compare'
  group: Group
  picks: AlgorithmId[]
  step: number
  speed: number
  detail?: boolean
  guides?: boolean
  numbered?: boolean
  numbers?: DataSet
  goal?: number
  board?: Board
  data?: Data
  settings?: Settings
  rates?: number[]
}
const models: Record<Source, AlgorithmId[]> = {
  binary: ['knn', 'logistic-regression', 'neural-network'],
  cluster: ['k-means'],
  line: ['linear-regression'],
  curve: ['gradient-descent'],
}
function groupOf(id: AlgorithmId): Group {
  const topic = lookup(id).topic
  if (topic !== 'ml') return topic
  return (Object.keys(models) as Source[]).find((g) => models[g].includes(id))!
}
export function capture(
  source: Input | Config,
  step: number,
  speed: number,
  options: { numbered?: boolean; guides?: boolean; numbers?: DataSet } = {},
): Snapshot {
  const base = { version: 1 as const, step, speed }
  if ('group' in source) {
    const { group, numbers, goal, picks, board, data, settings, rates } = source
    const comp = { ...base, mode: 'compare' as const, group, picks }
    if (group === 'sorting' || group === 'searching')
      return { ...comp, numbers, goal: group === 'searching' ? goal : undefined }
    if (group === 'graph') return { ...comp, board }
    return {
      ...comp,
      picks: group === 'binary' ? picks : models[group],
      data,
      settings,
      rates: group === 'line' || group === 'curve' ? rates : undefined,
    }
  }
  const lab = { ...base, mode: 'lab' as const, picks: [source.id], group: groupOf(source.id) }
  if (source.type === 'grid')
    return { ...lab, board: source.board, numbered: options.numbered ?? false }
  if (source.type === 'model')
    return { ...lab, settings: source.settings, data: source.data, guides: options.guides ?? true }
  return {
    ...lab,
    numbers: options.numbers ?? { values: source.frames[0].items.map((x) => x.value) },
    goal: source.type === 'array' ? source.goal : undefined,
    detail: source.type === 'array',
  }
}
function check(value: unknown): asserts value {
  if (!value) throw Error('Dữ liệu không đúng định dạng của NVDUY LAB.')
}
function integer(n: number, lo: number, hi: number) {
  check(Number.isInteger(n) && n >= lo && n <= hi)
  return n
}
function flag(v: boolean | undefined) {
  check(typeof v === 'boolean')
  return v
}
function seed(n?: number) {
  return n === undefined ? undefined : integer(n, 0, 999999999)
}
function parseBoard(b?: Board): Board {
  check(b && b.width === 17 && b.height === 9 && Array.isArray(b.cells) && b.cells.length === 153)
  const cells = b.cells.map((x) => integer(x, 0, 9))
  const start = integer(b.start, 0, 152),
    goal = integer(b.goal, 0, 152)
  check(start !== goal && cells[start] === 1 && cells[goal] === 1)
  return { width: 17, height: 9, start, goal, cells, seed: seed(b.seed) }
}
function point(p: XY) {
  check(
    p && Number.isFinite(p.x) && Number.isFinite(p.y) && Math.abs(p.x) <= 5 && Math.abs(p.y) <= 2.5,
  )
  return { x: p.x, y: p.y }
}
const rates = [0.01, 0.03, 0.05, 0.1, 0.15, 0.3, 0.5, 0.8, 1]
function validRate(r: number, g: Group) {
  return rates.includes(r) && (g !== 'line' || r <= 0.5)
}
function model(g: Source, s?: Settings, d?: Data, votes = false) {
  check(s && d && Array.isArray(d.points))
  const n = d.points.length
  if (g === 'curve') check(n === 0)
  else check(n >= 2 && n <= (g === 'cluster' ? 500 : 120))
  const points = d.points.map((p) => ({ ...point(p), label: integer(p.label, 0, 1) as 0 | 1 }))
  if (g === 'binary') check(points.some((p) => p.label === 0) && points.some((p) => p.label === 1))
  const k = integer(s.k, 1, 15)
  if (g === 'cluster') check(k >= 2 && k <= Math.min(n, 8))
  check(
    validRate(s.rate, g) &&
      [10, 30, 60, 100, 200].includes(s.steps) &&
      [0.5, 1, 2, 3].includes(s.curvature),
  )
  const settings = {
    k,
    median: flag(s.median),
    rate: s.rate,
    steps: s.steps,
    curvature: s.curvature,
    target: integer(s.target, -2, 2),
    // Tệp và liên kết trước bản 2.0 chưa có hai mục này.
    hidden: s.hidden ?? 4,
    holdout: flag(s.holdout ?? false),
  }
  check(hiddenSizes.includes(settings.hidden) && (g === 'binary' || !settings.holdout))
  if (votes) check(k % 2 === 1 && k <= largestK(points, settings))
  const shape = d.shape
  check(shape === undefined || (g === 'binary' && Object.hasOwn(shapes, shape)))
  check(g === 'cluster' || !settings.median)
  const data: Data = { points, query: point(d.query), seed: seed(d.seed) }
  return { settings, data: shape ? { ...data, shape } : data }
}
// Chỉ lấy các trường đã kiểm tra. Không nhận mã chạy, HTML hoặc URL điều hướng từ tệp.
export function parse(raw: string): Snapshot {
  check(raw.length <= maxBytes)
  const v: Snapshot = JSON.parse(raw)
  check(
    v && v.version === 1 && (v.mode === 'lab' || v.mode === 'compare') && Array.isArray(v.picks),
  )
  const { mode, group, picks, speed, step } = v
  check(picks.length >= 1 && picks.length <= 4 && new Set(picks).size === picks.length)
  check(picks.every((id) => algorithms.some((item) => item.id === id) && groupOf(id) === group))
  check(speeds.includes(speed) && Number.isFinite(step) && step >= 0 && step <= 1024)
  const comp = mode === 'compare'
  const multi = ['sorting', 'searching', 'graph', 'binary'].includes(group)
  if (!comp) check(picks.length === 1)
  else if (multi) check(picks.length >= 2)
  else check(models[group as Source].join() === picks.join())
  if (comp || picks[0] !== 'merge-sort' || v.detail) check(Number.isInteger(step))
  const base: Snapshot = { version: 1, mode, group, picks, speed, step }
  if (group === 'graph')
    return { ...base, board: parseBoard(v.board), numbered: comp ? undefined : flag(v.numbered) }
  if (group === 'sorting' || group === 'searching') {
    const arr = v.numbers
    check(arr && Array.isArray(arr.values) && arr.values.length >= 2 && arr.values.length <= 16)
    const values = arr.values.map((n) => integer(n, 0, 99))
    const sorted = group === 'searching' && (comp || picks[0] === 'binary-search')
    if (sorted) check(values.every((x, i) => !i || values[i - 1] <= x))
    if (arr.seed !== undefined) {
      check(
        typeof arr.seed === 'string' &&
          /^[0-9]{1,2}-[0-9]{1,9}$/.test(arr.seed) &&
          fromSeed(arr.seed, values.length, sorted)?.values.join() === values.join(),
      )
    }
    const detail = comp ? undefined : flag(v.detail)
    if (!comp && picks[0] !== 'merge-sort') check(detail)
    return {
      ...base,
      numbers: { values, seed: arr.seed },
      goal: group === 'searching' ? integer(v.goal!, 0, 99) : undefined,
      detail,
    }
  }
  // So sánh có thể thêm KNN sau, nên K phải hợp lệ dù KNN chưa được chọn.
  const votes = picks.includes('knn') || (comp && group === 'binary')
  const m = model(group, v.settings, v.data, votes)
  if (comp && (group === 'line' || group === 'curve')) {
    const rs = v.rates
    check(
      Array.isArray(rs) &&
        rs.length >= 2 &&
        rs.length <= 4 &&
        new Set(rs).size === rs.length &&
        rs.every((r) => validRate(r, group)),
    )
    return { ...base, ...m, rates: rs }
  }
  return { ...base, ...m, guides: comp ? undefined : flag(v.guides) }
}
export function routeOf(v: Snapshot) {
  if (v.mode === 'lab') return lookup(v.picks[0]).path
  return '/so-sanh?topic=' + (Object.hasOwn(models, v.group) ? 'ml&task=' + v.group : v.group)
}
export function hashOf(v: Snapshot) {
  return (
    '#lab=' + btoa(JSON.stringify(v)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  )
}
export function readHash(hash: string, path: string) {
  const raw = hash.slice(5)
  check(hash.startsWith('#lab=') && raw.length <= maxBytes * 1.34 && /^[\w-]+$/.test(raw))
  const v = parse(atob(raw.replaceAll('-', '+').replaceAll('_', '/')))
  check(routeOf(v).split('?')[0] === path.replace(/\/$/, ''))
  return v
}
