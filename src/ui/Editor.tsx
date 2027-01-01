import { useState, useRef, useEffect } from 'react'
import { parseList } from '../merge/model'
import { arrange, type Preset, fromSeed, randomSeed, type DataSet } from '../simulation/dataset'
import { Action, Tool } from './Controls'

function SeedCode({ code }: { code: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 2200)
    return () => clearTimeout(timer)
  }, [notice])
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setNotice('Đã sao chép')
    } catch {
      input.current?.select()
      setNotice('Chọn Sao chép để lưu mã')
    }
  }
  return (
    <div className="seed-code">
      <div className="flex between">
        <label htmlFor="code">Mã seed</label>
        <div className="flex">
          <input
            id="code"
            readOnly
            value={code}
            size={code.length}
            ref={input}
            onFocus={(e) => e.target.select()}
          />
          <Tool
            label="Sao chép mã seed"
            name={notice === 'Đã sao chép' ? 'check' : 'copy'}
            onClick={copy}
          />
        </div>
      </div>
      <div className="copy-note" role="status">
        {notice}
      </div>
    </div>
  )
}

interface Props {
  data: DataSet
  sample: number[]
  binary: boolean
  pause: () => void
  apply: (v: DataSet) => void
}
export function Editor({ data, sample, binary, pause, apply }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [generated, setGenerated] = useState(false)
  const [raw, setRaw] = useState('')
  const [count, setCount] = useState(9)
  const [error, setError] = useState(false)
  const preview = generated ? fromSeed(raw, count, binary) : null
  function preset(mode: Preset) {
    const list = parseList(raw)
    if (!list) {
      setError(true)
      return
    }
    change(arrange(list, mode).join(', '))
  }
  function start(useSeed: boolean) {
    pause()
    setError(false)
    setGenerated(useSeed)
    setCount(data.values.length)
    setRaw(useSeed ? (data.seed?.split('-')[1] ?? randomSeed()) : data.values.join(', '))
    dialog.current?.showModal()
    requestAnimationFrame(() => {
      const field = dialog.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>(
        '.first-field',
      )
      if (dialog.current?.open) {
        field?.focus()
        field?.select()
      }
    })
  }
  function change(value: string) {
    setError(false)
    const code = generated && /^(\d{1,2})-(\d{1,9})$/.exec(value.trim())
    if (code && Number(code[1]) >= 2 && Number(code[1]) <= 16) {
      setCount(Number(code[1]))
      setRaw(code[2])
    } else setRaw(value)
  }
  return (
    <>
      <div className="tools">
        <Action icon="edit" onClick={() => start(false)}>
          Nhập dãy
        </Action>
        <Action icon="seed" onClick={() => start(true)}>
          Tạo từ seed
        </Action>
      </div>
      {data.seed && <SeedCode key={data.seed} code={data.seed} />}
      <dialog
        ref={dialog}
        aria-labelledby="editTitle"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const values = generated ? preview?.values : parseList(raw)
            if (!values) {
              setError(true)
              return
            }
            dialog.current?.close()
            apply(preview ?? { values })
          }}
        >
          <div className="flex between">
            <h2 id="editTitle">{generated ? 'Tạo dãy từ seed' : 'Dãy đầu vào'}</h2>
            <Tool name="close" label="Đóng" onClick={() => dialog.current?.close()} />
          </div>
          {generated ? (
            <>
              <p className="seed-hint">
                Nhập 1–9 chữ số hoặc dán mã đầy đủ như <code>9-42</code> để tạo lại cùng dãy.
              </p>
              <div className="seed-fields">
                <label>
                  Mã seed
                  <input
                    className="first-field"
                    value={raw}
                    inputMode="numeric"
                    autoComplete="off"
                    aria-invalid={error}
                    onChange={(e) => change(e.target.value)}
                  />
                </label>
                <label>
                  Số phần tử
                  <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
                    {Array.from({ length: 15 }, (_, i) => (
                      <option key={i} value={i + 2}>
                        {i + 2}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="seed-preview">
                <small>{binary ? 'Dãy sau khi sắp xếp' : 'Xem trước'}</small>
                <output>{preview ? preview.values.join('  ') : '—'}</output>
              </div>
            </>
          ) : (
            <>
              <label htmlFor="numbers">
                Nhập 2–16 số nguyên từ 0 đến 99. Dùng dấu phẩy hoặc khoảng trắng để tách các số.{' '}
                {binary ? 'Dãy sẽ được sắp xếp tăng dần trước khi tìm.' : ''}
              </label>
              <textarea
                className="first-field"
                id="numbers"
                rows={3}
                maxLength={160}
                value={raw}
                aria-invalid={error}
                onChange={(e) => change(e.target.value)}
              />
              {!binary && (
                <div className="presets" role="group" aria-label="Đổi thứ tự dãy">
                  <button type="button" onClick={() => preset('asc')}>
                    Tăng dần
                  </button>
                  <button type="button" onClick={() => preset('desc')}>
                    Giảm dần
                  </button>
                  <button type="button" onClick={() => preset('almost')}>
                    Gần tăng dần
                  </button>
                </div>
              )}
            </>
          )}
          {error && (
            <p role="alert">
              {generated
                ? 'Mã seed không hợp lệ. Hãy thử 42 hoặc 9-42.'
                : 'Kiểm tra lại số lượng và giá trị. Ví dụ hợp lệ là 5, 2, 5, 1.'}
            </p>
          )}
          <div className="flex between">
            {generated ? (
              <Action icon="shuffle" onClick={() => change(randomSeed())}>
                Đổi seed
              </Action>
            ) : (
              <Action onClick={() => change(sample.join(', '))}>Dùng dãy mẫu</Action>
            )}
            <Action type="submit" className="run">
              Áp dụng
            </Action>
          </div>
        </form>
      </dialog>
    </>
  )
}
