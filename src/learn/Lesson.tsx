import { useState } from 'react'
import type { Input } from '../inspect/model'
import type { Playback } from '../simulation/usePlayback'
import { Action, Icon } from '../ui/Controls'
import { predict } from './quiz'
import { lessons } from './lessons'
import { record, useProgress } from './progress'
import './lesson.css'

type Props = { input: Input; player: Playback }
function Exercise({ input, player }: Props) {
  const { controls, index, running } = player
  const frames = input.type === 'grid' ? input.trace.frames : input.frames
  const [last, answer] = useState<{ value: string; frames: typeof frames; at: number }>()
  const picked = last?.frames === frames && last.at === index ? last.value : undefined
  const q = predict(input, index)
  const correct = picked === q?.answer
  const tally = useProgress()[input.id]
  return (
    <section className="practice">
      <div className="flex between">
        <h2>Dự đoán bước tới</h2>
        <code>
          {input.type === 'passes' ? 'Lượt' : 'Bước'} {index}
        </code>
      </div>
      {tally && (
        <p className="tally">
          Bạn đã trả lời đúng {tally[0]}/{tally[1]} câu.
          <span
            aria-hidden="true"
            style={{ '--right': tally[0] / tally[1] } as React.CSSProperties}
          />
        </p>
      )}
      {running ? (
        <Action icon="pause" onClick={controls.pause}>
          Dừng để dự đoán
        </Action>
      ) : !q ? (
        <>
          <p>Đã đến cuối mô phỏng. Bạn có thể tua lại hoặc đổi dữ liệu để luyện tiếp.</p>
          <Action icon="reset" onClick={controls.reset}>
            Làm lại từ đầu
          </Action>
        </>
      ) : (
        <>
          <p>{q.prompt}</p>
          <div className="answers" role="group" aria-label="Chọn đáp án">
            {q.options.map((x, i) => (
              <button
                type="button"
                key={x}
                onClick={() => {
                  answer({ value: x, at: index, frames })
                  record(input.id, frames, index, x === q.answer)
                }}
                aria-pressed={x === picked}
                data-tone={
                  picked === undefined ? '' : x === q.answer ? 'yes' : x === picked ? 'no' : ''
                }
                disabled={picked !== undefined}
              >
                <code>{'ABC'[i]}</code>
                <span>{x}</span>
                {picked !== undefined && x === q.answer ? (
                  <Icon name="check" />
                ) : x === picked ? (
                  <Icon name="close" />
                ) : null}
              </button>
            ))}
          </div>
          <div role="status">
            {picked !== undefined && (
              <>
                <p>
                  <strong>{correct ? 'Chính xác.' : 'Đáp án đúng là “' + q.answer + '”.'}</strong>{' '}
                  {q.explanation}
                </p>
                <Action icon="next" onClick={controls.next}>
                  Xem bước này
                </Action>
              </>
            )}
          </div>
        </>
      )}
    </section>
  )
}
export default function Lesson(props: Props) {
  const { input } = props
  const id =
    input.type === 'model' && input.id === 'k-means' && input.settings.median
      ? 'k-medians'
      : input.id
  const item = lessons[id]
  return (
    <div className="lesson">
      <Exercise key={props.player.index} {...props} />
      <section>
        <h2>{id === 'k-medians' ? 'Nguyên lý K-Medians' : 'Nguyên lý'}</h2>
        <p>{item.principle}</p>
        <code className="expression">{item.formula}</code>
        <p>{item.meaning}</p>
      </section>
      <section>
        <h2>Ví dụ</h2>
        <p>{item.example}</p>
      </section>
      <section>
        <h2>Khi nào nên dùng?</h2>
        <p>{item.use}</p>
        <p>
          <strong>Ưu điểm. </strong>
          {item.strength}
        </p>
        <p>
          <strong>Hạn chế. </strong>
          {item.limit}
        </p>
      </section>
      <a
        className="text-link"
        href="https://nvduy.42web.io/blog"
        rel="noopener noreferrer"
        target="_blank"
      >
        Sổ tay NVDUY <Icon name="external" />
      </a>
    </div>
  )
}
