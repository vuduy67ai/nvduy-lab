import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Action, Icon, Tool } from '../ui/Controls'
import type { Playback } from '../simulation/usePlayback'
import { timeline, type Input } from './model'
import { languages, program, type Language } from './source'
import './inspect.css'

type Props = {
  input: Input
  player: Playback
  tab: 'source' | 'history'
  lang: Language
  changeLanguage: (lang: Language) => void
}
type Listing = ReturnType<typeof program>
type History = ReturnType<typeof timeline>
const words = new Set(
  'def return if else elif for while in of range break yield from import True False None continue and not or const let true false new function int auto void bool double char vector array pair queue tuple priority_queue using class set stack size_t Khi Với Nếu Hàm Chọn Lặp Trả Khởi Đưa Tạo Ngược Dùng Đổi Ghi Thu Tính'.split(
    ' ',
  ),
)
const number = /^\d/
const Line = memo(function Line({ text }: { text: string }) {
  const parts = text.split(/("[^"]*"|'[^']*'|\d+(?:\.\d+)?(?:e-\d+)?|[\p{L}_][\p{L}\p{N}_]*)/gu)
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part
        const type = words.has(part)
          ? 'keyword'
          : number.test(part)
            ? 'number'
            : part[0] === '"' || part[0] === "'"
              ? 'string'
              : parts[i + 1]?.startsWith('(')
                ? 'fn'
                : null
        return type ? (
          <span key={i} className={'token-' + type}>
            {part}
          </span>
        ) : (
          part
        )
      })}
    </>
  )
})

function Copy({ text, lang }: { text: string; lang: Language }) {
  const [state, set] = useState<'idle' | 'ok' | 'manual'>('idle')
  const timer = useRef<number | undefined>(undefined)
  const manual = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(
    () => () => {
      window.clearTimeout(timer.current)
    },
    [],
  )
  useLayoutEffect(() => {
    set('idle')
  }, [text])
  useLayoutEffect(() => {
    if (state === 'manual') manual.current?.select()
  }, [state])
  async function copy() {
    window.clearTimeout(timer.current)
    try {
      if (!navigator.clipboard?.writeText) throw new Error()
      await navigator.clipboard.writeText(text)
    } catch {
      const area = document.createElement('textarea')
      area.value = text
      area.style.cssText = 'position:fixed;inset:0;opacity:0;pointer-events:none'
      const focus = document.activeElement
      ;(document.fullscreenElement ?? document.body).append(area)
      area.select()
      let ok = false
      try {
        ok = document.execCommand('copy')
      } catch {
        ok = false
      }
      area.remove()
      if (focus instanceof HTMLElement) focus.focus({ preventScroll: true })
      if (!ok) {
        set('manual')
        return
      }
    }
    set('ok')
    timer.current = window.setTimeout(() => set('idle'), 2000)
  }
  return (
    <>
      <Action
        icon={state === 'ok' ? 'check' : 'copy'}
        onClick={copy}
        aria-label="Sao chép mã"
        title={lang === 'pseudo' ? 'Sao chép mã giả' : 'Sao chép cả mã và dữ liệu chạy thử'}
      >
        <span aria-live="polite">{state === 'ok' ? 'Đã chép' : 'Sao chép'}</span>
      </Action>
      {state === 'manual' && (
        <label className="manual-copy">
          Chọn toàn bộ rồi sao chép thủ công.
          <textarea readOnly ref={manual} value={text} onFocus={(e) => e.currentTarget.select()} />
        </label>
      )}
    </>
  )
}

function useFollow(value: number, context: unknown) {
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const current = el.querySelector<HTMLElement>('[aria-current=step]')
    if (!current) return
    const follow = () => {
      const top = current.offsetTop
      const height = current.offsetHeight
      if (value === 0) el.scrollTop = 0
      else if (top < el.scrollTop + 6 || top + height > el.scrollTop + el.clientHeight - 6)
        el.scrollTop = top - Math.max(0, (el.clientHeight - height) * 0.42)
    }
    follow()
    const observer = new ResizeObserver(follow)
    observer.observe(el)
    return () => observer.disconnect()
  }, [value, context])
  return box
}

