import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Action, Icon } from '../ui/Controls'
import { Play, StepButtons } from '../simulation/PlaybackButtons'
import type { DataSet } from '../simulation/dataset'
import { usePlayback } from '../simulation/usePlayback'
import { Trace } from './Trace'
import { mergePasses, example, fmt, labPath, shuffle } from './model'
export function Hero({ save }: { save: (value: DataSet) => void }) {
  const [data, apply] = useState<DataSet>({ values: example })
  const { values } = data
  const passes = useMemo(() => mergePasses(values), [values])
  const player = usePlayback(passes, 1550, true, values === example ? 2 : 0)
  const { index: current, frame: pass, controls, time } = player
  const partial = current !== time,
    last = controls.last
  const groups = Math.ceil(values.length / pass.width)
  const state = partial
    ? 'Đang trộn từng cặp nhóm'
    : current === last
      ? 'Đã sắp xếp ' + values.length + ' số'
      : current === 0
        ? values.length + ' số ban đầu'
        : values.length % pass.width
          ? groups + ' nhóm'
          : groups + ' nhóm × ' + pass.width + ' số'
  const chart = <Trace passes={passes} clock={controls.clock} seek={controls.seek} />
  const result = 'Sau lượt ' + current + ', dãy là ' + pass.items.map((i) => i.value).join(', ')

  return (
    <section className="section">
      <div className="hero wrap">
        <div className="intro">
          <h1>
            Hiểu thuật toán
            <br />
            <span>từng bước một.</span>
          </h1>
          <p>
            Kéo vạch đỏ để xem Merge Sort ghép 16 số thành một dãy tăng dần. Bạn có thể dừng ở bất
            kỳ lượt nào.
          </p>
          <div className="actions">
            <Play player={player} />
            <Action icon="shuffle" onClick={() => apply({ values: shuffle(values) })}>
              Xáo trộn
            </Action>
          </div>
        </div>
        <figure aria-label="Các lượt trộn của Merge Sort">
          <div className="bar">
            <h2>
              <Link
                className="chart-title"
                to={labPath}
                onClick={() => {
                  if (values !== example) save(data)
                }}
              >
                Merge Sort <Icon name="arrow" />
              </Link>
            </h2>
            <div className="step">
              Lượt trộn{' '}
              <b>
                {fmt(Math.ceil(time))} / {fmt(last)}
              </b>
            </div>
          </div>
          {chart}
          <div className="pass-ruler" role="group" aria-label="Chọn lượt trộn">
            {passes.map((_, i) => (
              <button
                type="button"
                key={i}
                aria-label={'Đến lượt ' + i}
                aria-pressed={i === Math.round(time)}
                onClick={() => controls.seek(i)}
              >
                {i === 0 ? 'Đầu' : i === last ? 'Cuối' : fmt(i)}
              </button>
            ))}
          </div>
          <div className="control">
            <span className="mono">{state}</span>
            <StepButtons player={player} merge />
          </div>
          <figcaption className="sr" aria-live="polite">
            {result}
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
