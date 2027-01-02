import {
  algorithms,
  lookup,
  graphIds,
  type AlgorithmId,
  type ArrayId,
  type GraphId,
  type MLId,
} from '../library/catalog'
import { makeSteps, ordered, sample } from '../arrays/steps'
import { stepLabels, type Frame } from '../arrays/frame'
import { mergeDetails } from '../merge/detail'
import { example } from '../merge/model'
import { exampleBoard, cellName, type Board } from '../graph/board'
import { solve, type Trace } from '../graph/search'
import {
  dataset,
  defaults,
  largestK,
  logit,
  startData,
  train,
  sigmoid,
  round,
  sourceFor,
  type Frame as ModelFrame,
  type Data,
  type Source,
  type Settings,
} from '../ml/model'
import type { DataSet } from '../simulation/dataset'

export const sorts = [
  'quick-sort',
  'merge-sort',
  'bubble-sort',
  'insertion-sort',
  'selection-sort',
] as const
const searches = ['linear-search', 'binary-search'] as const
export const classifiers = ['knn', 'logistic-regression', 'neural-network'] as const
export const tasks = {
  binary: 'Phân lớp',
  cluster: 'Phân cụm',
  line: 'Hồi quy tuyến tính',
  curve: 'Gradient Descent',
}
export type Topic = 'sorting' | 'searching' | 'graph' | 'ml'
export type Group = Exclude<Topic, 'ml'> | Source
export const topicFor = (g: Group): Topic => (g in tasks ? 'ml' : (g as Topic))
export const groupFor = (id: AlgorithmId): Group => {
  const algo = lookup(id)
  return algo.topic === 'ml' ? sourceFor[algo.id] : algo.topic
}
export function requestedGroup(search: string) {
  const params = new URLSearchParams(search)
  const id = algorithms.find((a) => a.id === params.get('from'))?.id
  const topic = params.get('topic')
  const task = params.get('task') ?? ''
  const group: Group = id
    ? groupFor(id)
    : topic === 'graph' || topic === 'searching'
      ? topic
      : topic === 'ml'
        ? Object.hasOwn(tasks, task)
          ? (task as Source)
          : 'binary'
        : 'sorting'
  return { id, group }
}
export interface Shared {
  board?: Board
  inputs: Partial<Record<AlgorithmId, DataSet>>
  samples: Partial<Record<Source, Data>>
  params: Partial<Record<MLId, Settings>>
}
export interface Config {
  group: Group
  picks: AlgorithmId[]
  numbers: DataSet
  goal: number
  board: Board
  data: Data
  settings: Settings
  rates: number[]
}
export function choices(group: Group): readonly AlgorithmId[] {
  return group === 'sorting'
    ? sorts
    : group === 'searching'
      ? searches
      : group === 'graph'
        ? graphIds
        : group === 'binary'
          ? classifiers
          : []
}
export function initial(group: Group, shared: Shared, id?: AlgorithmId, target?: number): Config {
  const options = choices(group)
  const first = id && options.includes(id) ? id : options[0]
  const neural = id === 'neural-network'
  const picks: AlgorithmId[] = neural
    ? ['logistic-regression', id]
    : group === 'binary'
      ? ['knn', 'logistic-regression']
      : options.length
        ? [
            first,
            group === 'graph' && first === 'bfs' ? 'dijkstra' : options.find((x) => x !== first)!,
          ]
        : []
  const source: Source = group in tasks ? (group as Source) : 'binary'
  const ml: MLId =
    source === 'binary'
      ? 'knn'
      : source === 'cluster'
        ? 'k-means'
        : source === 'line'
          ? 'linear-regression'
          : 'gradient-descent'
  const base: MLId = neural ? id : 'logistic-regression'
  const settings =
    source === 'binary'
      ? {
          ...(shared.params[base] ?? defaults(base)),
          k: shared.params.knn?.k ?? 5,
          hidden: shared.params['neural-network']?.hidden ?? 4,
          holdout: (id && shared.params[id as MLId])?.holdout ?? neural,
        }
      : (shared.params[ml] ?? defaults(ml))
  const data = shared.samples[source] ?? (neural ? startData(id) : dataset(source))
  const k = source === 'binary' ? Math.min(settings.k, largestK(data.points, settings)) : settings.k
  const numbers = (first && shared.inputs[first]) ?? {
    values: first === 'merge-sort' ? example : sample,
  }
  const goal =
    target !== undefined && Number.isInteger(target) && target >= 0 && target <= 99 ? target : 7
  const rates = [settings.rate, settings.rate === 0.05 ? 0.3 : 0.05]
  return {
    group,
    picks,
    numbers: group === 'searching' ? { ...numbers, values: ordered(numbers.values) } : numbers,
    goal,
    board: shared.board ?? exampleBoard(),
    data,
    settings: { ...settings, k },
    rates,
  }
}
export type Job =
  | { kind: 'numbers'; id: ArrayId; values: number[]; goal: number }
  | { kind: 'graph'; id: GraphId; board: Board }
  | { kind: 'model'; id: MLId; data: Data; s: Settings }
