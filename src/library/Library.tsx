import { Bookmark, useFavorites, TemporaryNote } from './Favorites'
import { ImportFile } from '../share/Share'
import { useLayoutEffect, useState } from 'react'
import { Link, useNavigationType, useSearchParams } from 'react-router-dom'
import { Icon } from '../ui/Controls'
import { filterLibrary, levels, libraryPath, topics } from './catalog'
import { Sketch } from './Sketch'
import { clearProgress, total, useProgress } from '../learn/progress'

export default function Library() {
  const [urlParams, writeParams] = useSearchParams()
  const [params, setParams] = useState(urlParams)
  const navigation = useNavigationType()
  // Cập nhật ô nhập ngay. Điều hướng của React Router có thể hoàn tất sau lần gõ tiếp theo.
  useLayoutEffect(() => {
    if (navigation !== 'REPLACE') setParams(urlParams)
  }, [navigation, urlParams])
  function commit(next: URLSearchParams) {
    setParams(next)
    writeParams(next, { replace: true })
  }
  const q = params.get('q') ?? ''
  const topic = Object.hasOwn(topics, params.get('topic') ?? '') ? params.get('topic')! : ''
  const level = Object.hasOwn(levels, params.get('level') ?? '') ? params.get('level')! : ''
  const saved = useFavorites()
  const only = params.get('saved') === '1'
  const progress = useProgress()
  const [right, count] = total(progress)
  const results = filterLibrary(q, topic, level).filter((x) => !only || saved.includes(x.id))
  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    commit(next)
  }
  return (
    <div className="wrap library">
      <div className="library-heading">
        <div className="library-title">
          <h1 className="ruled">Thư viện thuật toán</h1>
          <div className="library-actions flex">
            <Link
              to={'/so-sanh' + (topic ? '?topic=' + topic : '')}
              state={{ back: libraryPath, filters: params.toString() }}
              className="compare-link flex"
            >
              <Icon name="compare" />
              So sánh thuật toán
            </Link>
            <ImportFile />
          </div>
        </div>
        <div role="search" className="lookup flex">
          <Icon name="search" />
          <input
            aria-label="Tìm thuật toán"
            type="search"
            autoComplete="off"
            spellCheck={false}
            maxLength={100}
            placeholder="Tên thuật toán hoặc từ khóa"
            value={q}
            onChange={(e) => update('q', e.target.value)}
          />
          {q && (
            <button
              type="button"
              aria-label="Xóa từ khóa"
              className="btn icon"
              onClick={(e) => {
                e.currentTarget.parentElement?.querySelector('input')?.focus()
                update('q', '')
              }}
            >
              <Icon name="close" />
            </button>
          )}
        </div>
      </div>
      <div className="library-filters flex between">
        <div role="group" aria-label="Lĩnh vực" className="filters flex">
          {Object.entries({ '': 'Tất cả', ...topics }).map(([key, label]) => (
            <button
              type="button"
              key={key}
              aria-pressed={topic === key}
              onClick={() => update('topic', key)}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="level flex">
          <span>Độ khó</span>
          <select
            aria-label="Độ khó"
            value={level}
            onChange={(e) => update('level', e.target.value)}
          >
            <option value="">Mọi độ khó</option>
            {Object.entries(levels).map(([key, label]) => (
              <option value={key} key={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="library-summary flex between">
        <span className="mono" role="status">
          {results.length} thuật toán
        </span>
        <button
          className="btn saved-filter"
          type="button"
          aria-pressed={only}
          onClick={() => update('saved', only ? '' : '1')}
        >
          <Icon name="bookmark" />
          Đã lưu ({saved.length})
        </button>
        {!!(q || topic || level || only) && (
          <button className="btn" type="button" onClick={() => commit(new URLSearchParams())}>
            Xóa bộ lọc <Icon name="close" />
          </button>
        )}
      </div>
      <TemporaryNote />
      {count > 0 && (
        <p className="library-progress flex">
          Tự kiểm tra: đúng {right}/{count} câu ở {Object.keys(progress).length} thuật toán.
          <button className="btn" type="button" onClick={clearProgress}>
            Xóa kết quả
          </button>
        </p>
      )}
      {results.length > 0 ? (
        <div className="results">
          <div className="listing labels mono" aria-hidden="true">
            <span>Thuật toán</span>
            <span>Lĩnh vực</span>
            <span>Độ khó</span>
            <span>Big O</span>
          </div>
          <ul>
            {results.map((item) => (
              <li key={item.id} data-frame>
                <Link
                  className="listing entry"
                  to={item.path}
                  state={{ filters: params.toString() }}
                >
                  <div className="name">
                    <Sketch id={item.id} />
                    <div>
                      <h2>{item.name}</h2>
                      <p>
                        {item.label}
                        {progress[item.id] && (
                          <span className="entry-tally">
                            Đúng {progress[item.id]![0]}/{progress[item.id]![1]} câu
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <span className="category">{topics[item.topic]}</span>
                  <span className="difficulty">{levels[item.level]}</span>
                  <code>{item.worst}</code>
                </Link>
                <Bookmark id={item.id} />
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="no-matches">
          <h2>
            {only && !saved.length ? 'Chưa có thuật toán đã lưu' : 'Không tìm thấy thuật toán'}
          </h2>
          <p>
            {only && !saved.length
              ? 'Chọn biểu tượng đánh dấu cạnh tên thuật toán để lưu trên thiết bị này.'
              : 'Thử một từ khóa ngắn hơn hoặc xóa bộ lọc để xem toàn bộ thư viện.'}
          </p>
        </div>
      )}
      {results.length > 0 && (
        <p className="note">
          <strong>Big O</strong> cho biết thời gian chạy tăng như thế nào khi số phần tử <em>n</em>{' '}
          tăng. Trên lưới bốn hướng, <em>V</em> là số ô đi được, <em>E</em> là số cạnh. Mỗi ô có tối
          đa bốn ô kề. Với học máy, <em>k</em> là số cụm, <em>t</em> là số vòng lặp, <em>h</em> là
          số nơ-ron ẩn. KNN ở đây sắp xếp các khoảng cách trước khi chọn láng giềng. Bảng dùng
          trường hợp xấu nhất và giả sử đầu vào của Binary Search đã được sắp xếp.
        </p>
      )}
    </div>
  )
}
