import { makeClock } from './clock'

export const speeds = [0.25, 0.5, 1, 1.5, 2, 3]
export interface PlaybackOptions {
  last: number
  duration: number
  continuous?: boolean
  initial?: number
  speed?: number
}

// Tính vị trí theo thời gian mô phỏng. Vị trí lẻ được giữ cả khi tạm dừng
// hoặc đổi tốc độ giữa hai bước của một thuật toán rời rạc.
export function createPlayback({
  last,
  duration,
  continuous = false,
  initial = 0,
  speed = 1,
}: PlaybackOptions) {
  let position = initial
  let started = 0
  let running = false
  let fresh = initial > 0
  let pending: number | undefined
  const clock = makeClock(initial)
  const listeners = new Set<() => void>()
  const snapshot = () => ({ time: clock.phase(), speed, running, fresh, atStart: position === 0 })
  let state = snapshot()

  function publish() {
    clock.move(continuous ? position : Math.floor(position))
    if (
      state.time === clock.phase() &&
      state.running === running &&
      state.speed === speed &&
      state.fresh === fresh &&
      state.atStart === (position === 0)
    )
      return
    state = snapshot()
    listeners.forEach((listener) => listener())
  }
  function cancel() {
    if (pending === undefined) return
    if (continuous) cancelAnimationFrame(pending)
    else window.clearTimeout(pending)
    pending = undefined
  }
  function advance() {
    if (!running) return
    const now = performance.now()
    position = Math.min(last, position + ((now - started) * speed) / duration)
    started = now
    if (position === last) running = false
  }
  function schedule() {
    if (!running) return
    if (continuous) pending = requestAnimationFrame(tick)
    else
      pending = window.setTimeout(
        tick,
        Math.ceil(((Math.floor(position) + 1 - position) * duration) / speed),
      )
  }
  function tick() {
    pending = undefined
    if (!running) return
    advance()
    publish()
    schedule()
  }
  function pause() {
    cancel()
    advance()
    running = false
    publish()
  }
  function toggle() {
    if (running) {
      pause()
      return
    }
    if (fresh || position === last) position = 0
    fresh = false
    started = performance.now()
    running = true
    publish()
    schedule()
  }
  function seek(value: number) {
    if (!Number.isFinite(value)) return
    cancel()
    running = fresh = false
    position = Math.max(0, Math.min(last, continuous ? value : Math.round(value)))
    publish()
  }
  function setSpeed(value: number) {
    if (value === speed || !speeds.includes(value)) return
    cancel()
    advance()
    speed = value
    publish()
    schedule()
  }
  return {
    last,
    clock,
    pause,
    toggle,
    seek,
    setSpeed,
    reset: () => seek(0),
    next: () => seek(Math.floor(clock.frame()) + 1),
    previous: () => seek(Math.ceil(clock.frame()) - 1),
    snapshot: () => state,
    subscribe(fn: () => void) {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
  }
}
