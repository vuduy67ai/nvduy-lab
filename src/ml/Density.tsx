import { memo, useId, useMemo } from 'react'
import type { XY } from './model'
const W = 900,
  H = 450
export const X = (x: number) => 450 + 90 * x
export const Y = (y: number) => 225 - 90 * y
export const tone = (i: number) => 'var(--ml' + i + ')'
// Lấy mẫu mật độ Gauss trên lưới, nội suy tuyến tính các giao điểm với từng mức.
function contours(group: XY[], spread: number) {
  const step = 10,
    nx = W / step + 1,
    ny = H / step + 1
  const density = new Float32Array(nx * ny)
  const reach = 3.6 * spread,
    q = -0.5 / (spread * spread)
  let peak = 0,
    left = nx,
    right = 0,
    top = ny,
    bottom = 0
  // exp(a + b) = exp(a) * exp(b). Tính một lần cho mỗi cột rồi dùng lại.
  const gx = new Float64Array(nx)
  for (const p of group) {
    const x0 = Math.max(0, Math.floor((p.x - reach) / step)),
      x1 = Math.min(nx, Math.ceil((p.x + reach) / step))
    const y0 = Math.max(0, Math.floor((p.y - reach) / step)),
      y1 = Math.min(ny, Math.ceil((p.y + reach) / step))
    // Include the surrounding cells that interpolate down to zero.
    left = Math.min(left, Math.max(0, x0 - 1))
    top = Math.min(top, Math.max(0, y0 - 1))
    right = Math.max(right, Math.min(nx - 1, x1))
    bottom = Math.max(bottom, Math.min(ny - 1, y1))
    for (let x = x0; x < x1; x++) gx[x] = Math.exp((p.x - x * step) ** 2 * q)
    for (let y = y0; y < y1; y++) {
      const gy = Math.exp((p.y - y * step) ** 2 * q)
      for (let x = x0, k = y * nx + x0; x < x1; x++, k++) {
        density[k] += gx[x] * gy
        peak = Math.max(peak, density[k])
      }
    }
  }
  if (!peak) return []
  return [0.025, 0.063, 0.128, 0.224, 0.36, 0.52, 0.7, 0.86].map((f) => {
    let path = ''
    const level = f * peak
    for (let y = top; y < bottom; y++)
      for (let x = left; x < right; x++) {
        const i = y * nx + x,
          a = density[i],
          b = density[i + 1],
          c = density[i + nx + 1],
          d = density[i + nx]
        if (level <= Math.min(a, b, c, d) || level > Math.max(a, b, c, d)) continue
        const coords = []
        if (a >= level !== b >= level) coords.push(x + (level - a) / (b - a), y)
        if (b >= level !== c >= level) coords.push(x + 1, y + (level - b) / (c - b))
        if (d >= level !== c >= level) coords.push(x + (level - d) / (c - d), y + 1)
        if (a >= level !== d >= level) coords.push(x, y + (level - a) / (d - a))
        if (coords.length === 8 && (a + b + c + d) / 4 >= level !== a >= level)
          coords.push(...coords.splice(0, 2))
        for (let j = 0; j < coords.length; j += 4) {
          path += 'M' + (coords[j] * step).toFixed(1) + ' ' + (coords[j + 1] * step).toFixed(1)
          path += 'L' + (coords[j + 2] * step).toFixed(1) + ' ' + (coords[j + 3] * step).toFixed(1)
        }
      }
    return path
  })
}

// Biến thể SVG của lớp vẽ từ portfolio. Mỗi lần dời tâm không cần dựng lại các đường mức.
export const Density = memo(
  function Density({ points, labels, k }: { points: XY[]; labels: number[]; k: number }) {
    const id = useId()
    const groups = useMemo(() => {
      const buckets = Array.from({ length: k }, (): XY[] => [])
      points.forEach((p, i) => buckets[labels[i]]?.push({ x: X(p.x), y: Y(p.y) }))
      return buckets.map((members) => {
        if (!members.length) return null
        const mx = members.reduce((a, b) => a + b.x, 0) / members.length
        const my = members.reduce((a, b) => a + b.y, 0) / members.length
        return { mx, my, paths: contours(members, k < 5 ? 43 : 31) }
      })
    }, [points, labels, k])
    return (
      <g className="density">
        {groups.map(
          (group, i) =>
            group && (
              <g key={i}>
                <defs>
                  <radialGradient id={id + i}>
                    <stop stopColor={tone(i)} stopOpacity=".23" />
                    <stop offset="1" stopColor={tone(i)} stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle
                  cx={group.mx}
                  cy={group.my}
                  r={k < 5 ? 206 : 146}
                  fill={'url(#' + id + i + ')'}
                />
                {group.paths.map((d, j) => (
                  <path
                    key={j}
                    d={d}
                    stroke={tone(i)}
                    strokeWidth=".95"
                    vectorEffect="non-scaling-stroke"
                    strokeOpacity={0.18 + j * 0.048}
                    fill="none"
                  />
                ))}
              </g>
            ),
        )}
      </g>
    )
  },
  (a, b) =>
    a.k === b.k &&
    a.points === b.points &&
    a.labels.length === b.labels.length &&
    a.labels.every((v, i) => b.labels[i] === v),
)
