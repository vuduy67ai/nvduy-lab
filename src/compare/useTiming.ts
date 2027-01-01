import { useState, useEffect } from 'react'
import type { Job } from './study'
export function useTiming(jobs: Job[]) {
  const [attempt, retry] = useState(0)
  const [result, save] = useState<{ jobs: Job[]; attempt: number; values: (number | null)[] }>()
  useEffect(() => {
    let worker: Worker | undefined
    let closed = false
    function finish(values: (number | null)[]) {
      if (!closed) save({ jobs, attempt, values })
      worker?.terminate()
    }
    const failed = () => finish(jobs.map(() => null))
    // Đợi thao tác chỉnh dữ liệu kết thúc để không tạo worker cho từng phím gõ.
    const timer = window.setTimeout(() => {
      try {
        worker = new Worker(new URL('./timer.worker.ts', import.meta.url), { type: 'module' })
        worker.onmessage = (e: MessageEvent<{ micros: number | null }[]>) =>
          finish(e.data.map((x) => x.micros))
        worker.onerror = failed
        worker.postMessage(jobs)
      } catch {
        failed()
      }
    }, 160)
    return () => {
      closed = true
      window.clearTimeout(timer)
      worker?.terminate()
    }
  }, [jobs, attempt])
  return {
    times: result?.jobs === jobs && result.attempt === attempt ? result.values : null,
    remeasure: () => retry((i) => i + 1),
  }
}
