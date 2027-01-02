import { useState } from 'react'
import { Link } from 'react-router-dom'
import { exampleBoard } from '../graph/board'
import { route } from '../graph/search'
import { Icon } from '../ui/Controls'
import { reveal } from '../motion'

const board = exampleBoard()
const examples = (['bfs', 'dijkstra'] as const).map((id) => {
  const record = route(board, id)
  return {
    id,
    label: id === 'bfs' ? 'BFS' : 'Dijkstra',
    path: record.path,
    cost: record.cost[board.goal],
  }
})
const cx = (i: number) => 20 + (i % board.width) * 40
const cy = (i: number) => 20 + Math.floor(i / board.width) * 40
const points = (indexes: number[]) => indexes.map((i) => cx(i) + ',' + cy(i)).join(' ')
const walls = board.cells
  .flatMap((v, i) => (v ? [] : ['M' + (cx(i) - 17) + ' ' + (cy(i) - 17) + 'h34v34h-34Z']))
  .join('')
export function RouteDemo() {
  const [active, set] = useState(0)
  const t = examples[active]
  const other = examples[1 - active]
  return (
    <section className="section">
      <div className="wrap route-demo">
        <div>
          <h2 className="title ruled" ref={reveal}>
            Đường ngắn hơn
            <br /> có rẻ hơn?
          </h2>
          <p className="lead">
            Mỗi ô thường tốn 1 điểm. Ba ô màu vàng tốn 5 điểm mỗi ô. Thử đổi thuật toán để xem khi
            nào đi vòng lại có lợi.
          </p>
          <div className="route-choices" role="group" aria-label="Chọn đường đi">
            {examples.map(({ id, label, path, cost }, i) => (
              <button key={id} type="button" onClick={() => set(i)} aria-pressed={active === i}>
                <span>{label}</span>
                <span>{path.length - 1} bước</span>
                <b>{cost} điểm</b>
              </button>
            ))}
          </div>
          <Link className="text-link" to="/so-sanh?topic=graph" state={{ example: true }}>
            So sánh trên bản đồ này <Icon name="arrow" />
          </Link>
        </div>
        <div className="route-map rise" ref={reveal}>
          <svg
            viewBox="0 0 680 360"
            role="img"
            aria-label={t.label + ' đi ' + (t.path.length - 1) + ' bước với tổng chi phí ' + t.cost}
          >
            <defs>
              <pattern id="board-dots" width="40" height="40" patternUnits="userSpaceOnUse">
                <circle cx="20" cy="20" r="2" fill="var(--secondary)" opacity=".42" />
              </pattern>
              <pattern
                id="board-walls"
                width="7"
                height="7"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(40)"
              >
                <rect width="7" height="7" fill="var(--line)" opacity=".42" />
                <path d="M0 0v7" stroke="var(--secondary)" strokeWidth="1.5" />
              </pattern>
            </defs>
            <rect width="680" height="360" fill="url(#board-dots)" />
            <path d={walls} fill="url(#board-walls)" />
            <polyline
              points={points(other.path)}
              stroke="var(--secondary)"
              fill="none"
              strokeWidth="2.5"
              strokeDasharray="6 8"
              opacity=".6"
            />
            <polyline
              className="route-signal"
              key={t.id}
              points={points(t.path)}
              stroke="currentColor"
              fill="none"
              strokeWidth="6"
              strokeLinejoin="round"
              pathLength="1"
            />
            {board.cells.map(
              (v, i) =>
                v > 1 && (
                  <g key={i} transform={'translate(' + cx(i) + ' ' + cy(i) + ')'}>
                    <rect
                      x="-15"
                      y="-15"
                      width="30"
                      height="30"
                      fill="var(--paper)"
                      stroke="var(--focus)"
                      strokeWidth="1.5"
                    />
                    <text
                      textAnchor="middle"
                      y="7"
                      fill="var(--focus)"
                      fontFamily="var(--mono)"
                      fontSize="21"
                    >
                      {v}
                    </text>
                  </g>
                ),
            )}
            <circle cx={cx(board.start)} cy={cy(board.start)} r="15" fill="currentColor" />
            <path d="M56 172l11 8-11 8Z" fill="var(--paper)" />
            <circle
              cx={cx(board.goal)}
              cy={cy(board.goal)}
              r="13"
              fill="var(--paper)"
              stroke="var(--guide)"
              strokeWidth="4"
            />
            <circle cx={cx(board.goal)} cy={cy(board.goal)} r="6" fill="var(--guide)" />
          </svg>
          <div className="route-note" role="status">
            <span>{t.label}</span>
            {active ? 'Đi thêm 6 bước, tiết kiệm 6 điểm.' : 'Ít bước nhất, đi qua cả 3 ô giá cao.'}
          </div>
        </div>
      </div>
    </section>
  )
}
