import { memo, useState, useId, useRef, type PointerEvent, type KeyboardEvent } from 'react'
import { cellName, stroke, paint, type Board, type Brush } from './board'
import type { GraphFrame, Trace } from './search'

interface Props {
  board: Board
  trace: Trace
  frame: GraphFrame
  brush: Brush
  weight: number
  numbered: boolean
  reset: () => void
  apply: (next: Board) => void
}
type Gesture = { id: number; at: number; tool: Brush; map: Board }

export function Grid({ board, trace, frame, brush, weight, numbered, reset, apply }: Props) {
  const uid = useId()
  const drag = useRef<Gesture | null>(null)
  const [preview, show] = useState<Board>()
  const [focus, select] = useState(board.start)
  const map = preview ?? board
  const { width: w, height: h, cells, start, goal } = map
  const x = (i: number) => (i % w) * 40 + 20
  const y = (i: number) => Math.floor(i / w) * 40 + 20
  const rows = Array.from({ length: h }, (_, i) => i)
  const cols = Array.from({ length: w }, (_, i) => i)
  function index(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const c = Math.floor(((e.clientX - rect.left) * w) / rect.width)
    const r = Math.floor(((e.clientY - rect.top) * h) / rect.height)
    return c >= 0 && c < w && r >= 0 && r < h ? r * w + c : -1
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (drag.current || e.button !== 0 || !e.isPrimary) return
    const at = index(e)
    if (at < 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    reset()
    const tool =
      at === board.start
        ? 'start'
        : at === board.goal
          ? 'goal'
          : (brush === 'wall' && cells[at] === 0) || (brush === 'weight' && cells[at] === weight)
            ? 'erase'
            : brush
    const next = paint(board, tool, at, weight)
    drag.current = { id: e.pointerId, tool, at, map: next }
    show(next)
    select(at)
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const pen = drag.current
    if (!pen || pen.id !== e.pointerId) return
    const at = index(e)
    if (at < 0 || at === pen.at) return
    pen.map = stroke(pen.map, pen.tool, pen.at, at, weight)
    pen.at = at
    show(pen.map)
    select(at)
  }
  function end(e: PointerEvent<SVGSVGElement>) {
    if (drag.current?.id !== e.pointerId) return
    if (e.type === 'pointerup') {
      move(e)
      if (drag.current.map !== board) apply(drag.current.map)
    }
    drag.current = null
    show(undefined)
  }
  function key(e: KeyboardEvent<SVGSVGElement>) {
    if (drag.current || e.altKey || e.ctrlKey || e.metaKey) return
    let at = focus
    switch (e.key) {
      case 'ArrowLeft':
        if (at % w) at--
        break
      case 'ArrowRight':
        if (at % w < w - 1) at++
        break
      case 'ArrowUp':
        if (at >= w) at -= w
        break
      case 'ArrowDown':
        if (at < cells.length - w) at += w
        break
      case 'Home':
        at = 0
        break
      case 'End':
        at = cells.length - 1
        break
      case 'Enter':
      case ' ':
      case 'Backspace':
      case 'Delete': {
        reset()
        const mode =
          e.key === 'Delete' || e.key === 'Backspace' || (brush === 'wall' && cells[at] === 0)
            ? 'erase'
            : brush
        const next = paint(board, mode, at, weight)
        if (next !== board) apply(next)
        break
      }
      default:
        return
    }
    e.preventDefault()
    select(at)
  }
  const route = frame.length === null ? [] : trace.path.slice(0, frame.length + 1)
  const points = route.map((i) => x(i) + ',' + y(i)).join(' ')
  const routeCells = new Set(route)
  const current = frame.phase === 'visit' || frame.phase === 'path' ? frame.cell : -1
  return (
    <div className="map-wrap">
      <div className="map-letters" aria-hidden="true">
        {cols.map((i) => (
          <span key={i}>{String.fromCharCode(65 + i)}</span>
        ))}
      </div>
      <div className="map-area">
        <div className="map-numbers" aria-hidden="true">
          {rows.map((i) => (
            <span key={i}>{i + 1}</span>
          ))}
        </div>
        <svg
          viewBox={'0 0 ' + w * 40 + ' ' + h * 40}
          className="route-grid"
          role="grid"
          tabIndex={0}
          aria-label="Bản đồ tìm đường"
          aria-describedby={uid + '-help'}
          aria-activedescendant={uid + '-' + focus}
          aria-rowcount={h}
          aria-colcount={w}
          data-brush={brush}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onLostPointerCapture={end}
          onKeyDown={key}
        >
          <defs>
            <pattern
              id={uid + '-hatch'}
              patternUnits="userSpaceOnUse"
              width="8"
              height="8"
              patternTransform="rotate(35)"
            >
              <rect width="8" height="8" className="wall-bg" />
              <path d="M0 0 V8" stroke="var(--secondary)" opacity=".4" strokeWidth="2" />
            </pattern>
          </defs>
          {rows.map((r) => (
            <g key={r} role="row">
              {cols.map((c) => {
                const i = r * w + c
                return (
                  <Tile
                    key={i}
                    i={i}
                    w={w}
                    uid={uid}
                    value={cells[i]}
                    start={start}
                    goal={goal}
                    rank={trace.rank[i] <= frame.count ? trace.rank[i] : 0}
                    numbered={numbered}
                    path={routeCells.has(i)}
                  />
                )
              })}
            </g>
          ))}
          <g className="map-overlay" aria-hidden="true">
            {route.length > 1 && (
              <polyline
                className="shortest"
                points={points}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}
            {route.map((i) =>
              i !== start && i !== goal && (numbered || cells[i] > 1) ? (
                <g key={i} transform={'translate(' + x(i) + ' ' + y(i) + ')'}>
                  <rect x="-14" y="-13" width="28" height="26" rx="3" fill="var(--paper)" />
                  <text className={numbered ? 'ordinal' : 'terrain'} textAnchor="middle" dy=".35em">
                    {numbered ? trace.rank[i] : cells[i]}
                  </text>
                </g>
              ) : null,
            )}
            <g transform={'translate(' + x(start) + ' ' + y(start) + ')'}>
              <circle r="14" fill="var(--accent)" />
              <path d="M-4 -7 7 0 -4 7Z" fill="var(--paper)" />
            </g>
            <g transform={'translate(' + x(goal) + ' ' + y(goal) + ')'}>
              <circle r="12.5" fill="var(--paper)" strokeWidth="3.5" stroke="var(--guide)" />
              <circle r="6" fill="var(--guide)" />
            </g>
            {current >= 0 && (
              <rect
                x={x(current) - 18}
                y={y(current) - 18}
                width="36"
                height="36"
                fill="none"
                stroke={frame.phase === 'visit' ? 'var(--data)' : 'var(--accent)'}
                strokeWidth="3"
              />
            )}
            <rect
              className="keyboard-tile"
              x={x(focus) - 18}
              y={y(focus) - 18}
              width="36"
              height="36"
              fill="none"
              stroke="var(--focus)"
              strokeWidth="3"
            />
          </g>
        </svg>
      </div>
      <span id={uid + '-help'} className="sr">
        Dùng phím mũi tên chọn ô. Nhấn Enter để áp dụng công cụ hoặc Delete để xóa. Chỉ đặt điểm đầu
        và đích lên ô thường.
      </span>
    </div>
  )
}

// Mỗi bước chỉ cần cập nhật ô vừa duyệt hoặc đoạn đường mới.
interface TileProps {
  i: number
  w: number
  uid: string
  value: number
  start: number
  goal: number
  rank: number
  numbered: boolean
  path: boolean
}
const Tile = memo(function Tile({
  i,
  w,
  uid,
  value,
  start,
  goal,
  rank,
  numbered,
  path,
}: TileProps) {
  const visited = rank > 0
  const mark = visited && numbered
  const special = i === start || i === goal
  const state =
    i === start
      ? 'Điểm đầu'
      : i === goal
        ? 'Đích'
        : value === 0
          ? 'Tường'
          : value > 1
            ? 'Trọng số ' + value
            : 'Ô thường'
  const name = cellName({ width: w }, i) + ', ' + state + (visited ? ', thứ tự duyệt ' + rank : '')
  return (
    <g
      role="gridcell"
      id={uid + '-' + i}
      data-idx={i}
      aria-label={name}
      data-type={
        i === start
          ? 'start'
          : i === goal
            ? 'goal'
            : !value
              ? 'wall'
              : value > 1
                ? 'weight'
                : 'empty'
      }
      data-seen={visited}
      data-path={path}
      transform={'translate(' + ((i % w) * 40 + 20) + ' ' + (Math.floor(i / w) * 40 + 20) + ')'}
    >
      <title>{name}</title>
      <rect
        x="-20"
        y="-20"
        width="40"
        height="40"
        className="tile"
        vectorEffect="non-scaling-stroke"
      />
      {value === 0 ? (
        <rect x="-18" y="-18" width="36" height="36" fill={'url(#' + uid + '-hatch)'} />
      ) : (
        !special && (
          <>
            {visited && <rect className="wave" x="-17" y="-17" width="34" height="34" />}
            {value > 1 && visited && <path d="M9 -17H17V-9Z" fill="var(--focus)" />}
            {mark || value > 1 ? (
              <text className={mark ? 'ordinal' : 'terrain'} dy=".35em" textAnchor="middle">
                {mark ? rank : value}
              </text>
            ) : (
              <circle r={visited ? 3.2 : 1.2} fill={visited ? 'var(--data)' : 'var(--line)'} />
            )}
          </>
        )
      )}
    </g>
  )
})
