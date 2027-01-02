import type { ArrayId } from '../library/catalog'
import type { Playback } from '../simulation/usePlayback'
import { stepLabels, type Frame, type Pointers } from './frame'
import './array.css'

const tone = { i: 'green', j: 'gold', p: 'red', L: 'gold', R: 'red', M: 'green' } as const
type Name = keyof Pointers
const variables: Record<ArrayId, Name[]> = {
  'quick-sort': ['i', 'j', 'p'],
  'bubble-sort': ['i', 'j'],
  'selection-sort': ['i', 'j'],
  'insertion-sort': ['i', 'j'],
  'merge-sort': ['i', 'j'],
  'linear-search': ['i'],
  'binary-search': ['L', 'M', 'R'],
}

export function Readout({ id, frame }: { id: ArrayId; frame: Frame }) {
  return (
    <div className="readout mono" aria-label="Chỉ số hiện tại">
      {variables[id].map((name) => (
        <span key={name} data-tone={tone[name]}>
          {name} = {frame.pointers[name] ?? '–'}
        </span>
      ))}
      {id === 'quick-sort' && (
        <span data-tone="red">
          pivot = {frame.pivot === undefined ? '–' : frame.items[frame.pivot].value}
        </span>
      )}
      {id === 'merge-sort' && <span data-tone="blue">k = {frame.k ?? '–'}</span>}
      {id === 'insertion-sort' && (
        <span data-tone="gold">
          Khóa ={' '}
          {frame.key ??
            (frame.pointers.i === undefined ? '–' : frame.items[frame.pointers.i].value)}
        </span>
      )}
    </div>
  )
}

export function ArrayChart({
  frame,
  player,
  merge = false,
}: {
  frame: Frame
  player: Playback
  merge?: boolean
}) {
  return (
    <>
      <ArrayPlot frame={frame} merge={merge} />
      <Timeline player={player} />
    </>
  )
}
export function ArrayPlot({ frame, merge = false }: { frame: Frame; merge?: boolean }) {
  const { items, kind, active, range, pointers } = frame

  const n = items.length
  const max = Math.max(1, ...items.map((v) => v.value))
  const names = Object.keys(pointers) as Name[]
  const cells = items.map(({ id, value }, i) => {
    const labels = names.filter((name) => pointers[name] === i)
    const color =
      kind === 'done' || (kind === 'found' && active.includes(i))
        ? 'green'
        : i < range[0] || i > range[1]
          ? 'outside'
          : labels.includes('p')
            ? 'red'
            : labels.includes('M')
              ? 'green'
              : labels.length
                ? tone[labels[0]]
                : 'normal'
    return { id, i, value, labels, color }
  })
  const output = frame.output
  return (
    <>
      <div
        className="plot"
        data-merge={merge}
        data-dense={n > 10}
        data-settled={kind === 'done' || undefined}
      >
        <div className="columns" aria-hidden="true">
          {cells.map(({ id, i, value, labels, color }) => (
            <div
              key={id}
              className="column"
              data-tone={color}
              data-held={i === frame.hole}
              style={
                {
                  width: 100 / n + '%',
                  transform: 'translateX(' + i * 100 + '%)',
                  '--i': i,
                } as React.CSSProperties
              }
            >
              <div className="stick" style={{ height: 6 + (value * 91) / max + '%' }}>
                {labels.length > 0 && (
                  <div className="pointers">
                    {labels.map((name) => (
                      <span key={name} data-tone={tone[name]}>
                        {name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="vector" role="group" aria-label={merge ? 'Mảng nguồn' : 'Mảng hiện tại'}>
          {cells.map(({ id, i, value, labels, color }) => (
            <div className="cell" key={i} data-tone={color} data-origin={id}>
              <span className="sr">
                Ô {i}
                {labels.length ? ' (' + labels.join(', ') + ')' : ''},{' '}
              </span>
              <span className="element">
                {frame.hole === i ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="sr">trống</span>
                  </>
                ) : (
                  value
                )}
              </span>
              <span className="offset" aria-hidden="true">
                {i}
              </span>
            </div>
          ))}
        </div>
        {merge && (
          <div className="destination">
            <div className="flex between">
              <small>Mảng đích</small>
              <small>{stepLabels[kind]}</small>
            </div>
            <div className="vector" role="group" aria-label="Mảng đích">
              {cells.map(({ i }) => (
                <div
                  className="cell"
                  key={i}
                  data-tone={frame.k === i ? 'green' : output?.[i] ? 'blue' : 'normal'}
                >
                  <span className="element">{output?.[i]?.value ?? '·'}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  )
}
export function Timeline({ player }: { player: Playback }) {
  const { index, controls } = player
  return (
    <div
      className="scrub"
      style={{ '--played': (index / controls.last) * 100 + '%' } as React.CSSProperties}
    >
      <input
        type="range"
        min={0}
        max={controls.last}
        value={index}
        onChange={(e) => controls.seek(e.target.valueAsNumber)}
        aria-label="Tua các bước"
        aria-valuetext={'Bước ' + index + ' trên ' + controls.last}
      />
    </div>
  )
}