export function jobs(c: Config): Job[] {
  const { group, picks, board, data, settings: s } = c
  switch (group) {
    case 'sorting':
    case 'searching':
      return picks.map((id) => ({
        kind: 'numbers',
        id: id as ArrayId,
        values: c.numbers.values,
        goal: c.goal,
      }))
    case 'graph':
      return picks.map((id) => ({ kind: 'graph', id: id as GraphId, board }))
    case 'binary':
      return picks.map((pick) => {
        const id = pick as (typeof classifiers)[number]
        const { rate, steps, holdout } = s
        // Chỉ đưa vào các tham số mô hình dùng tới, để đổi K không làm mô hình khác học lại.
        const own =
          id === 'knn'
            ? s
            : {
                ...defaults(id),
                rate,
                steps,
                holdout,
                ...(id === 'neural-network' && { hidden: s.hidden }),
              }
        return { kind: 'model', id, data, s: own }
      })
    case 'cluster':
      return [false, true].map((median) => ({
        kind: 'model',
        id: 'k-means',
        data,
        s: { ...s, median },
      }))
    default:
      return c.rates.map((rate) => ({
        kind: 'model',
        id: group === 'line' ? 'linear-regression' : 'gradient-descent',
        data,
        s: { ...s, rate },
      }))
  }
}
export type Lane =
  | { kind: 'numbers'; job: Extract<Job, { kind: 'numbers' }>; frames: Frame[] }
  | { kind: 'graph'; job: Extract<Job, { kind: 'graph' }>; frames: Trace['frames']; trace: Trace }
  | { kind: 'model'; job: Extract<Job, { kind: 'model' }>; frames: ModelFrame[] }
export function prepare(job: Job): Lane {
  if (job.kind === 'numbers') {
    const frames =
      job.id === 'merge-sort'
        ? mergeDetails(job.values).frames
        : makeSteps(job.id, job.values, job.goal)
    return { kind: job.kind, job, frames }
  }
  if (job.kind === 'graph') {
    const trace = solve(job.board, job.id)
    return { kind: job.kind, job, frames: trace.frames, trace }
  }
  return { kind: job.kind, job, frames: train(job.id, job.data, job.s) }
}
// Reuse only lanes from the previous screen. Inputs are immutable.
export function prepareLanes(plans: Job[], previous: Lane[]): Lane[] {
  return plans.map((job) => {
    for (const lane of previous) {
      const old = lane.job
      if (old.id !== job.id) continue
      if (
        job.kind === 'numbers' &&
        old.kind === 'numbers' &&
        job.values === old.values &&
        job.goal === old.goal
      )
        return lane
      if (job.kind === 'graph' && old.kind === 'graph' && job.board === old.board) return lane
      if (job.kind === 'model' && old.kind === 'model' && lane.kind === 'model') {
        const equal = (Object.keys(job.s) as (keyof Settings)[]).every((k) => job.s[k] === old.s[k])
        if (!equal) continue
        if (old.data === job.data) return lane
        if (
          (job.id === 'logistic-regression' || job.id === 'neural-network') &&
          old.data.points === job.data.points
        )
          return { ...lane, job }
      }
    }
    return prepare(job)
  })
}
export const span = (lanes: Lane[]) => Math.max(...lanes.map((l) => l.frames.length - 1))
export const indexAt = (lane: Lane, step: number) =>
  Math.min(lane.frames.length - 1, Math.max(0, Math.floor(step)))
export function title(job: Job) {
  if (job.kind === 'model') {
    if (job.id === 'k-means' && job.s.median) return 'K-Medians'
    if (job.id === 'gradient-descent' || job.id === 'linear-regression')
      return 'η = ' + round(job.s.rate)
  }
  return lookup(job.id).name
}
export const durationFor = (g: Group) =>
  g === 'graph'
    ? 105
    : g === 'searching'
      ? 950
      : g === 'cluster'
        ? 850
        : g === 'sorting'
          ? 410
          : 220
export const rateOptions = (g: Group) =>
  g === 'line'
    ? [0.01, 0.03, 0.05, 0.1, 0.15, 0.3, 0.5]
    : [0.01, 0.03, 0.05, 0.1, 0.15, 0.3, 0.5, 0.8, 1]
