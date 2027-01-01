import { memo, useId, useMemo, useRef, useLayoutEffect, useState, type PointerEvent } from 'react'
import { fmt, type Pass } from './model'
import type { Clock } from '../simulation/clock'
import css from './Trace.module.css'

function geometry(passes: Pass[], width: number) {
  const n = passes[0].items.length
  const compact = width < 440
  const pad = compact ? 27 : 36
  const height = Math.round(Math.max(n * 15 + 44, Math.min(520, width * 0.58)))
  const x = (i: number) => pad + ((width - 2 * pad) * i) / (passes.length - 1)
  const y = (i: number) => 28 + (i * (height - 56)) / (n - 1)
  const positions = passes.map((p) => {
    const byId: number[] = []
    p.items.forEach((item, j) => {
      byId[item.id] = y(j)
    })
    return byId
  })
  const sorted = passes.at(-1)!.items
  const lines = passes[0].items.map(({ value, id }) => {
    const ys = positions.map((pass) => pass[id])
    const rank = sorted.findIndex((item) => item.id === id)
    const rgb = (colors: number[][]) => {
      const r = (2 * rank) / (n - 1),
        s = Math.min(1, Math.floor(r))
      return (
        'rgb(' +
        colors[s].map((v, i) => Math.round(v + (colors[s + 1][i] - v) * (r - s))).join(',') +
        ')'
      )
    }
    const dark = rgb([
      [130, 215, 255],
      [51, 224, 159],
      [157, 250, 192],
    ])
    const light = rgb([
      [27, 89, 157],
      [1, 121, 83],
      [58, 118, 53],
    ])
    let path = 'M' + x(0) + ' ' + ys[0]
    for (let k = 1; k < ys.length; k++) {
      const span = (x(k) - x(k - 1)) * 0.47
      path +=
        ' C' +
        (x(k - 1) + span) +
        ' ' +
        ys[k - 1] +
        ' ' +
        (x(k) - span) +
        ' ' +
        ys[k] +
        ' ' +
        x(k) +
        ' ' +
        ys[k]
    }
    return { ys, value, path, dark, light, id }
  })
  return { lines, x, width, height, pad, compact }
}
type Scene = ReturnType<typeof geometry>
const Tracks = memo(function Tracks({ scene, clip }: { scene: Scene; clip: string }) {
  const { width, compact, x, lines } = scene
  const paths = lines.map((l) => (
    <path
      key={l.id}
      d={l.path}
      stroke="currentColor"
      className={css.track}
      style={{ '--night': l.dark, '--day': l.light } as React.CSSProperties}
    />
  ))
  return (
    <>
      <g fill="none" opacity=".42" strokeWidth="1.5">
        {paths}
      </g>
      <g fill="none" clipPath={'url(#' + clip + ')'} strokeWidth={compact ? 1.9 : 2.6}>
        {paths}
      </g>
      {lines.map((l) => (
        <g
          key={l.id}
          className={css.track}
          style={{ '--night': l.dark, '--day': l.light } as React.CSSProperties}
        >
          {l.ys.map((y, k) => {
            const edge = k === 0 || k === l.ys.length - 1
            return (
              <g key={k}>
                <circle cx={x(k)} cy={y} r={edge ? 3.2 : 2.15} fill="currentColor" />
                {edge && (
                  <text
                    x={k ? width - 1 : 1}
                    y={y + 4}
                    textAnchor={k ? 'end' : 'start'}
                    fontSize={compact ? 11 : 13}
                    fill="var(--ink)"
                  >
                    {fmt(l.value)}
                  </text>
                )}
              </g>
            )
          })}
        </g>
      ))}
    </>
  )
})

