import { neuron, netScore, round, sigmoid, type Net, type XY } from './model'
import { tone } from './Density'

// Sơ đồ 2 đầu vào, một lớp ẩn, một đầu ra. Màu theo dấu, bề dày theo độ lớn trọng số.
export function Network({ net, query }: { net: Net; query: XY }) {
  const { weights: w } = net
  const hidden = (w.length - 1) / 4
  const gap = hidden > 6 ? 23 : 27
  const height = Math.max(112, hidden * gap + 8)
  const middle = height / 2
  const peak = Math.max(1, ...w.map(Math.abs))
  const inputs = [middle - 26, middle + 26]
  const edge = (key: string, x1: number, y1: number, x2: number, y2: number, v: number) => (
    <line
      key={key}
      {...{ x1, y1, x2, y2 }}
      stroke={tone(v < 0 ? 1 : 0)}
      style={{
        strokeWidth: 0.5 + (4 * Math.abs(v)) / peak,
        opacity: 0.35 + (0.6 * Math.abs(v)) / peak,
      }}
    />
  )
  const p = sigmoid(netScore(w, query))
  const nodes = Array.from({ length: hidden }, (_, j) => ({
    y: middle + (j - (hidden - 1) / 2) * gap,
    value: neuron(w, j, query),
  }))
  return (
    <figure className="ml-network">
      <h2>Bên trong mạng</h2>
      <svg
        viewBox={'0 0 300 ' + height}
        role="img"
        aria-label={
          'Mạng 2 đầu vào, ' +
          hidden +
          ' nơ-ron ẩn, 1 đầu ra. Xác suất lớp B tại dấu hỏi là ' +
          round(100 * p, 1) +
          '%.'
        }
      >
        {nodes.map(({ y }, j) => [
          edge('x' + j, 18, inputs[0], 150, y, w[4 * j]),
          edge('y' + j, 18, inputs[1], 150, y, w[4 * j + 1]),
          edge('u' + j, 150, y, 280, middle, w[4 * j + 3]),
        ])}
        {inputs.map((y, i) => (
          <g key={i}>
            <circle cx="18" cy={y} r="12" fill="var(--paper)" stroke="var(--secondary)" />
            <text x="18" y={y} dy=".35em">
              {'xy'[i]}
            </text>
          </g>
        ))}
        {nodes.map(({ y, value }, j) => (
          <g key={j}>
            <circle cx="150" cy={y} r="10" fill="var(--paper)" />
            <circle
              cx="150"
              cy={y}
              r="10"
              fill={tone(value < 0 ? 1 : 0)}
              stroke="var(--focus)"
              style={{ fillOpacity: 0.65 * Math.abs(value) }}
            />
            <text x="150" y={y} dy=".35em">
              {j + 1}
            </text>
          </g>
        ))}
        <circle cx="280" cy={middle} r="14" fill="var(--paper)" stroke={tone(p < 0.5 ? 1 : 0)} />
        <text x="280" y={middle} dy=".35em">
          {p < 0.5 ? 'A' : 'B'}
        </text>
      </svg>
      <figcaption>
        Nét dày là trọng số lớn. Xanh lá là số dương, xanh dương là số âm. Số trong nút khớp với
        đường cùng số trên biểu đồ.
      </figcaption>
    </figure>
  )
}