function ListingView({
  listing,
  line,
  lang,
  changeLanguage,
  input,
}: Pick<Props, 'lang' | 'changeLanguage' | 'input'> & { listing: Listing; line: number }) {
  const box = useFollow(line, listing)
  return (
    <>
      <div className="code-bar flex between">
        <select
          aria-label="Ngôn ngữ hiển thị"
          value={lang}
          onChange={(e) => changeLanguage(e.target.value as Language)}
        >
          {(Object.keys(languages) as Language[]).map((k) => (
            <option value={k} key={k}>
              {languages[k]}
            </option>
          ))}
        </select>
        <span className="mono line-no">Dòng {line + listing.first}</span>
        <Copy key={lang} text={listing.text} lang={lang} />
      </div>
      <div
        className="code-window"
        ref={box}
        tabIndex={0}
        aria-label={'Mã nguồn ' + languages[lang]}
        role="region"
      >
        {listing.lines.map((text, i) => (
          <div className="code-line" key={i} aria-current={i === line ? 'step' : undefined}>
            <span aria-hidden="true">{i + listing.first}</span>
            <code>
              <Line text={text} />
            </code>
          </div>
        ))}
      </div>
      {lang !== 'pseudo' && (
        <p className="code-note">
          {lang === 'cpp'
            ? 'Bản sao gồm thư viện C++17, hàm main và dữ liệu hiện tại.'
            : 'Bản sao kèm lệnh chạy với dữ liệu hiện tại.'}
          {input.type === 'grid' ? ' Ô trong mã được đánh số từ 0 theo từng hàng.' : ''}
          {input.id === 'linear-regression' ? ' Mã học trên x/5 và trả về hệ số w/5.' : ''}
        </p>
      )}
    </>
  )
}

