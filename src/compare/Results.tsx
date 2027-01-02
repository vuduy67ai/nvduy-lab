import { useState } from 'react'
import { Action } from '../ui/Controls'
import { lookup, type AlgorithmId } from '../library/catalog'
import { evaluate, round, trainingPoints } from '../ml/model'
import { indexAt, report, span, title, type Group, type Lane, type Job } from './study'

type Cost = [string, string, string]
const lin = 'O(n)',
  sq = 'O(n²)',
  log = 'O(n log n)',
  byMap = 'Tùy bản đồ',
  byData = 'Tùy dữ liệu'
const cases: Record<AlgorithmId, Cost> = {
  'bubble-sort': [
    lin,
    sq,
    'Dãy đã tăng chỉ cần một lượt. Nếu dãy giảm, mỗi cặp ngược thứ tự đều phải đổi chỗ.',
  ],
  'selection-sort': [
    sq,
    sq,
    'Luôn so sánh n(n − 1)/2 cặp, dù dãy đã tăng. Mỗi lượt đổi chỗ tối đa một lần.',
  ],
  'insertion-sort': [
    lin,
    sq,
    'Dãy gần tăng cần ít lần dịch. Khi dãy giảm, mỗi khóa đi qua toàn bộ đoạn phía trước.',
  ],
  'quick-sort': [
    log,
    log,
    'Chọn phần tử cuối làm chốt. Chia đều giúp giảm độ sâu, còn dãy tăng, giảm hoặc toàn giá trị bằng nhau tạo các nhánh lệch. Trung bình giả sử hoán vị ngẫu nhiên với các khóa khác nhau.',
  ],
  'merge-sort': [
    log,
    log,
    'Mỗi lượt ghi lại cả dãy. Số lượt tăng theo log₂ n, kể cả khi đầu vào đã có thứ tự.',
  ],
  'linear-search': [
    'O(1)',
    lin,
    'Dừng ngay nếu số cần tìm đứng đầu. Khi số nằm ở cuối hoặc vắng mặt, thuật toán xét cả dãy.',
  ],
  'binary-search': [
    'O(1)',
    'O(log n)',
    'Gặp đúng ở giữa chỉ cần một lần so sánh. Mỗi lần bỏ qua một nửa đoạn còn lại. Phép đo chỉ tính giai đoạn tìm kiếm.',
  ],
  bfs: [
    'O(V)',
    byMap,
    'Đích gần có thể nằm ở lớp đầu. Khi đích bị cô lập, BFS duyệt hết vùng kết nối. Luôn tối thiểu số bước nếu có đường.',
  ],
  dfs: [
    'O(V)',
    byMap,
    'Gặp ngay đích khi đi đúng nhánh. Có thể phải quay lui qua nhiều ngõ cụt. Đường đầu tiên tìm thấy có thể dài.',
  ],
  dijkstra: [
    'O(V)',
    byMap,
    'Ưu tiên chi phí đã đi. Khi nhiều đường có chi phí gần nhau, hàng đợi có thể phải xử lý gần hết bản đồ.',
  ],
  'a-star': [
    'O(V)',
    byMap,
    'Ước lượng Manhattan hiệu quả trên lưới trống. Tường và địa hình đắt có thể khiến A* phải duyệt nhiều ô như Dijkstra.',
  ],
  'k-means': [
    'O(n·k)',
    byData,
    'Nhãn ổn định sớm giúp giảm số vòng. Nếu nhiều điểm đổi cụm, cần gán lại nhiều lần.',
  ],
  knn: [
    lin,
    log,
    'Tính khoảng cách đến mọi điểm rồi sắp xếp. Mốc tuyến tính chỉ áp dụng khi cách sắp xếp thích ứng nhận ra dữ liệu đã có thứ tự.',
  ],
  'linear-regression': [
    lin,
    byData,
    'Mỗi vòng xét n mẫu. Mô hình dừng khi gradient đủ nhỏ hoặc đạt giới hạn số vòng.',
  ],
  'logistic-regression': [
    lin,
    byData,
    'Mỗi lần cập nhật xét tất cả điểm. Tốc độ học và cách phân bố hai lớp ảnh hưởng đến thời điểm dừng.',
  ],
  'gradient-descent': [
    'O(1)',
    byData,
    'Ở gần cực tiểu, mô phỏng có thể dừng ngay sau một lần cập nhật. Tốc độ học nhỏ có thể cần hết số vòng cho phép.',
  ],
  'neural-network': [
    'O(n·h)',
    byData,
    'Mỗi vòng tính xuôi rồi tính ngược qua mọi nơ-ron cho từng điểm. Thêm nơ-ron thì ranh giới linh hoạt hơn nhưng mỗi vòng chậm hơn.',
  ],
}
function cost(job: Job): [string, string, string, string] {
  if (job.kind === 'model' && job.id === 'k-means' && job.s.median)
    return [
      'O(n·k)',
      byData,
      'O(t·n·(k + log n))',
      'Sắp xếp từng trục để lấy trung vị. Chi phí phụ thuộc kích thước từng cụm và số vòng gán lại.',
    ]
  const [best, avg, note] = cases[job.id]
  return [best, avg, lookup(job.id).worst, note]
}
const definitions: Record<Group, string> = {
  sorting: 'n là số phần tử. Cột trung bình xét các hoán vị ngẫu nhiên.',
  searching:
    'n là độ dài dãy đã sắp xếp. Trung bình giả sử số cần tìm có thể nằm ở mỗi vị trí với xác suất như nhau.',
  graph:
    'V là tổng số ô, E là số cạnh đi được. Cả bốn cách đều khởi tạo mảng cho V ô. Độ phức tạp trung bình phụ thuộc cách bố trí tường, chi phí và hai đầu.',
  binary:
    'n là số điểm đã học, t là số vòng, h là số nơ-ron ẩn. KNN xét một truy vấn. Hồi quy logistic và mạng nơ-ron gồm cả quá trình học lẫn dự đoán.',
  cluster: 'n là số điểm, k là số cụm, t là số vòng. Hai cách cùng khởi tạo từ k điểm đầu.',
  line: 'n là số điểm, t là số vòng. Các đường hồi quy dùng chung giới hạn số vòng.',
  curve: 't là số vòng tối đa. Mỗi bước tính đạo hàm bậc nhất của cùng một hàm bậc hai.',
}
type Metric =
  | 'So sánh'
  | 'Đổi chỗ'
  | 'Ghi'
  | 'Đã duyệt'
  | 'Độ dài'
  | 'Chi phí'
  | 'Thời gian'
  | 'Lượt xét điểm'
  | 'Tỉ lệ đúng'
  | 'Bước mô phỏng'
  | 'Vòng'
  | 'MSE'
  | 'J(w)'
  | 'Khoảng cách'
