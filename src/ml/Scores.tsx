import { useMemo } from 'react'
import { evaluate, round, type Data, type Evaluation, type Frame, type Settings } from './model'

const percent = (e: Evaluation) => round(100 * e.accuracy, 1) + '%'
// Nhận xét dựa trên chênh lệch giữa điểm đã học và điểm chưa học.
export function verdict(
  learned: Evaluation,
  test: Evaluation,
  s: Settings,
  knn: boolean,
  start: boolean,
) {
  if (!s.holdout)
    return knn && s.k === 1
      ? 'Với K = 1, mỗi điểm tự bỏ phiếu cho chính nó nên luôn đúng hết. Hãy giữ lại một phần điểm để biết mô hình đoán tốt đến đâu.'
      : 'Kết quả này tính trên chính các điểm đã học, nên thường cao hơn khi gặp điểm mới.'
  if (!test.total) return 'Chưa đủ điểm để kiểm tra. Hãy thêm vài điểm nữa.'
  if (start) return 'Chưa học vòng nào. Các con số này chỉ đến từ trọng số ban đầu.'
  if (learned.accuracy - test.accuracy >= 0.1)
    return 'Đúng nhiều trên điểm đã học nhưng kém hơn rõ trên điểm mới. Đây là dấu hiệu mô hình học thuộc dữ liệu.'
  if (learned.accuracy < 0.75)
    return 'Cả hai kết quả đều thấp. Mô hình chưa đủ linh hoạt cho mẫu này, hoặc chưa học đủ số vòng.'
  return 'Hai kết quả gần nhau, nên những gì mô hình học được vẫn đúng với điểm mới.'
}
interface Props {
  f: Frame
  data: Data
  s: Settings
  onHoldout: (value: boolean) => void
}
export function Scores({ f, data, s, onHoldout }: Props) {
  // KNN không học dần theo bước nên kết quả chỉ phụ thuộc dữ liệu và K.
  const knn = f.kind === 'neighbors'
  const step = knn ? null : f
  const [learned, test] = useMemo(
    () => (['train', 'test'] as const).map((on) => evaluate(f, data, s, on)),
    [step, data.points, s],
  )
  const shown = s.holdout && test.total ? test : learned
  return (
    <section className="ml-scores" aria-labelledby="scores-title">
      <h2 id="scores-title">Mô hình đoán tốt đến đâu?</h2>
      <label className="ml-check">
        <input type="checkbox" checked={s.holdout} onChange={(e) => onHoldout(e.target.checked)} />
        Giữ lại 1/3 số điểm để kiểm tra
      </label>
      <div className="ml-score-body">
        <div>
          <dl className="ml-accuracy">
            <div>
              <dt>Trên điểm đã học</dt>
              <dd>{percent(learned)}</dd>
            </div>
            {s.holdout && (
              <div>
                <dt>Trên điểm chưa học</dt>
                <dd>{test.total ? percent(test) : '–'}</dd>
              </div>
            )}
          </dl>
          <p>{verdict(learned, test, s, knn, !knn && f.phase === 'ready')}</p>
        </div>
        <table className="ml-matrix">
          <caption>
            Ma trận nhầm lẫn trên {shown.total} điểm {shown === test ? 'kiểm tra' : 'đã học'}
          </caption>
          <thead>
            <tr>
              <td />
              <th scope="col">Đoán A</th>
              <th scope="col">Đoán B</th>
            </tr>
          </thead>
          <tbody>
            {shown.matrix.map((row, real) => (
              <tr key={real}>
                <th scope="row">Thật là {'AB'[real]}</th>
                {row.map((n, guess) => (
                  <td
                    key={guess}
                    data-right={real === guess}
                    style={
                      { '--share': n / Math.max(1, ...shown.matrix.flat()) } as React.CSSProperties
                    }
                  >
                    {n}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