// Tìm tham số Bézier từ vị trí ngang để nút luôn nằm trên đường cong.
function ease(x: number) {
  let t = x
  for (let j = 0; j < 4; j++)
    t -= (1.41 * t - 1.23 * t * t + 0.82 * t * t * t - x) / (1.41 - 2.46 * t + 2.46 * t * t)
  return t * t * (3 - 2 * t)
}
interface Props {
  passes: Pass[]
  clock: Clock
  seek: (v: number) => void
}
export function Trace({ passes, clock, seek }: Props) {
  const cut = useRef<SVGRectElement>(null)
  const cursor = useRef<SVGGElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const drag = useRef<{ pid: number; x: number; y: number; locked: boolean } | null>(null)
  const [width, setWidth] = useState(700)
  const id = useId().replace(/[^a-z0-9]/gi, '') + 'trace'
  const clip = id + 'clip'
  useLayoutEffect(() => {
    const el = frame.current!
    const measure = () => setWidth(Math.max(110, el.clientWidth))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const scene = useMemo(() => geometry(passes, width), [passes, width])
  const last = passes.length - 1
  // Một lần vẽ chỉ di chuyển vạch cắt và các hạt. Khung React giữ nguyên.
  useLayoutEffect(() => {
    const box = frame.current!,
      marker = cursor.current!,
      mask = cut.current!
    const dots = Array.from(marker.querySelectorAll('circle'))
    let previous = -1
    const draw = () => {
      const time = clock.frame()
      const k = Math.min(last - 1, Math.floor(time)),
        t = ease(time - k)
      const progress = scene.x(time)
      marker.setAttribute('transform', 'translate(' + progress + ' 0)')
      mask.setAttribute('width', String(progress))
      dots.forEach((dot, i) => {
        const ys = scene.lines[i].ys
        dot.setAttribute('cy', String(ys[k] + (ys[k + 1] - ys[k]) * t))
      })
      box.setAttribute('aria-valuenow', String(Number(time.toFixed(2))))
      if (Math.ceil(time) !== previous) {
        previous = Math.ceil(time)
        box.setAttribute('aria-valuetext', 'Lượt ' + previous + ' trên ' + last)
      }
    }
    draw()
    return clock.subscribe(draw)
  }, [clock, last, scene])
  function update(e: PointerEvent<HTMLDivElement>, snap = false) {
    const box = e.currentTarget.getBoundingClientRect()
    const v = ((e.clientX - box.left - scene.pad) * last) / (box.width - 2 * scene.pad)
    seek(Math.max(0, Math.min(last, snap ? Math.round(v) : v)))
  }
  return (
    <div
      style={{ '--trace-pad': scene.pad + 'px' } as React.CSSProperties}
      className={css.field}
      tabIndex={0}
      role="slider"
      ref={frame}
      aria-label="Tua qua các lượt trộn"
      aria-valuemin={0}
      aria-valuemax={last}
      onKeyDown={(e) => {
        const time = clock.frame()
        const jump: Record<string, number> = {
          ArrowLeft: Math.ceil(time) - 1,
          ArrowDown: Math.ceil(time) - 1,
          ArrowRight: Math.floor(time) + 1,
          ArrowUp: Math.floor(time) + 1,
          Home: 0,
          End: last,
        }
        if (Object.hasOwn(jump, e.key)) {
          e.preventDefault()
          seek(Math.max(0, Math.min(last, jump[e.key])))
        }
      }}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return
        const locked = e.pointerType === 'mouse'
        drag.current = { pid: e.pointerId, x: e.clientX, y: e.clientY, locked }
        e.currentTarget.setPointerCapture(e.pointerId)
        if (locked) update(e)
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d || d.pid !== e.pointerId) return
        if (!d.locked) {
          const dx = Math.abs(e.clientX - d.x),
            dy = Math.abs(e.clientY - d.y)
          if (Math.max(dx, dy) < 6) return
          if (dy > dx) {
            drag.current = null
            return
          }
          d.locked = true
        }
        update(e)
      }}
      onPointerUp={(e) => {
        if (drag.current?.pid === e.pointerId) {
          drag.current = null
          update(e, true)
        }
      }}
      onLostPointerCapture={() => {
        drag.current = null
      }}
      onPointerCancel={() => {
        drag.current = null
      }}
    >
      <svg
        viewBox={'0 0 ' + width + ' ' + scene.height}
        height={scene.height}
        width="100%"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clip}>
            <rect ref={cut} height={scene.height} />
          </clipPath>
        </defs>
        <Tracks scene={scene} clip={clip} />
        <g ref={cursor}>
          <path stroke="var(--guide)" strokeWidth="1.4" d={'M0 0V' + scene.height} />
          <path fill="var(--guide)" d={'M-6 0h12L0 9Z M-6 ' + scene.height + 'h12l-6 -9Z'} />
          {scene.lines.map((l) => (
            <circle
              key={l.id}
              r={scene.compact ? 3.4 : 4.3}
              stroke="var(--paper)"
              strokeWidth="1.4"
              className={css.track}
              style={{ '--night': l.dark, '--day': l.light } as React.CSSProperties}
              fill="currentColor"
            />
          ))}
        </g>
      </svg>
    </div>
  )
}
