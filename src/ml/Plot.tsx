import {
  useId,
  useMemo,
  useRef,
  useState,
  useLayoutEffect,
  type PointerEvent,
  type KeyboardEvent,
} from 'react'
import {
  clamp,
  distance2,
  isTest,
  logit,
  round,
  score,
  trainingPoints,
  type Data,
  type Frame,
  type Fit,
  type Curve,
  type Settings,
  type XY,
} from './model'
import { X, Y, Density, tone } from './Density'
import { NetRegion, VoteRegion } from './Region'

export type ToolName = 'add' | 'a' | 'b' | 'query' | 'remove' | 'start'
interface Props {
  data: Data
  frames: Frame[]
  index: number
  settings: Settings
  tool: ToolName
  guide: boolean
  apply: (value: Data) => void
  pause: () => void
  message: (value: string) => void
}
const pair = (p: XY) => '(' + round(p.x) + ' ; ' + round(p.y) + ')'
function Boundary({ fit }: { fit: Fit }) {
  const id = useId()
  const { w, v, b } = fit
  const n = w * w + v * v
  if (n < 1e-10) return null
  const x = X((-b * w) / n),
    y = Y((-b * v) / n)
  const dx = (90 * w) / n,
    dy = (-90 * v) / n
  const t = 1300 / Math.sqrt(n)
  return (
    <>
      <defs>
        <linearGradient
          id={id}
          gradientUnits="userSpaceOnUse"
          x1={x - 4 * dx}
          y1={y - 4 * dy}
          x2={x + 4 * dx}
          y2={y + 4 * dy}
        >
          <stop stopColor={tone(1)} stopOpacity=".25" />
          <stop offset=".5" stopColor={tone(1)} stopOpacity="0" />
          <stop offset=".5" stopColor={tone(0)} stopOpacity="0" />
          <stop offset="1" stopColor={tone(0)} stopOpacity=".25" />
        </linearGradient>
      </defs>
      <rect width={900} height={450} fill={'url(#' + id + ')'} />
      <line
        x1={x - t * v}
        y1={y - t * w}
        x2={x + t * v}
        y2={y + t * w}
        stroke="var(--ink)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeDasharray="7 5"
      />
    </>
  )
}
function CurveView({
  s,
  f,
  frames,
  unit,
  guide,
}: {
  s: Settings
  f: Curve
  frames: Curve[]
  unit: number
  guide: boolean
}) {
  const loss = (x: number) => s.curvature * (x - s.target) ** 2
  const peak = loss(s.target >= 0 ? -5 : 5)
  const height = (v: number) => 410 - (v / peak) * 370
  const y = (x: number) => height(loss(x))
  const d = 'M0 ' + y(-5) + ' Q450 ' + (2 * y(0) - (y(-5) + y(5)) / 2) + ' 900 ' + y(5)
  const x = f.w
  const tangent = (w: number) => height(f.loss + (w - x) * f.slope)
  const id = useId()
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={tone(0)} stopOpacity=".23" />
          <stop offset="1" stopColor={tone(0)} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={d + ' V410H0Z'} fill={'url(#' + id + ')'} />
      <path d={d} stroke={tone(0)} fill="none" strokeWidth={2 * unit} />
      <path
        d={'M' + X(s.target) + ' 0V410'}
        stroke="var(--secondary)"
        strokeDasharray="5 6"
        opacity=".6"
        strokeWidth={unit}
      />
      <text x={X(s.target) + 11 * unit} y={26 * unit} fontSize={13 * unit} fill="var(--secondary)">
        w* = {s.target}
      </text>
      <circle
        cx={X(s.target)}
        cy={410}
        r={6 * unit}
        fill="var(--paper)"
        stroke={tone(0)}
        strokeWidth={2 * unit}
      />
      {guide && (
        <line
          x1={X(x - 1.6)}
          y1={tangent(x - 1.6)}
          x2={X(x + 1.6)}
          y2={tangent(x + 1.6)}
          stroke="var(--guide)"
          strokeWidth={1.6 * unit}
        />
      )}
      <polyline
        points={frames.map((p) => X(p.w) + ',' + height(p.loss)).join(' ')}
        stroke={tone(1)}
        fill="none"
        strokeWidth={unit * 1.5}
        strokeDasharray="4 5"
      />
      {frames.map((p, i) => (
        <circle key={i} cx={X(p.w)} cy={height(p.loss)} r={4 * unit} fill={tone(1)} />
      ))}
      <circle
        cx={X(f.w)}
        cy={height(f.loss)}
        r={7 * unit}
        fill="var(--guide)"
        stroke="var(--paper)"
        strokeWidth={2 * unit}
      />
    </>
  )
}
export function Plot({ data, frames, index, settings, tool, guide, apply, pause, message }: Props) {
  const uid = useId()
  const ref = useRef<SVGSVGElement>(null)
  const [unit, scale] = useState(1)
  const readout = useRef<HTMLOutputElement>(null)
  const [draft, preview] = useState<Data>()
  const drag = useRef<{ id: number; idx: number; start: XY; updated?: Data } | null>(null)
  const pending = useRef(0)
  const pointer = useRef({ clientX: 0, clientY: 0, pointerId: -1 })
  function cancelMove() {
    cancelAnimationFrame(pending.current)
    pending.current = 0
  }
  const frame = frames[index]
  const { points, query } = draft ?? data
  const curve = frame.kind === 'curve',
    binary = ['binary', 'neighbors', 'net'].includes(frame.kind)
  const [focus, select] = useState<XY>({ x: 0, y: 0 })
  useLayoutEffect(() => {
    const el = ref.current!
    const ro = new ResizeObserver(() => scale(clamp(900 / Math.max(1, el.clientWidth), 0.76, 2.25)))
    ro.observe(el)
    return () => {
      cancelMove()
      ro.disconnect()
    }
  }, [])
  function coords(e: { clientX: number; clientY: number }) {
    const rect = ref.current!.getBoundingClientRect()
    return {
      x: clamp(((e.clientX - rect.left) / rect.width - 0.5) * 10, -4.9, 4.9),
      y: clamp((0.5 - (e.clientY - rect.top) / rect.height) * 5, -2.4, 2.4),
    }
  }
  function pick(p: XY) {
    const hit = (q: XY) => distance2(p, q)
    let min = (Math.min(25, 11 * unit) / 90) ** 2,
      idx = -1
    data.points.forEach((q, i) => {
      const d = hit(q)
      if (d < min) {
        idx = i
        min = d
      }
    })
    return idx
  }
  function edit(p: XY) {
    message('')
    pause()
    if (curve || tool === 'query') {
      apply({ ...data, query: p })
      return
    }
    if (tool === 'remove') {
      const i = pick(p)
      if (i < 0) {
        message('Chọn đúng điểm cần xóa.')
        return
      }
      if (data.points.length <= 2) {
        message('Cần giữ ít nhất hai điểm cho mô phỏng.')
        return
      }
      const next = data.points.filter((_, n) => i !== n)
      if (
        (frame.kind === 'neighbors' || frame.kind === 'cluster') &&
        trainingPoints(next, settings).length < settings.k
      ) {
        message('Hãy giảm K hoặc thêm điểm trước khi xóa.')
        return
      }
      if (binary && !next.some((pt) => pt.label === data.points[i].label)) {
        message('Cần giữ ít nhất một điểm của mỗi lớp.')
        return
      }
      apply({ ...data, points: next })
      return
    }
    const limit = frame.kind === 'cluster' ? 500 : 120
    if (data.points.length >= limit) {
      message('Đã đạt giới hạn ' + limit + ' điểm. Hãy xóa bớt trước khi thêm.')
      return
    }
    apply({ ...data, points: [...data.points, { ...p, label: tool === 'b' ? 1 : 0 }] })
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0 || drag.current) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    pause()
    message('')
    cancelMove()
    const start = coords(e)
    const hit = pick(start)
    const idx =
      curve ||
      (binary && tool !== 'remove' && distance2(start, query) < (0.14 * unit) ** 2) ||
      (tool === 'query' && hit < 0)
        ? -2
        : hit
    drag.current = { id: e.pointerId, idx, start }
    aim(start)
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary) return
    pointer.current.clientX = e.clientX
    pointer.current.clientY = e.clientY
    pointer.current.pointerId = e.pointerId
    if (pending.current) return
    pending.current = requestAnimationFrame(() => {
      pending.current = 0
      const sample = pointer.current
      updatePoint(coords(sample), sample.pointerId, true)
    })
  }
  function updatePoint(p: XY, id: number, show: boolean) {
    const pen = drag.current
    aim(p)
    if (!pen || pen.id !== id || tool === 'remove' || pen.idx === -1) return
    if (!pen.updated && distance2(p, pen.start) < 0.0015 * unit * unit) return
    pen.updated =
      pen.idx === -2
        ? { ...data, query: p }
        : { ...data, points: data.points.map((q, i) => (i === pen.idx ? { ...q, ...p } : q)) }
    if (show) preview(pen.updated)
  }
  function end(e: PointerEvent<SVGSVGElement>) {
    const pen = drag.current
    if (!pen || pen.id !== e.pointerId) return
    cancelMove()
    if (e.type === 'pointerup') {
      const p = coords(e)
      updatePoint(p, e.pointerId, false)
      if (pen.updated) apply(pen.updated)
      else if (tool === 'remove' || pen.idx === -1 || curve || tool === 'query') edit(p)
      else if (pen.idx >= 0)
        message(
          'Điểm ' +
            (pen.idx + 1) +
            ' tại ' +
            pair(data.points[pen.idx]) +
            '. Kéo để dời điểm hoặc chọn Xóa.',
        )
      select(p)
    }
    drag.current = null
    preview(undefined)
    if (e.pointerType === 'touch') aim(null)
  }
  function key(e: KeyboardEvent<SVGSVGElement>) {
    const delta = e.shiftKey ? 0.5 : 0.1
    const { x, y } = focus
    if (e.key === 'Enter' || e.key === ' ') edit(focus)
    else if (e.key.startsWith('Arrow')) {
      const p = {
        x: clamp(
          x + (e.key === 'ArrowRight' ? delta : e.key === 'ArrowLeft' ? -delta : 0),
          -4.9,
          4.9,
        ),
        y: clamp(y + (e.key === 'ArrowUp' ? delta : e.key === 'ArrowDown' ? -delta : 0), -2.4, 2.4),
      }
      select(p)
      aim(p)
    } else return
    e.preventDefault()
  }
  const u = unit
  const nearest = frame.kind === 'neighbors' ? frame.nearest : []
  const learned = useMemo(() => trainingPoints(data.points, settings), [data.points, settings])
  const xAxis = curve ? 410 : 225
  const ticks = [-4, -2, 0, 2, 4]
  const max = settings.curvature * (5 + Math.abs(settings.target)) ** 2
  const ys = curve ? [max, max * 0.5, 0] : [-2, -1, 0, 1, 2]
  function aim(p: XY | null) {
    if (readout.current)
      readout.current.textContent = p
        ? curve
          ? 'w ' + round(p.x)
          : 'x ' + round(p.x) + '   y ' + round(p.y)
        : ''
  }
  return (
    <div className="ml-chart">
      <div className="ml-plot">
        <div className="ml-y" aria-hidden="true">
          {ys.map((y) => (
            <span key={y} style={{ top: (curve ? 410 - (370 * y) / max : Y(y)) / 4.5 + '%' }}>
              {round(y, 1)}
            </span>
          ))}
        </div>
        <svg
          ref={ref}
          viewBox="0 0 900 450"
          className="ml-plane"
          tabIndex={0}
          role="group"
          aria-label={curve ? 'Đồ thị hàm mất mát' : 'Biểu đồ điểm tương tác'}
          aria-describedby={uid + 'help'}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onLostPointerCapture={end}
          onPointerLeave={() => {
            if (!drag.current) {
              cancelMove()
              aim(null)
            }
          }}
          onBlur={() => {
            cancelMove()
            aim(null)
          }}
          onKeyDown={key}
        >
          <defs>
            <pattern id={uid} width={45} height={45} patternUnits="userSpaceOnUse">
              <circle cx="22.5" cy="22.5" r={0.95 * u} fill="var(--secondary)" opacity=".23" />
            </pattern>
          </defs>
          <rect width={900} height={450} fill={'url(#' + uid + ')'} />
          {ticks.map((x) => (
            <path
              key={x}
              d={'M' + X(x) + ' 0V450'}
              strokeWidth={u}
              stroke="var(--line)"
              opacity={x === 0 ? 1 : 0.55}
            />
          ))}
          {ys.map((y) => (
            <path
              key={y}
              d={'M0 ' + (curve ? 410 - (370 * y) / max : Y(y)) + 'H900'}
              strokeWidth={u}
              stroke="var(--line)"
              opacity={y === 0 ? 1 : 0.55}
            />
          ))}
          {frame.kind === 'binary' && <Boundary fit={frame} />}
          {frame.kind === 'net' && <NetRegion net={frame} unit={u} lines={guide} />}
          {frame.kind === 'neighbors' && frame.decision !== null && (
            <VoteRegion points={learned} k={settings.k} />
          )}
          {frame.kind === 'line' && (
            <>
              {guide &&
                points.map((p, i) => (
                  <path
                    key={i}
                    d={'M' + X(p.x) + ' ' + Y(p.y) + 'V' + Y(score(frame, p))}
                    stroke="var(--guide)"
                    opacity=".76"
                    strokeWidth={1.3 * u}
                    strokeDasharray="4 3"
                  />
                ))}
              <line
                x1="0"
                x2="900"
                y1={Y(frame.b - 5 * frame.w)}
                y2={Y(frame.b + 5 * frame.w)}
                stroke={tone(0)}
                strokeWidth={2.8 * u}
              />
            </>
          )}
          {frame.kind === 'curve' && (
            <CurveView
              s={settings}
              f={frame}
              frames={frames.slice(0, index + 1) as Curve[]}
              unit={u}
              guide={guide}
            />
          )}
          {frame.kind === 'cluster' && (
            <>
              {guide && <Density points={data.points} labels={frame.labels} k={settings.k} />}
              {frame.phase === 'assign' &&
                points.map((p, i) => {
                  const c = frame.centers[frame.labels[i]]
                  return (
                    <line
                      key={i}
                      x1={X(p.x)}
                      y1={Y(p.y)}
                      x2={X(c.x)}
                      y2={Y(c.y)}
                      stroke={tone(frame.labels[i])}
                      strokeWidth={u}
                      opacity=".4"
                    />
                  )
                })}
            </>
          )}
          {frame.kind === 'neighbors' && frame.radius > 0 && (
            <>
              {guide && (
                <circle
                  data-radius={frame.radius}
                  cx={X(query.x)}
                  cy={Y(query.y)}
                  r={90 * frame.radius}
                  stroke="var(--focus)"
                  strokeWidth={u * 1.3}
                  fill="var(--focus)"
                  fillOpacity=".065"
                  strokeDasharray="5 5"
                />
              )}
              {nearest.map((i) => (
                <line
                  key={i}
                  x1={X(query.x)}
                  y1={Y(query.y)}
                  x2={X(points[i].x)}
                  y2={Y(points[i].y)}
                  stroke={tone(1 - points[i].label)}
                  strokeWidth={1.7 * u}
                />
              ))}
            </>
          )}
          {points.map((p, i) => {
            const selected = nearest.includes(i)
            const color =
              frame.kind === 'cluster'
                ? tone(frame.labels[i])
                : frame.kind === 'line'
                  ? tone(1)
                  : tone(1 - p.label)
            const wrong =
              (frame.kind === 'net' || (frame.kind === 'binary' && guide)) &&
              Number(logit(frame, p) >= 0) !== p.label
            // Điểm để dành kiểm tra chỉ có viền.
            const held = binary && isTest(i, settings)
            const paint = held
              ? { fill: 'var(--paper)', stroke: color, strokeWidth: 2 * u }
              : { fill: color, stroke: 'var(--paper)', strokeWidth: 1.1 * u }
            const r = (frame.kind === 'cluster' ? 4.4 : 5.6) * u
            return (
              <g
                key={i}
                className="sample-dot"
                transform={'translate(' + X(p.x) + ' ' + Y(p.y) + ')'}
                data-point={i}
                data-label={p.label}
                data-held={held || undefined}
                color={color}
              >
                <title>
                  {'Điểm ' + (i + 1) + ' ' + pair(p) + (held ? ', dùng để kiểm tra' : '')}
                </title>
                {(selected || wrong) && (
                  <circle
                    r={r + 4 * u}
                    stroke={wrong ? 'var(--guide)' : color}
                    strokeWidth={u * 1.6}
                    fill="none"
                  />
                )}
                {binary && p.label === 1 ? (
                  <path
                    d={
                      'M0 ' +
                      -r * 1.22 +
                      ' L' +
                      r * 1.22 +
                      ' 0 0 ' +
                      r * 1.22 +
                      ' ' +
                      -r * 1.22 +
                      ' 0 Z'
                    }
                    {...paint}
                  />
                ) : (
                  <circle r={r} {...paint} />
                )}
              </g>
            )
          })}
          {binary && (
            <g className="query-dot" transform={'translate(' + X(query.x) + ' ' + Y(query.y) + ')'}>
              <circle r={11 * u} stroke="var(--paper)" strokeWidth={3 * u} fill="var(--focus)" />
              <text
                fontSize={14 * u}
                textAnchor="middle"
                dy=".35em"
                fontWeight={700}
                fill="var(--paper)"
              >
                ?
              </text>
            </g>
          )}
          {frame.kind === 'cluster' &&
            frame.centers.map((c, i) => (
              <g
                key={i}
                className="cluster-center"
                style={{ transform: 'translate(' + X(c.x) + 'px,' + Y(c.y) + 'px)' }}
              >
                <circle r={13 * u} fill="var(--paper)" stroke={tone(i)} strokeWidth={2.5 * u} />
                <text
                  fontSize={15 * u}
                  fontWeight="650"
                  fill={tone(i)}
                  textAnchor="middle"
                  dy=".35em"
                >
                  {i + 1}
                </text>
              </g>
            ))}
          <g className="ml-cross" stroke="var(--focus)" strokeWidth={u} pointerEvents="none">
            <path
              d={'M' + X(focus.x) + ' 0V450M0 ' + (curve ? xAxis : Y(focus.y)) + 'H900'}
              strokeDasharray="6 4"
            />
          </g>
        </svg>
        <div className="ml-x" aria-hidden="true">
          {ticks.map((x) => (
            <span key={x} style={{ left: X(x) / 9 + '%' }}>
              {x}
            </span>
          ))}
          <span style={{ right: 0 }}>{curve ? 'w' : 'x'}</span>
        </div>
        <output ref={readout} className="ml-coord" aria-live="off" />
      </div>
      <span className="sr" id={uid + 'help'}>
        Dùng các phím mũi tên để chọn vị trí. Nhấn Enter để áp dụng công cụ đang chọn.
      </span>
    </div>
  )
}