const EventRow = memo(function EventRow({
  event: e,
  step: i,
  active,
  seek,
}: {
  event: History['events'][number]
  step: number
  active: boolean
  seek: (i: number) => void
}) {
  return (
    <button
      type="button"
      className="event"
      onClick={() => seek(i)}
      tabIndex={active ? 0 : -1}
      onKeyDown={(ev) => {
        if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return
        ev.preventDefault()
        const up = ev.key === 'ArrowUp'
        const next = up
          ? ev.currentTarget.previousElementSibling
          : ev.currentTarget.nextElementSibling
        if (next instanceof HTMLButtonElement) {
          seek(i + (up ? -1 : 1))
          next.focus({ preventScroll: true })
        }
      }}
      aria-current={active ? 'step' : undefined}
      aria-label={'Đến bước ' + i + ' · ' + e.title + ' · ' + e.detail}
    >
      <span className="mono">{String(i).padStart(2, '0')}</span>
      <span>
        <b>{e.title}</b>
        <small>{e.detail}</small>
      </span>
      {active && <Icon name="play" />}
    </button>
  )
})
const LogRows = memo(function LogRows({
  events,
  index,
  seek,
}: {
  events: History['events']
  index: number
  seek: (i: number) => void
}) {
  const box = useFollow(index, events)
  return (
    <div role="region" aria-label="Các bước thực thi" ref={box} className="event-list">
      {events.map((e, i) => (
        <EventRow key={i} event={e} step={i} active={i === index} seek={seek} />
      ))}
    </div>
  )
})
function Jump({ player, unit }: { player: Playback; unit: string }) {
  const { controls, index } = player
  const [draft, edit] = useState<string | null>(null)
  const value = draft ?? String(index)
  function jump() {
    if (!value || Number(value) > controls.last) return
    controls.seek(Number(value))
    edit(null)
  }
  return (
    <form
      className="jump flex between"
      onSubmit={(e) => {
        e.preventDefault()
        jump()
      }}
    >
      <label>
        Đến {unit}{' '}
        <input
          aria-label={'Số ' + unit}
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          onFocus={(e) => {
            controls.pause()
            e.target.select()
          }}
          onChange={(e) => {
            if (/^\d*$/.test(e.target.value)) edit(e.target.value)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              edit(null)
              e.preventDefault()
            }
          }}
          value={value}
          aria-invalid={!value || Number(value) > controls.last}
        />
        <span className="mono"> / {controls.last}</span>
      </label>
      <Action type="submit" disabled={!value || Number(value) > controls.last}>
        Đi tới <Icon name="arrow" />
      </Action>
    </form>
  )
}
const varOrder = [
  'n',
  'target',
  'L',
  'M',
  'R',
  'start',
  'goal',
  'u',
  'g[u]',
  'h',
  'f',
  'p',
  'pivot',
  'key',
  'i',
  'j',
  'k',
  'width',
  't',
  'A',
  'B',
  'r',
  'rate',
  'w',
  'v',
  'b',
  'slope',
  'cost',
  'loss',
  'a',
  'out',
  'centers',
]
function Context({ history, index }: { history: History; index: number }) {
  const { vars, stack } = history.at(index)
  const prev = history.at(Math.max(0, index - 1)).vars
  const ref = useRef<HTMLOListElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (el) el.scrollTop = el.scrollHeight
  }, [index, history])
  return (
    <>
      <h3>Biến hiện tại</h3>
      <dl className="inspect-vars mono">
        {Object.entries(vars)
          .sort(([a], [b]) => varOrder.indexOf(a) - varOrder.indexOf(b))
          .map(([key, value]) => (
            <div className={value !== prev[key] ? 'changed' : ''} key={key}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>
      <h3 className="stack-title flex between">
        Ngăn xếp lời gọi <span className="mono">{stack.length}</span>
      </h3>
      <ol ref={ref} className="stack mono" aria-label="Ngăn xếp lời gọi">
        {stack.map((s, i) => (
          <li key={i}>
            <span>{String(i).padStart(2, '0')}</span>
            {s}
          </li>
        ))}
      </ol>
    </>
  )
}
export default function Inspector({ input, player, tab, lang, changeLanguage }: Props) {
  const { index, controls } = player
  const frames = input.type === 'grid' ? input.trace.frames : input.frames
  const data = input.type === 'model' ? input.data : undefined
  // Khung giữ nguyên khi tua. Chỉ tạo lại mã khi đổi dữ liệu, tham số hoặc ngôn ngữ.
  const history = useMemo(() => timeline(input), [frames])
  const listing = useMemo(() => program(input, lang), [frames, data, lang])
  const unit = input.type === 'passes' ? 'lượt' : 'bước'
  const partial = player.time !== index
  const line = listing.offsets[partial ? 'merging' : history.events[index].tag]
  return (
    <div className="inspector">
      {tab === 'source' ? (
        <ListingView {...{ listing, line, lang, changeLanguage, input }} />
      ) : (
        <>
          <Jump key={index + '-' + controls.last} player={player} unit={unit} />
          <LogRows events={history.events} index={index} seek={controls.seek} />
        </>
      )}
      <div className="inspect-status flex between">
        <div>
          <span className="mono">
            {unit === 'lượt' ? 'Lượt' : 'Bước'} {Math.ceil(player.time)} / {controls.last}
          </span>
          <strong>{partial ? 'Đang trộn' : history.events[index].title}</strong>
        </div>
        <div className="flex">
          <Tool
            name="prev"
            label="Lùi một bước"
            disabled={player.time === 0}
            onClick={controls.previous}
          />
          <Tool
            name="next"
            label="Tiến một bước"
            disabled={player.time === controls.last}
            onClick={controls.next}
          />
        </div>
      </div>
      <Context history={history} index={index} />
    </div>
  )
}
