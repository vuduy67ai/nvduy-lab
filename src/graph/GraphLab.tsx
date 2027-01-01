import { useLaunch } from '../share/launch'
import { useState, useMemo } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { graphIds, lookup, type Algorithm, type GraphId } from '../library/catalog'
import { Timeline } from '../arrays/Chart'
import { Simulation } from '../simulation/Stage'
import { usePlayback } from '../simulation/usePlayback'
import { randomSeed } from '../simulation/dataset'
import { Action, Tool } from '../ui/Controls'
import { type Board, type Brush, exampleBoard, maze, cellName } from './board'
import { solve, type Trace, type GraphFrame } from './search'
import { Grid } from './Grid'
import './graph.css'

const sample = exampleBoard()
const tools = { wall: 'Tường', weight: 'Trọng số', erase: 'Tẩy', start: 'Đầu', goal: 'Đích' }
const rules = {
  bfs: 'BFS duyệt theo lớp nên tìm được đường ít bước nhất. Nếu chi phí mỗi bước bằng nhau, đó cũng là đường rẻ nhất.',
  dfs: 'DFS đi hết một nhánh rồi quay lui khi gặp ngõ cụt. Cách duyệt này tìm được đường nếu có, nhưng không bảo đảm ít bước hay chi phí thấp nhất.',
  dijkstra:
    'Dijkstra ưu tiên ô có chi phí tích lũy nhỏ nhất. Khi các trọng số không âm, đường tới đích có tổng chi phí thấp nhất.',
  'a-star':
    'A* cộng chi phí đã đi với khoảng cách Manhattan tới đích. Trên lưới bốn hướng, mỗi bước tốn ít nhất 1 nên ước lượng này bảo đảm tìm được đường có chi phí thấp nhất.',
}
function describe(
  id: GraphId,
  board: Board,
  trace: Trace,
  frame: GraphFrame,
  brush: Brush,
  weight: number,
) {
  const cell = frame.cell < 0 ? '' : cellName(board, frame.cell)
  const dest = cellName(board, board.goal)
  const v = trace.visits[frame.count - 1]
  switch (frame.phase) {
    case 'ready':
      if (brush === 'goal' || brush === 'start')
        return (
          'Chọn một ô thường để đặt ' +
          (brush === 'start' ? 'điểm đầu' : 'đích') +
          '. Bạn cũng có thể kéo trực tiếp hai điểm trên lưới.'
        )
      if (brush === 'weight')
        return (
          'Quét lên các ô để đặt chi phí ' +
          weight +
          '. Đi vào ô thường tốn 1. Điểm đầu không tính phí.'
        )
      if (brush === 'erase') return 'Kéo qua tường hoặc ô có trọng số để biến chúng thành ô thường.'
      return (
        'Kéo để vẽ tường hoặc di chuyển hai điểm. Chọn “Chạy thử” để tìm đường từ ' +
        cellName(board, board.start) +
        ' đến ' +
        dest +
        '.'
      )
    case 'visit':
      if (frame.cell === board.goal)
        return (
          'Đã đến ' +
          dest +
          ' sau khi duyệt ' +
          frame.count +
          ' ô. Tiếp theo, xem lại đường đi từ điểm đầu.'
        )
      if (id === 'bfs')
        return (
          'BFS xét ô ' +
          cell +
          ' ở lớp ' +
          v.depth +
          ', cách điểm đầu ' +
          v.depth +
          ' bước. Mỗi ô kề chưa gặp sẽ được xếp vào cuối hàng đợi.'
        )
      if (id === 'dfs') {
        const prev = trace.visits[frame.count - 2]
        return !prev
          ? 'Bắt đầu từ ' + cell + '. Thử lần lượt các hướng lên, phải, xuống và trái.'
          : prev.depth >= v.depth
            ? 'Đã quay lui ' +
              (prev.depth - v.depth + 1) +
              ' bước để mở nhánh mới qua ' +
              cell +
              '.'
            : 'Đi sâu thêm một bước đến ' + cell + '. Độ sâu hiện tại là ' + v.depth + '.'
      }
      if (id === 'dijkstra')
        return (
          'Chọn ' +
          cell +
          ' vì ô này có chi phí thấp nhất trong hàng đợi. Chi phí từ điểm đầu đến đây là ' +
          v.cost +
          '.'
        )
      return (
        'Chọn ' +
        cell +
        ' với tổng ưu tiên thấp nhất. Chi phí đã đi là ' +
        v.cost +
        ', khoảng cách Manhattan còn lại là ' +
        v.h +
        '.'
      )
    case 'path':
      return (
        'Đi vào ' +
        cell +
        ' tốn ' +
        board.cells[frame.cell] +
        '. Đã đi ' +
        frame.length +
        ' bước với tổng chi phí ' +
        frame.cost +
        '.'
      )
    case 'found':
      return (
        'Đã tìm thấy đường đến ' +
        dest +
        ' dài ' +
        frame.length +
        ' bước, tổng chi phí ' +
        frame.cost +
        '. ' +
        (id === 'dfs'
          ? 'Thử BFS trên cùng bản đồ để tìm đường ít bước nhất.'
          : id === 'bfs'
            ? 'BFS tối ưu số bước. Thử Dijkstra để đối chiếu chi phí.'
            : 'Đây là chi phí thấp nhất trên bản đồ này.')
      )
    case 'absent':
      return (
        'Không có đường đến ' +
        dest +
        '. Đã duyệt hết ' +
        frame.count +
        ' ô có thể tới từ điểm đầu. Hãy thử tẩy một đoạn tường.'
      )
  }
}
interface Props {
  item: Extract<Algorithm, { topic: 'graph' }>
  data?: Board
  apply: (map: Board) => void
}
export default function GraphLab({ item, data, apply }: Props) {
  const { state } = useLocation()
  const board = data ?? sample,
    id = item.id
  const [brush, setBrush] = useState<Brush>('wall')
  const [weight, setWeight] = useState(5)
  const [numbered, setNumbered] = useState(useLaunch()?.numbered ?? false)
  const [seed, setSeed] = useState(String(board.seed ?? 42))
  const trace = useMemo(() => solve(board, id), [board, id])
  const player = usePlayback(trace.frames, 110)
  const { frame, controls } = player
  const selection = trace.visits[frame.count - 1]
  const [open, show] = useState(false)
  function replace(next: Board) {
    controls.reset()
    show(false)
    apply(next)
  }
  function generate(code: string) {
    setSeed(code)
    replace(maze(Number(code)))
  }
  const valid = /^[0-9]{1,9}$/.test(seed)
  const choose = (tool: Brush) => {
    controls.pause()
    setBrush(tool)
  }
  const toolbar = (
    <div className="brushes flex" role="group" aria-label="Công cụ vẽ">
      {(Object.keys(tools) as Brush[]).map((tool) => (
        <div key={tool} className="brush flex">
          <button
            type="button"
            data-tool={tool}
            aria-pressed={brush === tool}
            onClick={() => choose(tool)}
          >
            <i aria-hidden="true" />
            {tools[tool]}
          </button>
          {tool === 'weight' && (
            <select
              aria-label="Chi phí của ô"
              value={weight}
              onChange={(e) => {
                setWeight(Number(e.target.value))
                choose('weight')
              }}
            >
              {[2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          )}
        </div>
      ))}
    </div>
  )
  const options = (
    <div className="algo-links flex" role="group" aria-label="Đổi thuật toán trên cùng bản đồ">
      {graphIds.map((k) => (
        <Link
          key={k}
          aria-current={k === id ? 'page' : undefined}
          to={lookup(k).path}
          state={state}
        >
          {lookup(k).name}
        </Link>
      ))}
    </div>
  )
  const chart = (
    <>
      <Grid
        board={board}
        frame={frame}
        trace={trace}
        brush={brush}
        weight={weight}
        numbered={numbered}
        apply={replace}
        reset={controls.reset}
      />
      <div className="map-key flex">
        <span>
          <i />
          Đã duyệt
        </span>
        <span>
          <i />
          Đường đi
        </span>
        <label className="flex">
          <input
            type="checkbox"
            checked={numbered}
            onChange={(e) => setNumbered(e.target.checked)}
          />
          Thứ tự duyệt
        </label>
      </div>
      <Timeline player={player} />
    </>
  )
  const sidebar = (
    <>
      <div className="data-heading flex between">
        <h2>Bản đồ</h2>
        <div className="map-buttons flex">
          <Action onClick={() => replace(exampleBoard())}>Mẫu</Action>
          <Action onClick={() => replace(exampleBoard(true))}>Làm trống</Action>
        </div>
      </div>
      <form
        className="maze-tools flex"
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) generate(seed)
        }}
      >
        <label>
          Seed{' '}
          <input
            aria-label="Mã mê cung"
            value={seed}
            inputMode="numeric"
            autoComplete="off"
            maxLength={9}
            placeholder="42"
            aria-invalid={!valid}
            onFocus={controls.pause}
            onChange={(e) => {
              if (/^\d{0,9}$/.test(e.target.value)) setSeed(e.target.value)
            }}
          />
        </label>
        <Tool label="Tạo mê cung ngẫu nhiên" name="seed" onClick={() => generate(randomSeed())} />
        <Action type="submit" disabled={!valid}>
          Tạo mê cung
        </Action>
      </form>
      <dl className="metrics" aria-label="Kết quả tìm đường">
        <div>
          <dt>Đã duyệt</dt>
          <dd>{frame.count}</dd>
        </div>
        <div>
          <dt>Độ dài</dt>
          <dd>{frame.length ?? '–'}</dd>
        </div>
        <div>
          <dt>Chi phí</dt>
          <dd>{frame.cost ?? '–'}</dd>
        </div>
      </dl>
      <div className="map-readout">
        <div className="flex between">
          <span>
            {frame.phase === 'ready'
              ? 'Điểm đầu và đích'
              : frame.phase === 'absent'
                ? 'Không có đường đi'
                : frame.phase === 'found'
                  ? 'Đã tới đích'
                  : frame.phase === 'path'
                    ? 'Đang vẽ đường đi'
                    : 'Ô vừa duyệt'}
          </span>
          <code>
            {frame.phase === 'ready'
              ? cellName(board, board.start) + ' → ' + cellName(board, board.goal)
              : frame.cell < 0
                ? '–'
                : cellName(board, frame.cell)}
          </code>
        </div>
        {selection && frame.phase === 'visit' && (
          <div className="graph-score mono">
            {id === 'a-star'
              ? 'f = g + h = ' +
                selection.cost +
                ' + ' +
                selection.h +
                ' = ' +
                (selection.cost + selection.h)
              : id === 'dijkstra'
                ? 'g = ' + selection.cost
                : (id === 'bfs' ? 'Lớp ' : 'Độ sâu ') + selection.depth}
          </div>
        )}
        {frame.count > 0 && (
          <div className="graph-log">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => {
                controls.pause()
                show(!open)
              }}
            >
              Danh sách ô đã duyệt <span aria-hidden="true">{open ? '−' : '+'}</span>
            </button>
            {open && (
              <ol aria-label="Các ô theo thứ tự duyệt">
                {trace.visits.slice(0, frame.count).map((v, i) => (
                  <li key={v.cell}>
                    <span>{i + 1}</span>
                    {cellName(board, v.cell)}
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
      <h3>{id === 'dfs' ? 'DFS có tìm đường ngắn nhất?' : item.name + ' tối ưu điều gì?'}</h3>
      <p>{rules[id]}</p>
      <p>
        Đi ngang hoặc dọc. Mỗi bước tốn 1, trừ khi ô đi vào ghi chi phí khác. Độ dài tính theo số
        bước.
      </p>
    </>
  )
  return (
    <Simulation
      item={item}
      player={player}
      inspect={{ type: 'grid', id, board, trace }}
      captureOptions={{ numbered }}
      extra={options}
      status={toolbar}
      chart={chart}
      sidebar={sidebar}
      explanation={describe(id, board, trace, frame, brush, weight)}
    />
  )
}