function options(g: Group): Metric[] {
  switch (g) {
    case 'sorting':
      return ['So sánh', 'Đổi chỗ', 'Ghi']
    case 'searching':
      return ['So sánh']
    case 'graph':
      return ['Đã duyệt', 'Độ dài', 'Chi phí']
    case 'cluster':
      return ['Vòng', 'Khoảng cách']
    case 'line':
      return ['MSE', 'Vòng']
    case 'curve':
      return ['J(w)', 'Vòng']
    case 'binary':
      return ['Lượt xét điểm', 'Tỉ lệ đúng', 'Bước mô phỏng']
  }
}
function value(l: Lane, step: number, key: Metric, time: number | null): number | null {
  const i = indexAt(l, step)
  if (key === 'Bước mô phỏng') return i
  if (key === 'Thời gian') return time
  if (l.kind === 'graph') {
    const f = l.frames[i]
    return key === 'Đã duyệt' ? f.count : key === 'Độ dài' ? f.length : f.cost
  }
  if (l.kind === 'numbers') {
    const f = l.frames[i]
    return key === 'So sánh' ? f.comparisons : key === 'Đổi chỗ' ? f.swaps : f.writes
  }
  const f = l.frames[i],
    { data, s } = l.job
  const learned = trainingPoints(data.points, s).length
  if (key === 'Tỉ lệ đúng') {
    const test = evaluate(f, data, s, s.holdout ? 'test' : 'train')
    return test.total ? 100 * test.accuracy : null
  }
  if (key === 'Lượt xét điểm')
    return f.kind === 'neighbors' ? (i === 0 ? 0 : learned) : f.iteration * learned
  if (key === 'Khoảng cách') return f.iteration * l.job.s.k * l.job.data.points.length
  return key === 'Vòng' || f.kind === 'neighbors' ? f.iteration : f.loss
}
function outcome(lanes: Lane[], g: Group, step: number, metric: Metric, values: (number | null)[]) {
  if (metric === 'Thời gian')
    return 'Mỗi cột biểu diễn thời gian tính trọn một lần trên thiết bị này. Chênh lệch rất nhỏ có thể do độ phân giải đồng hồ hoặc tải của máy.'
  const pointsNote =
    metric === 'Lượt xét điểm'
      ? 'KNN xét mỗi điểm một lần để tìm láng giềng. Mô hình học bằng gradient xét toàn bộ điểm mỗi lần cập nhật trọng số. '
      : ''
  if (metric === 'Tỉ lệ đúng')
    return lanes[0].kind === 'model' && lanes[0].job.s.holdout
      ? 'Phần trăm đoán đúng trên các điểm chưa học. Mọi mô hình được chấm bằng cùng những điểm này, nên đây là cách so sánh công bằng nhất.'
      : 'Phần trăm đoán đúng trên chính các điểm đã học. Chọn “Giữ lại điểm kiểm tra” ở phía trên để chấm bằng điểm mới.'
  if (pointsNote && step < span(lanes)) return pointsNote
  if (step < span(lanes))
    return metric === 'Khoảng cách'
      ? 'Số lần xét cặp điểm và tâm trong các vòng gán cụm.'
      : metric === 'Bước mô phỏng'
        ? 'Mỗi bước biểu diễn một thao tác của mô hình. Số bước không thể hiện tốc độ tính toán.'
        : 'Các cột cập nhật theo bước đang xem. Chọn “Xem kết quả” để tới cuối.'
  if (g === 'binary') {
    const votes = lanes.map((l) => report(l, step).stats[2][1])
    return (
      pointsNote +
      (new Set(votes).size === 1
        ? (votes.length === 2 ? 'Hai' : 'Cả ba') + ' mô hình cùng chọn lớp ' + votes[0] + '.'
        : lanes.map((l, i) => title(l.job) + ' chọn lớp ' + votes[i]).join(', ') + '.') +
      ' Tỉ lệ phiếu của láng giềng và xác suất của mô hình có ý nghĩa khác nhau.'
    )
  }
  if (g === 'graph') {
    if (lanes[0].kind === 'graph' && !lanes[0].trace.path.length)
      return 'Đích bị cô lập. Không có đường đi nên độ dài và chi phí được để trống.'
    return 'BFS tối ưu số bước. Dijkstra và A* tối ưu tổng chi phí. DFS đi theo nhánh đầu tiên tìm được. Số ô đã duyệt cho biết phạm vi tìm kiếm.'
  }
  if (g === 'cluster')
    return 'K-Means giảm tổng bình phương khoảng cách Euclid, K-Medians giảm tổng khoảng cách Manhattan. Hãy đối chiếu số vòng và vị trí tâm vì hai hàm mục tiêu khác đơn vị.'
  if (g === 'line' || g === 'curve')
    return g === 'line'
      ? 'MSE càng nhỏ thì đường thẳng càng khớp dữ liệu đang xét. Nên xem cả số vòng cần để đạt sai số đó.'
      : 'Quan sát cả giá trị J(w) và trạng thái kết thúc. Dừng sớm cũng có thể do dao động hoặc bước nhảy vượt miền.'
  const min = Math.min(...values.filter((v): v is number => v !== null))
  const names = lanes.filter((_, i) => values[i] === min).map((l) => title(l.job))
  const what =
    metric === 'So sánh' ? 'lần so sánh' : metric === 'Đổi chỗ' ? 'lần đổi chỗ' : 'lần ghi'
  const start =
    names.length === lanes.length
      ? 'Các thuật toán cùng thực hiện ' + min + ' ' + what + '.'
      : names.join(' và ') + ' có ít ' + what + ' nhất trên dãy này (' + min + ').'
  return (
    start +
    (g === 'searching'
      ? ' Cả hai dùng cùng dãy tăng dần, bỏ qua thời gian sắp xếp.'
      : ' Một lần đổi chỗ được tính là hai lần ghi.')
  )
}
function precise(n: number) {
  if (n === 0) return '0'
  if (n < 0.0001) return '< 0,0001'
  return round(n, n < 0.01 ? 4 : n < 1 ? 3 : 2)
}
interface Props {
  lanes: Lane[]
  index: number
  group: Group
  times: (number | null)[] | null
  seconds: number
  remeasure: () => void
}
export function Results({ lanes, index, group, times, seconds, remeasure }: Props) {
  const opts = [...options(group), 'Thời gian'] as Metric[]
  const [metric, pick] = useState<Metric>(opts[0])
  const values = lanes.map((l, i) => value(l, index, metric, times?.[i] ?? null))
  const maximum = Math.max(0, ...values.map((v) => v ?? 0))
  const finished = index === span(lanes)
  const analyses = group === 'line' || group === 'curve' ? lanes.slice(0, 1) : lanes
  return (
    <section className="cmp-results" id="ket-qua" aria-labelledby="results-title">
      <div className="cmp-report-heading flex between">
        <h2 id="results-title">{finished ? 'Tổng kết' : 'Số liệu từng bước'}</h2>
        <label className="cmp-choice flex">
          Biểu đồ
          <select
            aria-label="Chỉ số so sánh"
            value={metric}
            onChange={(e) => pick(e.target.value as Metric)}
          >
            {opts.map((k) => (
              <option key={k} value={k}>
                {k === 'Thời gian'
                  ? 'Thời gian (µs)'
                  : k === 'Khoảng cách'
                    ? 'Cặp điểm và tâm'
                    : k === 'Tỉ lệ đúng'
                      ? 'Tỉ lệ đúng (%)'
                      : k}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="cmp-summary">
        <div>
          <div className="cmp-bars" role="group" aria-label={'Biểu đồ ' + metric}>
            {lanes.map(({ job }, i) => (
              <div className={'cmp-bar cmp-tone-' + i} key={title(job)}>
                <span>{title(job)}</span>
                <div aria-hidden="true">
                  <i style={{ width: (maximum ? (100 * (values[i] ?? 0)) / maximum : 0) + '%' }} />
                </div>
                <b className="mono">{values[i] === null ? '–' : precise(values[i])}</b>
              </div>
            ))}
          </div>
          <p>{outcome(lanes, group, index, metric, values)}</p>
        </div>
        <div className="cmp-timing">
          <div className="flex between">
            <h3>Thời gian tính</h3>
            <Action icon="reset" disabled={times === null} onClick={remeasure}>
              {times ? 'Đo lại' : 'Đang đo…'}
            </Action>
          </div>
          {lanes.map(({ job }, i) => (
            <div className={'cmp-duration flex between cmp-tone-' + i} key={title(job)}>
              <span className="flex">
                <span className="cmp-dot" />
                {title(job)}
              </span>
              <code>
                {!times ? '…' : times[i] === null ? 'Chưa đo được' : precise(times[i]) + ' µs'}
              </code>
            </div>
          ))}
          <p>
            Trung vị của 5 lượt đo theo lô, quy về một lần tính. Thời lượng phát từ đầu đến cuối ở
            tốc độ đang chọn là khoảng <b>{round(seconds, 2)} giây</b>.
          </p>
        </div>
      </div>
      <div className="cmp-analysis">
        <h2>Độ phức tạp thời gian</h2>
        <p>{definitions[group]}</p>
        <div className="cmp-big-heading" aria-hidden="true">
          <span>Thuật toán</span>
          <span>Tốt nhất</span>
          <span>Trung bình</span>
          <span>Xấu nhất</span>
        </div>
        {analyses.map(({ job }, i) => {
          const [best, avg, worst, note] = cost(job)
          const name = group === 'line' || group === 'curve' ? lookup(job.id).name : title(job)
          return (
            <div key={name} className={'cmp-case cmp-tone-' + i}>
              <div className="cmp-grid">
                <h3 className="flex">
                  <span className="cmp-dot" />
                  {name}
                </h3>
                {[best, avg, worst].map((v, j) => (
                  <div key={j}>
                    <span>{['Tốt nhất', 'Trung bình', 'Xấu nhất'][j]}</span>
                    <code>{v}</code>
                  </div>
                ))}
              </div>
              <p>{note}</p>
            </div>
          )
        })}
      </div>
    </section>
  )
}