export function extra(c: Config): Partial<Config> | null {
  const { group, rates, picks } = c
  if (group === 'line' || group === 'curve') {
    const next = rateOptions(group).find((x) => !rates.includes(x))
    return rates.length < 4 && next ? { rates: [...rates, next] } : null
  }
  const next = choices(group).find((x) => !picks.includes(x))
  return next && picks.length < 4 ? { picks: [...picks, next] } : null
}
type Measure = [string, string | number]
interface Report {
  state: string
  stats: Measure[]
  detail: string
}
const phases = {
  outside: 'Vượt miền',
  cycle: 'Dao động',
  ready: 'Ban đầu',
  stable: 'Hội tụ',
  limit: 'Hết vòng',
  update: 'Đang học',
  assign: 'Gán cụm',
  move: 'Dời tâm',
  neighbor: 'Bỏ phiếu',
  vote: 'Đã dự đoán',
}
export function report(l: Lane, step: number): Report {
  const i = indexAt(l, step)
  if (l.kind === 'numbers') {
    const f = l.frames[i],
      search = l.job.id.endsWith('search')
    return {
      state: stepLabels[f.kind],
      stats: search
        ? [
            ['So sánh', f.comparisons],
            ['Chỉ số', f.kind === 'found' ? f.active[0] : '–'],
          ]
        : [
            ['So sánh', f.comparisons],
            ['Đổi chỗ', f.swaps],
            ['Ghi', f.writes],
          ],
      detail: f.message,
    }
  }
  if (l.kind === 'graph') {
    const f = l.frames[i]
    const state = {
      ready: 'Ban đầu',
      visit: 'Đang duyệt',
      path: 'Vẽ đường',
      found: 'Đã tới đích',
      absent: 'Bị chặn',
    }[f.phase]
    const cost = f.cost ?? '–'
    return {
      state,
      stats: [
        ['Đã duyệt', f.count],
        ['Độ dài', f.length ?? '–'],
        ['Chi phí', cost],
      ],
      detail:
        f.phase === 'absent'
          ? 'Không có đường tới đích.'
          : f.phase === 'ready'
            ? 'Đi theo bốn hướng trên bản đồ chung.'
            : f.phase === 'found'
              ? 'Đường đi dài ' + f.length + ' bước, tổng chi phí ' + cost + '.'
              : (f.phase === 'visit' ? 'Duyệt ô ' : 'Đi qua ô ') +
                cellName(l.job.board, f.cell) +
                '.',
    }
  }
  const f = l.frames[i],
    state = phases[f.phase],
    s = l.job.s
  if (f.kind === 'cluster')
    return {
      state,
      stats: [
        ['Vòng', f.iteration],
        ['Đổi cụm', f.changes],
        [s.median ? 'L1' : 'SSE', round(f.loss)],
      ],
      detail: s.median
        ? 'Tâm là trung vị theo từng trục.'
        : 'Tâm là trung bình của các điểm trong cụm.',
    }
  if (f.kind === 'neighbors')
    return {
      state,
      stats: [
        ['Phiếu A', f.a],
        ['Phiếu B', f.b],
        ['Lớp', f.decision === null ? '–' : f.decision ? 'B' : 'A'],
      ],
      detail: 'Dự đoán bằng đa số trong ' + s.k + ' láng giềng gần nhất.',
    }
  if (f.kind === 'binary' || f.kind === 'net') {
    const p = sigmoid(logit(f, l.job.data.query))
    return {
      state,
      stats: [
        ['Vòng', f.iteration],
        ['P(B)', round(p * 100, 1) + '%'],
        ['Lớp', p >= 0.5 ? 'B' : 'A'],
      ],
      detail: 'Ngưỡng phân lớp 50%. Log loss hiện tại là ' + round(f.loss, 4) + '.',
    }
  }
  if (f.kind !== 'curve')
    return {
      state,
      stats: [
        ['Vòng', f.iteration],
        ['w', round(f.w, 3)],
        ['MSE', round(f.loss, 4)],
      ],
      detail: 'ŷ = ' + round(f.w, 4) + 'x ' + (f.b < 0 ? '− ' : '+ ') + round(Math.abs(f.b), 4),
    }
  return {
    state,
    stats: [
      ['Vòng', f.iteration],
      ['w', round(f.w, 3)],
      ['J(w)', round(f.loss, 4)],
    ],
    detail:
      f.phase === 'outside'
        ? 'Bước cập nhật vượt miền [−5, 5].'
        : f.phase === 'cycle'
          ? 'Điểm lặp lại sau hai bước.'
          : 'Đạo hàm tại w là ' + round(f.slope, 4) + '.',
  }
}
