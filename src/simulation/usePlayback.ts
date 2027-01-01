import { useMemo, useLayoutEffect, useSyncExternalStore, useRef } from 'react'
import { createPlayback } from './player'

export interface Counts {
  comparisons: number
  swaps?: number
  writes: number
}

export function usePlayback<T>(frames: T[], duration: number, continuous = false, initial = 0) {
  const rate = useRef(1)
  const controls = useMemo(
    () =>
      createPlayback({
        duration,
        continuous,
        initial,
        speed: rate.current,
        last: frames.length - 1,
      }),
    [frames, duration, continuous, initial],
  )
  const { time, speed, running, fresh, atStart } = useSyncExternalStore(
    controls.subscribe,
    controls.snapshot,
  )
  useLayoutEffect(() => {
    function hidden() {
      if (document.hidden) controls.pause()
    }
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('pagehide', controls.pause)
    return () => {
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('pagehide', controls.pause)
      controls.pause()
    }
  }, [controls])
  const index = Math.floor(time)
  const frame = frames[index]
  const label = running
    ? 'Tạm dừng'
    : fresh
      ? 'Chạy thử'
      : time === controls.last
        ? 'Chạy lại'
        : atStart
          ? 'Chạy thử'
          : 'Tiếp tục'
  return {
    controls,
    time,
    index,
    speed,
    running,
    label,
    frame,
    setSpeed: (value: number) => {
      controls.setSpeed(value)
      rate.current = controls.snapshot().speed
    },
  }
}
export type Playback = ReturnType<typeof usePlayback>
