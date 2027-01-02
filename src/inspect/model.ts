import type { ArrayId, GraphId, MLId } from '../library/catalog'
import { stepLabels, type Frame } from '../arrays/frame'
import type { Pass } from '../merge/model'
import { cellName, type Board } from '../graph/board'
import type { Trace } from '../graph/search'
import { trainingPoints, type Frame as Learning, type Settings, type Data } from '../ml/model'

export type Input =
  | { type: 'array'; id: ArrayId; frames: Frame[]; goal?: number }
  | { type: 'passes'; id: 'merge-sort'; frames: Pass[] }
  | { type: 'grid'; id: GraphId; board: Board; trace: Trace }
  | { type: 'model'; id: MLId; data: Data; settings: Settings; frames: Learning[] }

export const names = {
  'bubble-sort': 'bubble_sort',
  'selection-sort': 'selection_sort',
  'insertion-sort': 'insertion_sort',
  'quick-sort': 'quick_sort',
  'merge-sort': 'merge_sort',
  'linear-search': 'linear_search',
  'binary-search': 'binary_search',
  bfs: 'bfs',
  dfs: 'dfs',
  dijkstra: 'dijkstra',
  'a-star': 'a_star',
  'k-means': 'cluster',
  knn: 'knn',
  'linear-regression': 'linear_fit',
  'logistic-regression': 'logistic_fit',
  'gradient-descent': 'descend',
  'neural-network': 'neural_fit',
}
type Vars = Record<string, string>
interface State {
  vars: Vars
  stack: string[]
}
interface Event {
  tag: string
  title: string
  detail: string
}
type Patch = { set: Vars; drop: string[]; keep: number; push: string[] }
export const interval = 16
// Lịch sử tham chiếu lại khung mô phỏng. Mỗi 16 bước lưu trạng thái biến và chuỗi
// lời gọi, ở giữa chỉ giữ các thay đổi. Tua cần áp dụng tối đa 15 bản cập nhật.
export function timeline(input: Input) {
  const events: Event[] = [],
    records: (State | Patch)[] = []
  let last: State = { vars: {}, stack: [] }
  function add(tag: string, title: string, detail: string, vars: Vars, stack: string[]) {
    const i = events.push({ tag, title, detail }) - 1
    if (i % interval === 0) records.push({ vars, stack })
    else {
      let keep = 0
      while (keep < stack.length && stack[keep] === last.stack[keep]) keep++
      const set = Object.fromEntries(Object.entries(vars).filter(([k, v]) => last.vars[k] !== v))
      records.push({
        set,
        drop: Object.keys(last.vars).filter((k) => !(k in vars)),
        keep,
        push: stack.slice(keep),
      })
    }
    last = { vars, stack }
  }
  const call = names[input.id] + '()'
  const num = (n: number) => Number(n.toFixed(5)).toString()
  if (input.type === 'passes') {
    input.frames.forEach((f, i) => {
      const done = i === input.frames.length - 1
      add(
        !i ? 'start' : done ? 'done' : 'merged',
        !i ? 'Ban đầu' : done ? 'Hoàn tất' : 'Trộn xong lượt ' + i,
        f.items.map((x) => x.value).join(', '),
        {
          n: String(f.items.length),
          width: String(f.width),
          a: '[' + f.items.map((x) => x.value).join(', ') + ']',
        },
        [call],
      )
    })
  } else if (input.type === 'array') {
    for (const f of input.frames) {
      const vars: Vars = { n: String(f.items.length) }
      if (input.goal !== undefined) vars.target = String(input.goal)
      for (const [key, v] of Object.entries(f.pointers)) if (v !== undefined) vars[key] = String(v)
      if (f.pivot !== undefined) vars.pivot = String(f.items[f.pivot].value)
      if (f.k !== undefined) vars.k = String(f.k)
      if (input.id === 'insertion-sort' && f.pointers.i !== undefined)
        vars.key = String(f.key ?? f.items[f.pointers.i].value)
      if (input.id === 'merge-sort' && 'pass' in f)
        vars.width = String(
          2 ** Math.max(0, Number(f.pass) - (['done', 'merged'].includes(f.kind) ? 0 : 1)),
        )
      vars.a = '[' + f.items.map((item, i) => (i === f.hole ? '·' : item.value)).join(', ') + ']'
      if (f.output) vars.out = '[' + f.output.map((item) => item.value).join(', ') + ']'
      const tag = f.kind === 'swap' && f.pointers.p === f.pointers.i ? 'place' : f.kind
      add(tag, stepLabels[f.kind], f.message, vars, [call, ...(f.calls ?? [])])
    }
  } else if (input.type === 'grid') {
    const { trace, board, id } = input
    const label = (i: number) => cellName(board, i)
    const path: string[] = []
    for (const f of trace.frames) {
      const v = trace.visits[f.count - 1]
      const vars: Vars = { start: label(board.start), goal: label(board.goal) }
      const stack = [call]
      let title = 'Khởi tạo',
        detail = vars.start + ' → ' + vars.goal
      if (f.phase === 'visit') {
        vars.u = label(f.cell)
        if (id === 'dfs') {
          path.length = v.depth
          path.push('visit(' + vars.u + ')')
          stack.push(...path)
        }
        if (id === 'dijkstra' || id === 'a-star') {
          vars['g[u]'] = String(v.cost)
          if (id === 'a-star') {
            vars.h = String(v.h)
            vars.f = String(v.h + v.cost)
          }
        }
        title = 'Duyệt ' + vars.u
        detail =
          id === 'a-star'
            ? 'f = ' + vars['g[u]'] + ' + ' + vars.h + ' = ' + vars.f
            : id === 'dijkstra'
              ? 'Chi phí ' + v.cost
              : (id === 'dfs' ? 'Độ sâu ' : 'Lớp ') + v.depth
      } else if (f.phase === 'path' || f.phase === 'found') {
        title = f.phase === 'found' ? 'Đã tới đích' : 'Đi qua ' + label(f.cell)
        detail = f.length + ' bước · Chi phí ' + f.cost
        vars.u = label(f.cell)
        vars.cost = String(f.cost)
      } else if (f.phase === 'absent') {
        title = 'Hết ô có thể duyệt'
        detail = 'Không có đường đi'
      }
      add(f.phase, title, detail, vars, stack)
    }
  } else {
    const { data, settings: s } = input
    const labels = {
      ready: 'Khởi tạo',
      assign: 'Gán cụm',
      move: 'Dời tâm',
      stable: 'Hội tụ',
      neighbor: 'Xét láng giềng',
      vote: 'Bỏ phiếu',
      update: 'Cập nhật',
      limit: 'Hết số vòng',
      outside: 'Vượt miền',
      cycle: 'Dao động',
    }
    const learned = trainingPoints(data.points, s).length
    for (const f of input.frames) {
      const vars: Vars = {}
      if (f.kind !== 'curve') vars.n = String(learned)
      let detail = ''
      if (f.kind === 'neighbors') {
        vars.k = String(s.k)
        vars.A = String(f.a)
        vars.B = String(f.b)
        if (f.nearest.length) vars.r = num(f.radius)
        detail =
          'A · ' +
          f.a +
          '   B · ' +
          f.b +
          (f.decision !== null ? ' → ' + (f.decision ? 'B' : 'A') : '')
      } else {
        vars.t = String(f.iteration)
        if (f.kind === 'cluster') {
          vars.k = String(s.k)
          vars.centers = f.centers.map((c) => '(' + num(c.x) + ', ' + num(c.y) + ')').join('  ')
          detail = (s.median ? 'L1' : 'SSE') + ' = ' + num(f.loss)
        } else if (f.kind === 'net') {
          const short = (n: number) => n.toFixed(2)
          vars.rate = String(s.rate)
          vars.h = String(s.hidden)
          for (let j = 0; j < s.hidden; j++)
            vars['w[' + j + ']'] =
              '[' +
              f.weights
                .slice(4 * j, 4 * j + 4)
                .map(short)
                .join(', ') +
              ']'
          vars.b = short(f.weights.at(-1)!)
          detail = 'Log loss = ' + num(f.loss)
        } else {
          vars.rate = String(s.rate)
          vars.w = num(f.kind === 'line' ? 5 * f.w : f.w)
          if (f.kind === 'curve') {
            vars.slope = num(f.slope)
            vars.a = String(s.curvature)
            vars.target = String(s.target)
          } else {
            if (f.kind === 'binary') vars.v = num(f.v)
            vars.b = num(f.b)
          }
          detail =
            (f.kind === 'curve'
              ? 'w = ' + vars.w + ' · J(w)'
              : f.kind === 'binary'
                ? 'Log loss'
                : 'MSE') +
            ' = ' +
            num(f.loss)
        }
        vars.loss = num(f.loss)
      }
      add(f.phase, labels[f.phase], detail, vars, [call])
    }
  }
  function at(index: number): State {
    if (!Number.isInteger(index) || index < 0 || index >= events.length)
      throw RangeError('Bước không hợp lệ')
    const start = index - (index % interval)
    const base = records[start] as State
    const vars = { ...base.vars },
      stack = base.stack.slice()
    for (let j = start + 1; j <= index; j++) {
      const patch = records[j] as Patch
      Object.assign(vars, patch.set)
      for (const k of patch.drop) delete vars[k]
      stack.length = patch.keep
      stack.push(...patch.push)
    }
    return { vars, stack }
  }
  return { at, events }
}
