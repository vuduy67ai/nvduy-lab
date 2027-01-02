import { useState } from 'react'
import { Link } from 'react-router-dom'
import { fmt, labPath, mergeWalk } from './model'
import { Icon, Tool } from '../ui/Controls'
import { reveal } from '../motion'

const left = [2, 5, 8],
  right = [1, 5, 7]
const steps = mergeWalk(left, right)
function Numbers({ values, cursor }: { values: number[]; cursor: number }) {
  return (
    <div className="digits">
      {values.map((n, k) => (
        <span key={k} className={k < cursor ? 'taken' : k === cursor ? 'examining' : ''}>
          {n}
        </span>
      ))}
    </div>
  )
}
export function Walkthrough() {
  const [step, setStep] = useState(0)
  const { i, j, out, why } = steps[step]
  const end = steps.length - 1
  return (
    <section className="walk wrap" aria-labelledby="walk-title">
      <div>
        <h2 className="title ruled" ref={reveal} id="walk-title">
          Bên trong một lượt trộn
        </h2>
        <p className="lead">
          Hai dãy đã được sắp xếp. Ở mỗi bước, hãy so sánh hai số đang được gạch dưới. Bạn sẽ chọn
          số nào để đưa vào kết quả?
        </p>
        <Link to={labPath} className="text-link">
          Thử với dãy của bạn <Icon name="arrow" />
        </Link>
      </div>
      <div className="illustration">
        <div className="pair flex between">
          <div>
            <small>Dãy trái</small>
            <Numbers values={left} cursor={i} />
          </div>
          <div>
            <small>Dãy phải</small>
            <Numbers values={right} cursor={j} />
          </div>
        </div>
        <div className="result">
          <div className="flex between">
            <small>Kết quả</small>
            <span className="step">
              Bước{' '}
              <b>
                {fmt(step)} / {fmt(end)}
              </b>
            </span>
          </div>
          <div className="digits">
            {Array.from({ length: end }, (_, k) => (
              <span key={k}>{k < out.length ? <b>{out[k]}</b> : '·'}</span>
            ))}
          </div>
        </div>
        <div className="walk-control flex between">
          <p aria-live="polite">{why}</p>
          <div className="flex">
            <Tool name="reset" label="Làm lại" onClick={() => setStep(0)} />
            <Tool
              name="prev"
              label="Bước trước"
              disabled={!step}
              onClick={() => setStep(step - 1)}
            />
            <Tool
              name="next"
              label="Bước tiếp theo"
              disabled={step === end}
              onClick={() => setStep(step + 1)}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
