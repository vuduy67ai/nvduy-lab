import { memo, useMemo } from 'react'
import { distance2, netScore, type Net, type Sample, type XY } from './model'
import { X, Y, tone } from './Density'

// Chấm điểm trên một lưới đều rồi nối các giao điểm, nên ranh giới cong tới đâu cũng vẽ được.
export type Grid = { z: Float64Array; step: number }
export function sampleGrid(at: (p: XY) => number, step = 15): Grid {
  const nx = 900 / step + 1,
    ny = 450 / step + 1
  const z = new Float64Array(nx * ny)
  for (let r = 0; r < ny; r++)
    for (let c = 0; c < nx; c++)
      z[r * nx + c] = at({ x: (c * step - 450) / 90, y: (225 - r * step) / 90 })
  return { z, step }
}
// area là phần có sign · z ≥ level, edge là đường sign · z = level.
export function trace({ z, step }: Grid, level: number, sign = 1) {
  const nx = 900 / step + 1,
    ny = 450 / step + 1
  const fix = (n: number) => String(Math.round(n * 10) / 10)
  let area = '',
    edge = ''
  for (let r = 0; r < ny - 1; r++) {
    let run = -1
    const close = (c: number) => {
      if (run >= 0) area += 'M' + run * step + ' ' + r * step + 'H' + c * step + 'v' + step
      if (run >= 0) area += 'H' + run * step + 'Z'
      run = -1
    }
    for (let c = 0; c < nx - 1; c++) {
      const i = r * nx + c
      const corners = [
        [c, r, z[i]],
        [c + 1, r, z[i + 1]],
        [c + 1, r + 1, z[i + nx + 1]],
        [c, r + 1, z[i + nx]],
      ].map(([x, y, v]) => ({ x: x * step, y: y * step, v: sign * v - level }))
      const inside = corners.filter((p) => p.v >= 0).length
      if (inside === 4) {
        if (run < 0) run = c
        continue
      }
      close(c)
      if (!inside) continue
      const shape: string[] = [],
        cuts: string[] = []
      corners.forEach((p, j) => {
        const q = corners[(j + 1) % 4]
        if (p.v >= 0) shape.push(fix(p.x) + ' ' + fix(p.y))
        if (p.v >= 0 === q.v >= 0) return
        const t = p.v / (p.v - q.v)
        const cut = fix(p.x + t * (q.x - p.x)) + ' ' + fix(p.y + t * (q.y - p.y))
        shape.push(cut)
        cuts.push(cut)
      })
      area += 'M' + shape.join('L') + 'Z'
      // Mỗi đoạn biên đi từ chỗ ra khỏi vùng đến chỗ vào lại.
      if (corners[0].v < 0) cuts.push(cuts.shift()!)
      for (let j = 0; j < cuts.length; j += 2) edge += 'M' + cuts[j] + 'L' + cuts[j + 1]
    }
    close(nx - 1)
  }
  return { area, edge }
}
function Bands({ z, levels, opacity }: { z: Grid; levels: number[]; opacity: number }) {
  return (
    <>
      {[1, -1].map((sign) =>
        levels.map((level) => (
          <path
            key={sign * (level + 1)}
            d={trace(z, level, sign).area}
            fill={tone(sign > 0 ? 0 : 1)}
            opacity={opacity}
          />
        )),
      )}
      <path
        className="ml-border"
        d={trace(z, 0).edge}
        stroke="var(--ink)"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
    </>
  )
}
// Đoạn thẳng a·x/2 + b·y + c = 0 nằm trong khung vẽ.
export function chord(a: number, b: number, c: number): [XY, XY] | null {
  const ends: XY[] = []
  for (const x of [-5, 5]) {
    const y = -(c + (a * x) / 2) / b
    if (Math.abs(y) <= 2.5) ends.push({ x, y })
  }
  for (const y of [-2.5, 2.5]) {
    const x = (-2 * (c + b * y)) / a
    if (Math.abs(x) < 5) ends.push({ x, y })
  }
  return ends.length > 1 ? [ends[0], ends[1]] : null
}
// Ba mức đậm dần ứng với xác suất 50%, 70% và 90%.
const confidence = [0, Math.log(7 / 3), Math.log(9)]
export const NetRegion = memo(function NetRegion({
  net,
  unit,
  lines,
}: {
  net: Net
  unit: number
  lines: boolean
}) {
  const { weights: w } = net
  const z = useMemo(() => sampleGrid((p) => netScore(w, p)), [w])
  const hidden = (w.length - 1) / 4
  return (
    <g pointerEvents="none">
      <Bands z={z} levels={confidence} opacity={0.09} />
      {lines &&
        Array.from({ length: hidden }, (_, j) => {
          const ends = chord(w[4 * j], w[4 * j + 1], w[4 * j + 2])
          if (!ends) return null
          const [p, q] = ends
          const t = 0.05
          const tag = { x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) }
          return (
            <g key={j} className="ml-neuron">
              <line
                x1={X(p.x)}
                y1={Y(p.y)}
                x2={X(q.x)}
                y2={Y(q.y)}
                stroke="var(--focus)"
                strokeWidth={1.2 * unit}
                strokeDasharray={5 * unit + ' ' + 5 * unit}
                opacity=".8"
              />
              <circle
                cx={X(tag.x)}
                cy={Y(tag.y)}
                r={9 * unit}
                fill="var(--paper)"
                stroke="var(--focus)"
                strokeWidth={unit}
              />
              <text
                x={X(tag.x)}
                y={Y(tag.y)}
                dy=".35em"
                textAnchor="middle"
                fontSize={11.5 * unit}
                fill="var(--focus)"
              >
                {j + 1}
              </text>
            </g>
          )
        })}
    </g>
  )
})
// Hiệu số phiếu B trừ A. K lẻ nên không bao giờ bằng 0.
export function margin(points: Sample[], k: number) {
  return (q: XY) => {
    const near: { d: number; label: number }[] = []
    for (const p of points) {
      const d = distance2(p, q)
      if (near.length === k && d >= near[k - 1].d) continue
      let i = near.length
      while (i > 0 && near[i - 1].d > d) i--
      near.splice(i, 0, { d, label: p.label })
      if (near.length > k) near.pop()
    }
    return near.reduce((sum, p) => sum + (p.label ? 1 : -1), 0)
  }
}
export const VoteRegion = memo(function VoteRegion({ points, k }: { points: Sample[]; k: number }) {
  const z = useMemo(() => sampleGrid(margin(points, k), 7.5), [points, k])
  return (
    <g pointerEvents="none" className="ml-votes">
      <Bands z={z} levels={[0]} opacity={0.13} />
    </g>
  )
})
