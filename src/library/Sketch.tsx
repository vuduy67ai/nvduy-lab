import type { AlgorithmId } from './catalog'

// Cùng một khung tọa độ cho bản xem trên trang chủ và hình nhỏ trong thư viện.
const emerald = 'var(--accent)',
  blue = 'var(--data)',
  red = 'var(--guide)',
  muted = 'var(--secondary)'
const heights = [3, 6, 2, 5, 9, 4, 7, 8, 1, 6, 5, 8]
function SketchPaths({ id }: { id: AlgorithmId }) {
  if (id === 'k-means') {
    return (
      <>
        {[
          [55, 78],
          [135, 41],
          [218, 77],
        ].map(([x, y], i) => (
          <g key={i} transform={'translate(' + x + ' ' + y + ')'} stroke={[blue, emerald, red][i]}>
            {[20, 32, 43].map((r) => (
              <ellipse
                key={r}
                rx={r}
                ry={r * 0.74}
                transform="rotate(-22)"
                fill="none"
                opacity=".52"
              />
            ))}
            {Array.from({ length: 15 }, (_, j) => (
              <circle
                key={j}
                cx={Math.cos(j * 2.4) * (11 + j * 1.5)}
                cy={Math.sin(j * 2.4) * (9 + j)}
                r={2.2}
                fill={[blue, emerald, red][i]}
              />
            ))}
            <path d="M-5 0H5M0 -5V5" strokeWidth="2.5" />
          </g>
        ))}
      </>
    )
  }
  if (id === 'knn' || id === 'logistic-regression') {
    const knn = id === 'knn'
    return (
      <>
        {[
          [42, 62],
          [83, 27],
          [58, 99],
          [105, 94],
          [112, 47],
          [89, 65],
          [165, 25],
          [205, 51],
          [201, 103],
          [166, 88],
          [224, 20],
          [130, 98],
          [164, 53],
          [241, 86],
        ].map(([x, y], i) => (
          <g key={i}>
            {knn && Math.hypot(x - 134, y - 67) < 48 && (
              <path d={'M134 67L' + x + ' ' + y} stroke={i < 6 ? blue : emerald} />
            )}
            <circle cx={x} cy={y} r="4" fill={i < 6 ? blue : emerald} />
          </g>
        ))}
        {knn ? (
          <>
            <circle cx="134" cy="67" r="48" stroke={red} strokeDasharray="4 4" fill="none" />
            <circle cx="134" cy="67" r="7" fill="var(--focus)" />
          </>
        ) : (
          <path d="M151 9L103 119" stroke={red} strokeDasharray="5 4" strokeWidth="2" />
        )}
      </>
    )
  }
  if (id === 'neural-network') {
    const ring = Array.from({ length: 15 }, (_, i) => (i * 2 * Math.PI) / 15 + 0.2 * (i % 3))
    return (
      <>
        <path
          d="M140 24C186 20 204 46 200 68C197 96 168 106 138 105C104 104 80 92 79 64C78 38 104 26 140 24Z"
          stroke={red}
          strokeWidth="2"
          fill={red}
          fillOpacity=".08"
        />
        {ring.map((a, i) => (
          <circle
            key={i}
            cx={140 + (88 + 12 * (i % 2)) * Math.cos(a)}
            cy={64 + (50 + 5 * (i % 2)) * Math.sin(a)}
            r="4"
            fill={emerald}
          />
        ))}
        {[
          [118, 52],
          [150, 46],
          [172, 66],
          [140, 74],
          [108, 77],
          [158, 88],
          [131, 92],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="4" fill={blue} />
        ))}
      </>
    )
  }
  if (id === 'linear-regression') {
    return (
      <>
        {Array.from({ length: 15 }, (_, i) => {
          const x = 24 + 16 * i,
            y = 108 - i * 6.2,
            t = y + Math.sin(3.59 * i + 0.6) * 20
          return (
            <g key={i}>
              <path d={'M' + x + ' ' + y + 'V' + t} stroke={red} />
              <circle cx={x} cy={t} r={3} fill={blue} />
            </g>
          )
        })}
        <path d="M12 113L268 14" strokeWidth="2.5" stroke={emerald} />
      </>
    )
  }
  if (id === 'gradient-descent') {
    return (
      <>
        <path d="M25 14 Q140 210 255 14" fill="none" stroke={emerald} strokeWidth="2.5" />
        {[0.97, 0.7, 0.49, 0.34, 0.22, 0.13, 0.06].map((v) => (
          <circle key={v} cx={140 - v * 115} cy={112 - v * v * 98} r={4} fill={blue} />
        ))}
        <path d="M140 18V113" stroke={muted} strokeDasharray="4 6" />
        <circle cx="140" cy="112" r="5" fill={red} />
      </>
    )
  }
  if (id === 'bfs' || id === 'dfs' || id === 'dijkstra' || id === 'a-star') {
    const isBfs = id === 'bfs',
      isDfs = id === 'dfs',
      isA = id === 'a-star'
    const nodes = [
      [26, 63],
      [78, 22],
      [78, 104],
      [141, 63],
      [201, 22],
      [201, 104],
      [254, 63],
    ]
    const edges = [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
      [3, 4],
      [3, 5],
      [4, 6],
      [5, 6],
      [1, 4],
      [2, 5],
    ]
    const route = isDfs ? [0, 1, 3, 2, 5, 6] : isA ? [0, 1, 4, 6] : [0, 2, 3, 4, 6]
    return (
      <>
        {edges.map(([a, b], i) => (
          <path
            key={i}
            d={'M' + nodes[a] + ' L' + nodes[b]}
            stroke={muted}
            opacity=".48"
            strokeWidth="1.5"
          />
        ))}
        {isBfs ? (
          [0, 1, 2].map((i) => (
            <path
              key={i}
              d={'M' + (29 + i * 55) + ' 7q36 56 0 112'}
              stroke={blue}
              fill="none"
              strokeDasharray="4 5"
              opacity=".7"
            />
          ))
        ) : (
          <polyline
            points={route.map((i) => nodes[i].join(',')).join(' ')}
            fill="none"
            stroke={emerald}
            strokeWidth="3"
          />
        )}
        {nodes.map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r="7"
            strokeWidth="2"
            stroke={i === 6 ? red : i === 0 ? emerald : blue}
            fill={i === 0 || (isBfs && i < 3) ? emerald : i === 6 ? red : 'var(--paper)'}
          />
        ))}
        {isA && <path d="M27 63H254" fill="none" stroke={red} strokeDasharray="4 5" opacity=".8" />}
        {id === 'dijkstra' &&
          [3, 7, 2, 1].map((n, i) => (
            <text
              key={i}
              x={39 + i * 59}
              y={i === 1 ? 77 : 44}
              fontSize="15"
              fontFamily="var(--mono)"
              fill="var(--focus)"
            >
              {n}
            </text>
          ))}
      </>
    )
  }
  if (id === 'binary-search') {
    return (
      <>
        {[
          [0, 14, 7],
          [8, 14, 11],
          [8, 10, 9],
          [10, 10, 10],
        ].map(([start, end, mid], k) => (
          <g key={k} transform={'translate(0 ' + (19 + k * 27) + ')'}>
            {Array.from({ length: 15 }, (_, i) => (
              <rect
                key={i}
                width="12"
                height="15"
                x={20 + i * 16.8}
                rx="1"
                fill={i === mid ? (k === 3 ? emerald : red) : 'transparent'}
                stroke={
                  i === mid ? 'none' : i >= start && i <= end ? (k === 0 ? blue : emerald) : muted
                }
                opacity={i >= start && i <= end ? 1 : 0.18}
              />
            ))}
          </g>
        ))}
        <path d="M143.6 14V9m67.2 32v-5m-33.6 32v-5m16.8 32v-5" stroke={red} strokeWidth="2" />
      </>
    )
  }
  if (id === 'merge-sort') {
    return (
      <>
        {[5, 0, 6, 2, 4, 1, 7, 3].map((rank, i) => {
          const y = 18 + 13 * i,
            mid = 18 + 13 * [2, 0, 3, 1, 2, 0, 3, 1][i] + (i > 3 ? 52 : 0),
            end = 18 + rank * 13
          return (
            <g key={rank} stroke={rank > 3 ? emerald : blue} strokeWidth="2">
              <path
                d={
                  'M22 ' +
                  y +
                  ' C80 ' +
                  y +
                  ' 76 ' +
                  mid +
                  ' 140 ' +
                  mid +
                  ' S200 ' +
                  end +
                  ' 258 ' +
                  end
                }
                fill="none"
              />
              <circle cx="22" cy={y} r="1.7" />
              <circle cx="258" cy={end} r="1.7" />
            </g>
          )
        })}
        <path d="M140 7V121" stroke={red} />
      </>
    )
  }
  if (id === 'linear-search') {
    return (
      <>
        {heights.map((_, i) => (
          <g key={i} transform={'translate(' + (24 + i * 21) + ' 64)'}>
            <circle
              r={i === 7 ? 8 : 6}
              fill={i === 7 ? emerald : 'none'}
              stroke={i <= 7 ? emerald : muted}
              opacity={i <= 7 ? 1 : 0.45}
              strokeWidth="2"
            />
            {i < 7 && <path d="M0 12v3" stroke={blue} strokeWidth="3" />}
          </g>
        ))}
        <path d="M22 36H170l-7-6m7 6-7 6" fill="none" stroke={blue} strokeWidth="2" />
        <path d="M158 47h26v34h-26Z" fill="none" stroke={red} strokeWidth="1.75" />
      </>
    )
  }
  if (id === 'quick-sort') {
    return (
      <>
        {heights.map((_, i) => {
          const y = 109 - [4, 2, 5, 1, 3, 4, 6, 8, 11, 7, 10, 9][i] * 8
          return (
            <g
              key={i}
              transform={'translate(' + (24 + i * 21) + ' 0)'}
              stroke={i === 6 ? red : i < 6 ? emerald : blue}
            >
              <path d={'M0 109V' + y} strokeWidth="3" />
              <circle cy={y} fill="var(--paper)" strokeWidth="2" r="5" />
            </g>
          )
        })}
        <path d="M150 9V119" stroke={red} strokeDasharray="3 3" />
        <path d="M24 61H260" stroke={red} strokeDasharray="3 4" opacity=".65" />
      </>
    )
  }
  const insertion = id === 'insertion-sort',
    bubble = id === 'bubble-sort'
  const values = insertion
    ? [1, 2, 3, 5, 6, 7, 8, 4, 7, 3, 9, 6]
    : bubble
      ? [4, 2, 3, 5, 7, 3, 4, 1, 5, 6, 8, 9]
      : heights
  const from = bubble ? 4 : insertion ? 3 : 0,
    to = bubble ? 5 : insertion ? 7 : 8
  const x = (i: number) => 24 + i * 21
  return (
    <>
      {values.map((n, i) => (
        <rect
          key={i}
          x={x(i) - 5}
          y={108 - 8 * n}
          width="10"
          height={8 * n}
          rx="1.25"
          fill={i === from ? red : i === to ? blue : emerald}
          opacity={insertion && i > to ? 0.35 : 1}
        />
      ))}
      <path
        d={
          'M' +
          x(to) +
          ' ' +
          (102 - 8 * values[to]) +
          'V20H' +
          x(from) +
          'V' +
          (97 - 8 * values[from]) +
          'm-5-6 5 6 5-6'
        }
        stroke={red}
        strokeWidth="2"
        fill="none"
      />
    </>
  )
}
export function Sketch({ id }: { id: AlgorithmId }) {
  return (
    <svg
      aria-hidden="true"
      className="sketch"
      viewBox="0 0 280 128"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <SketchPaths id={id} />
    </svg>
  )
}
