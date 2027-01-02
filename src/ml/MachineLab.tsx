import { useLaunch } from '../share/launch'
import { useMemo, useState, useRef, useLayoutEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Timeline } from '../arrays/Chart'
import { mlIds, lookup, type Algorithm, type MLId } from '../library/catalog'
import { usePlayback } from '../simulation/usePlayback'
import { Simulation } from '../simulation/Stage'
import { randomSeed } from '../simulation/dataset'
import { Action, Tool } from '../ui/Controls'
import {
  dataset,
  defaults,
  hiddenSizes,
  largestK,
  logit,
  shapes,
  sourceFor,
  startData,
  round,
  train,
  trainingPoints,
  sigmoid,
  type Frame,
  type Data,
  type Shape,
  type Source,
  type Settings,
} from './model'
import { tone } from './Density'
import { Plot, type ToolName } from './Plot'
import { Network } from './Network'
import { Scores } from './Scores'
import './ml.css'

const short: Record<MLId, string> = {
  'k-means': 'K-Means',
  knn: 'KNN',
  'linear-regression': 'Tuyến tính',
  'logistic-regression': 'Logistic',
  'gradient-descent': 'Gradient',
  'neural-network': 'Nơ-ron',
}
const names: Record<ToolName, string> = {
  a: 'Lớp A',
  b: 'Lớp B',
  query: 'Truy vấn',
  add: 'Thêm điểm',
  remove: 'Xóa',
  start: 'Đặt điểm đầu',
}
const guides = {
  cluster: 'Đường đồng mức',
  line: 'Sai số từng điểm',
  binary: 'Điểm dự đoán sai',
  neighbors: 'Bán kính',
  curve: 'Tiếp tuyến',
  net: 'Đường của từng nơ-ron',
}
const hints: Record<Source, string> = {
  cluster:
    'Chạm để thêm điểm hoặc kéo điểm để đổi vị trí. Các vòng tròn đánh số là tâm cụm ban đầu.',
  binary: 'Kéo dấu hỏi để thử một vị trí khác. Chọn lớp A hoặc B rồi chạm vào biểu đồ để thêm mẫu.',
  line: 'Chạm để thêm điểm hoặc kéo một điểm lên cao. Quan sát đường thẳng thay đổi sau mỗi lần cập nhật.',
  curve:
    'Chọn vị trí xuất phát trên trục w rồi chạy thử. Đường đỏ là tiếp tuyến tại vị trí hiện tại.',
}
function explain(f: Frame, data: Data, s: Settings) {
  if (f.kind === 'cluster') {
    if (f.phase === 'stable')
      return 'Đã hội tụ. Không có điểm nào đổi cụm khi gán lại theo các tâm mới.'
    if (f.phase === 'limit') return 'Đã dừng ở giới hạn 100 vòng lặp.'
    if (f.phase === 'assign')
      return f.iteration === 1
        ? 'Nối mỗi điểm với tâm gần nhất theo ' +
            (s.median ? 'khoảng cách Manhattan.' : 'khoảng cách Euclid.')
        : 'Có ' + f.changes + ' điểm đổi cụm. Mỗi đoạn nối chỉ về tâm gần nhất.'
    return (
      'Dời từng tâm đến ' +
      (s.median ? 'trung vị' : 'trung bình') +
      ' theo hai trục của các điểm trong cụm. Cụm trống giữ nguyên tâm.'
    )
  }
  if (f.kind === 'neighbors') {
    if (f.phase === 'vote')
      return (
        'Dự đoán lớp ' +
        (f.decision ? 'B' : 'A') +
        ' vì nhận được ' +
        Math.max(f.a, f.b) +
        ' trong ' +
        s.k +
        ' phiếu. Tỉ lệ này cho biết mức đồng thuận giữa các láng giềng.'
      )
    const p = f.nearest.at(-1)!
    return (
      'Láng giềng thứ ' +
      f.iteration +
      ' thuộc lớp ' +
      (data.points[p].label ? 'B' : 'A') +
      ', cách điểm truy vấn ' +
      round(f.radius, 3) +
      ' đơn vị. Thêm một phiếu cho lớp này.'
    )
  }
  if (f.kind === 'curve') {
    if (f.phase === 'outside')
      return 'Bước tiếp theo đã đưa w ra ngoài miền [−5, 5]. Hãy giảm tốc độ học để tránh bước nhảy quá lớn.'
    if (f.phase === 'cycle')
      return 'Giá trị w dao động giữa hai phía của cực tiểu. Giảm tốc độ học để tiến sát cực tiểu hơn.'
    if (f.phase === 'stable')
      return 'Đạo hàm đã gần bằng 0. Điểm hiện tại nằm rất gần cực tiểu w = ' + s.target + '.'
    if (f.phase === 'limit')
      return 'Đã đạt số bước đã chọn. Thử tăng số bước hoặc thay đổi tốc độ học.'
    return (
      'Đạo hàm tại đây là ' +
      round(f.slope, 4) +
      '. Lấy w trừ đi tốc độ học nhân với đạo hàm, ta được w tiếp theo bằng ' +
      round(f.w - s.rate * f.slope, 4) +
      '.'
    )
  }
  const state =
    f.phase === 'stable'
      ? 'Độ lớn gradient đã dưới 0,0001. '
      : f.phase === 'limit'
        ? 'Đã hết số vòng đã chọn. '
        : ''
  if (f.kind === 'line')
    return (
      state +
      'Đường thẳng mới cho sai số bình phương trung bình ' +
      round(f.loss, 4) +
      '. Các đoạn dọc biểu diễn độ lệch giữa dự đoán và dữ liệu.'
    )
  const prob = sigmoid(logit(f, data.query))
  return (
    state +
    (f.kind === 'net' && f.iteration === 1
      ? 'Lan truyền ngược vừa chỉnh mọi trọng số một lần. '
      : '') +
    'Xác suất dự đoán cho lớp B tại dấu hỏi là ' +
    round(prob * 100, 1) +
    '%. Với ngưỡng 50%, mô hình chọn lớp ' +
    (prob >= 0.5 ? 'B.' : 'A.')
  )
}
function equation(values: [number, string][]) {
  return values
    .map(([v, label], i) => (v < 0 ? ' − ' : i ? ' + ' : '') + round(Math.abs(v), 3) + label)
    .join('')
    .trim()
}
function report(f: Frame, data: Data, s: Settings) {
  const learned = trainingPoints(data.points, s).length
  const err = (n: number) => (n > 0 && n < 0.0001 ? '< 0,0001' : round(n, 4))
  switch (f.kind) {
    case 'cluster':
      return {
        metrics: [
          ['Điểm', data.points.length],
          ['Vòng', f.iteration],
          [s.median ? 'Tổng L1' : 'SSE', round(f.loss, 2)],
        ],
        title: s.median ? 'Tổng khoảng cách Manhattan' : 'Tổng bình phương khoảng cách',
        formula:
          f.phase === 'stable'
            ? 'Đã hội tụ'
            : f.phase === 'move'
              ? 'Dời tâm'
              : f.phase === 'assign'
                ? 'Gán cụm'
                : f.phase === 'limit'
                  ? 'Đủ 100 vòng'
                  : 'Tâm ban đầu',
        note: s.median
          ? 'K-Medians dùng trung vị theo từng trục nên ít nhạy với các điểm ở xa.'
          : 'K-Means thay mỗi tâm bằng trung bình của các điểm được gán cho tâm đó. SSE càng nhỏ, các điểm càng gần tâm của chúng.',
      }
    case 'neighbors':
      return {
        metrics: [
          ['Phiếu A', f.a],
          ['Phiếu B', f.b],
          ['Dự đoán', f.decision === null ? '–' : f.decision ? 'B' : 'A'],
        ],
        title: 'Khoảng cách đến láng giềng',
        formula: 'K = ' + s.k + '   ·   ' + learned + ' điểm',
        note: 'KNN sắp xếp các điểm theo khoảng cách Euclid, sau đó lấy đa số trong K phiếu. Nếu hai điểm cách đều, điểm nhập trước được xét trước.',
      }
    case 'line':
      return {
        metrics: [
          ['Điểm', data.points.length],
          ['Vòng', f.iteration],
          ['MSE', err(f.loss)],
        ],
        title: 'Sai số bình phương trung bình',
        formula:
          'ŷ = ' +
          equation([
            [f.w, 'x'],
            [f.b, ''],
          ]),
        note: 'Mỗi vòng, mô hình điều chỉnh hệ số góc và hệ số tự do để giảm MSE. Điểm càng xa đường thẳng càng ảnh hưởng đến kết quả.',
      }
    case 'binary':
      return {
        metrics: [
          ['Vòng', f.iteration],
          ['Đúng', f.correct + '/' + learned],
          ['Log loss', err(f.loss)],
        ],
        title: 'Mất mát logarit',
        formula: 'P(B) = ' + round(100 * sigmoid(logit(f, data.query)), 1) + '%',
        note:
          f.phase === 'ready'
            ? 'Khi các hệ số còn bằng 0, mọi điểm đều có xác suất thuộc lớp B là 50%. Mô hình chọn B từ ngưỡng này.'
            : 'Phía xanh lá có xác suất thuộc lớp B trên 50%. Đường nét đứt là ranh giới 50%. Hãy di chuyển dấu hỏi để so sánh với KNN.',
      }
    case 'net':
      return {
        metrics: [
          ['Vòng', f.iteration],
          ['Đúng', f.correct + '/' + learned],
          ['Log loss', err(f.loss)],
        ],
        title: 'Mất mát logarit',
        formula: 'P(B) = ' + round(100 * sigmoid(logit(f, data.query)), 1) + '%',
        note:
          s.hidden === 1
            ? 'Một nơ-ron chỉ tạo được một đường thẳng. Thêm nơ-ron để ranh giới bắt đầu uốn cong.'
            : 'Đường liền nét là ranh giới 50%. Nền càng đậm, mạng càng chắc chắn. Thử giảm số nơ-ron để xem khi nào mạng không còn bao được lớp A.',
      }
    case 'curve':
      return {
        metrics: [
          ['w', round(f.w, 4)],
          ['Đạo hàm', round(f.slope, 4)],
          ['J(w)', err(f.loss)],
        ],
        title: 'Giá trị hàm mất mát',
        formula:
          'J(w) = ' +
          (s.curvature === 1 ? '' : round(s.curvature)) +
          '(w ' +
          (s.target < 0 ? '+ ' : '− ') +
          Math.abs(s.target) +
          ')²',
        note: 'Mỗi bước cập nhật w theo hướng ngược dấu đạo hàm. Tăng tốc độ học để thấy khi nào mô hình bắt đầu dao động hoặc đi xa cực tiểu.',
      }
  }
}
function Trend({ frames, index }: { frames: Frame[]; index: number }) {
  const values = useMemo(
    () => frames.map((f) => (f.kind === 'neighbors' ? f.radius : f.loss)),
    [frames],
  )
  const peak = Math.max(1e-12, ...values.slice(0, index + 1))
  const y = (v: number) => 58 - (52 * v) / peak
  const x = (i: number) => 3 + (294 * i) / (values.length - 1)
  const p = values
    .slice(0, index + 1)
    .map((v, i) => x(i) + ',' + y(v))
    .join(' ')
  return (
    <svg
      className="ml-trend"
      viewBox="0 0 300 64"
      preserveAspectRatio="none"
      role="img"
      aria-label={
        'Giá trị ban đầu ' + round(values[0], 4) + ', hiện tại ' + round(values[index], 4)
      }
    >
      <path d="M3 6H297 M3 32H297 M3 58H297" stroke="var(--line)" strokeDasharray="3 4" />
      <polygon points={'3,58 ' + p + ' ' + x(index) + ',58'} fill="var(--accent)" opacity=".1" />
      <polyline
        points={p}
        stroke="var(--accent)"
        fill="none"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={x(index)} cy={y(values[index])} r="3" fill="var(--accent)" />
    </svg>
  )
}
function Option({
  label,
  value,
  values,
  onPick,
}: {
  label: string
  value: number
  values: number[]
  onPick: (n: number) => void
}) {
  return (
    <label className="ml-param">
      {label}
      <select value={value} aria-label={label} onChange={(e) => onPick(Number(e.target.value))}>
        {values.map((n) => (
          <option key={n} value={n}>
            {round(n, 3)}
          </option>
        ))}
      </select>
    </label>
  )
}
interface Props {
  item: Extract<Algorithm, { topic: 'ml' }>
  samples: Partial<Record<Source, Data>>
  params?: Settings
  configure: (next: Settings) => void
  apply: (source: Source, next: Data) => void
}
export default function MachineLab({ item, samples, params, apply, configure }: Props) {
  const id = item.id,
    source = sourceFor[id]
  const { state } = useLocation()
  const data = useMemo(() => samples[source] ?? startData(id), [samples, source, id])
  const s = useMemo(() => {
    const next = params ?? defaults(id)
    const k = largestK(data.points, next)
    return id === 'knn' && next.k > k ? { ...next, k } : next
  }, [params, id, data.points])
  const [tool, pick] = useState<ToolName>(
    source === 'binary' ? 'query' : source === 'curve' ? 'start' : 'add',
  )
  const [guide, toggle] = useState(useLaunch()?.guides ?? true)
  const [notice, setNotice] = useState({ index: -1, text: '' })
  const [seed, setSeed] = useState(String(data.seed ?? 42))
  // Di chuyển truy vấn chỉ ảnh hưởng đến dự đoán, không huấn luyện lại hồi quy.
  const query = id === 'logistic-regression' || id === 'neural-network' ? null : data.query
  const frames = useMemo(
    () => train(id, { points: data.points, query: query ?? { x: 0, y: 0 } }, s),
    [id, data.points, query, s],
  )
  const keepStep = useRef(0)
  const player = usePlayback(
    frames,
    id === 'k-means' || id === 'knn' ? 950 : id === 'neural-network' ? 130 : 215,
  )
  const { controls, frame: f, index } = player
  useLayoutEffect(() => {
    if (keepStep.current) {
      controls.seek(keepStep.current)
      keepStep.current = 0
    }
  }, [controls])
  const summary = report(f, data, s)
  const message = (text: string) => setNotice({ index, text })
  const options: ToolName[] =
    source === 'binary'
      ? ['a', 'b', 'query', 'remove']
      : source === 'curve'
        ? ['start']
        : ['add', 'remove']
  function change(fields: Partial<Settings>) {
    controls.reset()
    message('')
    configure({ ...s, ...fields })
  }
  function update(value: Data) {
    if (value.points === data.points && source === 'binary') {
      if (id === 'knn') keepStep.current = index
    } else controls.reset()
    message('')
    apply(source, value)
  }
  function generate(code: string) {
    setSeed(code)
    update(dataset(source, Number(code), source === 'cluster' ? s.k : 3, data.shape))
  }
  const switcher = (
    <div className="ml-links flex" role="group" aria-label="Thí nghiệm học máy">
      {mlIds.map((key) => (
        <Link
          to={lookup(key).path}
          state={state}
          key={key}
          aria-current={key === id ? 'page' : undefined}
        >
          {short[key]}
        </Link>
      ))}
    </div>
  )
  const status = (
    <div className="ml-tools filters flex" role="group" aria-label="Chỉnh dữ liệu">
      {options.map((t) => (
        <button
          type="button"
          data-tool={t}
          aria-pressed={tool === t}
          key={t}
          onClick={() => {
            pick(t)
            message('')
            controls.pause()
          }}
        >
          {names[t]}
        </button>
      ))}
    </div>
  )
  const chart = (
    <>
      <Plot
        data={data}
        settings={s}
        tool={tool}
        frames={frames}
        index={index}
        guide={guide}
        pause={controls.pause}
        apply={update}
        message={message}
      />
      <div className="ml-legend flex">
        {f.kind === 'cluster' ? (
          <span className="ml-clusters">
            {f.centers.map((_, i) => (
              <span key={i} style={{ color: tone(i) }} title={'Cụm ' + (i + 1)}>
                {i + 1} · {f.labels.filter((c) => c === i).length}
              </span>
            ))}
          </span>
        ) : f.kind === 'line' ? (
          <span>Đường hồi quy</span>
        ) : f.kind === 'curve' ? (
          <span>Quỹ đạo w</span>
        ) : (
          <span className="ml-key">
            {s.holdout && <i />}
            {trainingPoints(data.points, s).length} điểm{s.holdout && ' học'}
            {s.holdout && (
              <>
                <i data-held />
                {data.points.length - trainingPoints(data.points, s).length} điểm kiểm tra
              </>
            )}
          </span>
        )}
        <label className="flex">
          <input type="checkbox" checked={guide} onChange={(e) => toggle(e.target.checked)} />
          {guides[f.kind]}
        </label>
      </div>
      <Timeline player={player} />
    </>
  )
  const paramsUI =
    f.kind === 'cluster' ? (
      <>
        <div className="filters flex ml-modes" role="group" aria-label="Cách tính tâm">
          <button type="button" aria-pressed={!s.median} onClick={() => change({ median: false })}>
            K-Means
          </button>
          <button type="button" aria-pressed={s.median} onClick={() => change({ median: true })}>
            K-Medians
          </button>
        </div>
        <Option
          label="Số cụm"
          value={s.k}
          values={[2, 3, 4, 5, 6, 7, 8].filter((v) => v <= data.points.length)}
          onPick={(k) => change({ k })}
        />
      </>
    ) : f.kind === 'neighbors' ? (
      <Option
        label="Số láng giềng"
        value={s.k}
        values={[1, 3, 5, 7, 9, 11, 13, 15].filter((v) => v <= largestK(data.points, s))}
        onPick={(k) => change({ k })}
      />
    ) : (
      <>
        {id === 'neural-network' && (
          <Option
            label="Số nơ-ron ẩn"
            value={s.hidden}
            values={hiddenSizes}
            onPick={(hidden) => change({ hidden })}
          />
        )}
        {source === 'curve' && (
          <>
            <Option
              label="Độ cong a"
              value={s.curvature}
              values={[0.5, 1, 2, 3]}
              onPick={(curvature) => change({ curvature })}
            />
            <Option
              label="Cực tiểu tại w"
              value={s.target}
              values={[-2, -1, 0, 1, 2]}
              onPick={(target) => change({ target })}
            />
          </>
        )}
        <Option
          label="Tốc độ học"
          value={s.rate}
          values={[0.01, 0.03, 0.05, 0.1, 0.15, 0.3, 0.5, 0.8, 1].filter(
            (x) => source !== 'line' || x <= 0.5,
          )}
          onPick={(rate) => change({ rate })}
        />
        <Option
          label="Số vòng tối đa"
          value={s.steps}
          values={[10, 30, 60, 100, 200]}
          onPick={(steps) => change({ steps })}
        />
      </>
    )
  const sidebar = (
    <>
      <div className="flex between data-heading">
        <h2>{source === 'curve' ? 'Tham số' : 'Dữ liệu'}</h2>
        <Action
          icon="reset"
          onClick={() => {
            configure(defaults(id))
            pick(options.includes('query') ? 'query' : options[0])
            setSeed('42')
            update(startData(id))
          }}
        >
          Mẫu gốc
        </Action>
      </div>
      {source !== 'curve' && (
        <form
          className="ml-seed flex"
          onSubmit={(e) => {
            e.preventDefault()
            if (seed) generate(seed)
          }}
        >
          <label>
            Seed
            <input
              aria-label="Mã seed"
              value={seed}
              maxLength={9}
              inputMode="numeric"
              onFocus={controls.pause}
              onChange={(e) => {
                if (/^\d{0,9}$/.test(e.target.value)) setSeed(e.target.value)
              }}
            />
          </label>
          <Tool name="seed" label="Tạo mẫu ngẫu nhiên" onClick={() => generate(randomSeed())} />
          <Action type="submit" disabled={!seed}>
            Tạo mẫu
          </Action>
        </form>
      )}
      <div className="ml-params">
        {source === 'binary' && (
          <label className="ml-param">
            Kiểu mẫu
            <select
              value={data.shape ?? 'blobs'}
              aria-label="Kiểu mẫu"
              onChange={(e) => update(dataset(source, data.seed ?? 42, 3, e.target.value as Shape))}
            >
              {Object.entries(shapes).map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {paramsUI}
      </div>
      <dl className="metrics" aria-label="Kết quả thí nghiệm">
        {summary.metrics.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="ml-result mono">{summary.formula}</div>
      <div className="ml-history">
        <div>{summary.title}</div>
        {f.kind === 'neighbors' ? (
          <div className="ml-nearest">
            {f.nearest.length ? (
              f.nearest.map((i) => {
                const p = data.points[i]
                return (
                  <span key={i} style={{ color: tone(1 - p.label) }}>
                    {p.label ? 'B' : 'A'} ·{' '}
                    {round(Math.sqrt((p.x - data.query.x) ** 2 + (p.y - data.query.y) ** 2))}
                  </span>
                )
              })
            ) : (
              <small>Chưa xét điểm nào</small>
            )}
          </div>
        ) : (
          <Trend frames={frames} index={index} />
        )}
      </div>
      <p>{summary.note}</p>
    </>
  )
  const explanation =
    notice.text && notice.index === index && !player.running
      ? notice.text
      : index === 0
        ? tool === 'remove'
          ? 'Chạm vào một điểm để xóa. Chọn lại công cụ thêm điểm để kéo điểm.'
          : id === 'neural-network'
            ? 'Nhấn Chạy thử để xem ranh giới uốn dần quanh lớp A. Bạn có thể thêm điểm hoặc kéo dấu hỏi.'
            : hints[source]
        : explain(f, data, s)
  return (
    <Simulation
      item={s.median ? { ...item, worst: 'O(t·n·(k + log n))' } : item}
      player={player}
      inspect={{ type: 'model', id, frames, data, settings: s }}
      captureOptions={{ guides: guide }}
      extra={switcher}
      status={status}
      chart={chart}
      sidebar={sidebar}
      explanation={explanation}
      below={
        source === 'binary' && (
          <>
            {f.kind === 'net' && <Network net={f} query={data.query} />}
            <Scores f={f} data={data} s={s} onHoldout={(holdout) => change({ holdout })} />
          </>
        )
      }
    />
  )
}
