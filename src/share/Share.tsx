import { useRef, useState, useLayoutEffect, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Action, Tool } from '../ui/Controls'
import { capture, hashOf, routeOf, parse, maxBytes, type Snapshot } from './format'
import { lookup } from '../library/catalog'
import type { Playback } from '../simulation/usePlayback'

function Dialog({
  children,
  title,
  close,
}: {
  children: ReactNode
  title: string
  close: () => void
}) {
  const box = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = box.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      className="share-box"
      aria-label={title}
      ref={box}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div>
        <div className="share-title flex between">
          <h2>{title}</h2>
          <Tool label="Đóng" name="close" onClick={close} />
        </div>
        {children}
      </div>
    </dialog>
  )
}
function describe(s: Snapshot) {
  const names = s.picks.map((id) => lookup(id).name).join(' · ')
  return (
    (s.mode === 'compare' ? 'So sánh · ' : '') +
    names +
    ' · ' +
    (s.detail === false ? 'Lượt ' : 'Bước ') +
    Math.floor(s.step)
  )
}
export function ImportFile({ onApply }: { onApply?: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [open, set] = useState(false)
  const [file, preview] = useState<Snapshot>()
  const [error, fail] = useState('')
  const navigate = useNavigate()
  const close = () => set(false)
  const choose = () => input.current?.click()
  return (
    <>
      <Action className="import-json" icon="upload" onClick={choose}>
        Nhập JSON
      </Action>
      <input
        hidden
        ref={input}
        type="file"
        accept=".json,application/json"
        aria-label="Tệp thí nghiệm"
        onChange={async (e) => {
          const f = e.currentTarget.files?.[0]
          if (!f) return
          e.currentTarget.value = ''
          preview(undefined)
          fail('')
          try {
            if (f.size > maxBytes) fail('Tệp quá lớn. Giới hạn là 128 KB.')
            else preview(parse(await f.text()))
          } catch {
            fail('Tệp không hợp lệ. Hãy chọn tệp JSON đã xuất từ NVDUY LAB.')
          }
          set(true)
        }}
      />
      {open && (
        <Dialog title="Nhập thí nghiệm" close={close}>
          {file ? (
            <>
              <p>{describe(file)}</p>
              <p>Lab sẽ mở cấu hình trong tệp và thay dữ liệu hiện tại của thí nghiệm này.</p>
              <div className="share-foot flex between">
                <Action onClick={close}>Hủy</Action>
                <Action
                  className="run"
                  onClick={() => {
                    close()
                    onApply?.()
                    navigate(routeOf(file) + hashOf(file))
                  }}
                >
                  Mở thí nghiệm
                </Action>
              </div>
            </>
          ) : (
            <>
              <p role="alert">{error}</p>
              <Action onClick={choose} icon="upload">
                Chọn tệp khác
              </Action>
            </>
          )}
        </Dialog>
      )}
    </>
  )
}

function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  const url = URL.createObjectURL(blob)
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}
interface Props {
  source: Parameters<typeof capture>[0]
  player: Playback
  options?: Parameters<typeof capture>[3]
}
export function Share({ source, player, options }: Props) {
  const [snap, show] = useState<Snapshot>()
  const close = () => show(undefined)
  const [notice, say] = useState('')
  const [busy, wait] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const button = useRef<HTMLDivElement>(null)
  const url = snap
    ? location.origin + import.meta.env.BASE_URL + routeOf(snap).slice(1) + hashOf(snap)
    : ''
  const name = 'nvduy-lab-' + (snap?.mode === 'compare' ? 'so-sanh' : snap?.picks[0])
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      say('Đã sao chép liên kết.')
    } catch {
      field.current?.focus()
      field.current?.select()
      say('Hãy sao chép liên kết đang được chọn.')
    }
  }
  async function png() {
    const root = button.current?.closest<HTMLElement>('.stage')
    if (!root || !snap) return
    wait(true)
    say('')
    try {
      const { draw } = await import('./image')
      download(await draw(root, snap, 'type' in source ? source : undefined), name + '.png')
      say('Đã tạo ảnh PNG.')
    } catch {
      say('Chưa tạo được ảnh. Hãy thử lại khi biểu đồ đã hiển thị.')
    } finally {
      wait(false)
    }
  }
  return (
    <div className="sharing" ref={button}>
      <Action
        className="share-action"
        icon="share"
        aria-label="Chia sẻ"
        title="Chia sẻ"
        onClick={() => {
          player.controls.pause()
          say('')
          show(capture(source, player.controls.clock.frame(), player.speed, options))
        }}
      >
        <span>Chia sẻ</span>
      </Action>
      {snap && (
        <Dialog title="Chia sẻ thí nghiệm" close={close}>
          <p>{describe(snap)}</p>
          <div className="copy-url flex">
            <input
              ref={field}
              value={url}
              onFocus={(e) => e.target.select()}
              readOnly
              aria-label="Liên kết thí nghiệm"
            />
            <Action className="run" icon="copy" onClick={copy}>
              Sao chép
            </Action>
          </div>
          <p className="share-hint">
            {['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
              ? 'Liên kết localhost chỉ mở trên máy có Lab tại cùng địa chỉ. Để gửi sang máy khác, hãy dùng JSON.'
              : 'Liên kết chứa dữ liệu đầu vào, tham số và bước đang xem. Người có liên kết có thể xem dữ liệu này.'}
          </p>
          <div className="share-files flex">
            <Action icon="image" onClick={png} disabled={busy}>
              {busy ? 'Đang vẽ…' : 'Xuất PNG'}
            </Action>
            <Action
              icon="download"
              onClick={() =>
                download(
                  new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' }),
                  name + '.json',
                )
              }
            >
              Xuất JSON
            </Action>
            <ImportFile onApply={close} />
          </div>
          <div className="share-status" role="status">
            {notice}
          </div>
        </Dialog>
      )}
    </div>
  )
}
