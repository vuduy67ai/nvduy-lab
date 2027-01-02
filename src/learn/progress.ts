import { algorithms, type AlgorithmId } from '../library/catalog'
import { stored } from '../ui/stored'

// [số câu đúng, số câu đã trả lời] của từng thuật toán.
export type Tally = readonly [number, number]
export type Progress = Partial<Record<AlgorithmId, Tally>>
export function parseProgress(raw: unknown): Progress {
  const result: Progress = {}
  if (!raw || typeof raw !== 'object') return result
  for (const { id } of algorithms) {
    const entry: unknown = Object.hasOwn(raw, id) ? (raw as Record<string, unknown>)[id] : null
    if (!Array.isArray(entry) || entry.length !== 2) continue
    const [right, total] = entry
    if (Number.isInteger(right) && Number.isInteger(total) && right >= 0 && right <= total && total)
      result[id] = [right, total]
  }
  return result
}
export const total = (p: Progress): Tally =>
  Object.values(p).reduce<Tally>((sum, t) => [sum[0] + t[0], sum[1] + t[1]], [0, 0])

const store = stored<Progress>('nvduy-lab.progress', parseProgress)
export const useProgress = store.use
export const clearProgress = () => store.set({})
// Chỉ tính lần trả lời đầu tiên của mỗi bước, nên tua lại để chọn đáp án khác không đổi điểm.
const answered = new WeakMap<object, Set<number>>()
export function record(id: AlgorithmId, frames: object, step: number, correct: boolean) {
  const seen = answered.get(frames) ?? new Set()
  if (seen.has(step)) return
  answered.set(frames, seen.add(step))
  const now = store.get()
  const [right, count] = now[id] ?? [0, 0]
  store.set({ ...now, [id]: [right + Number(correct), count + 1] })
}
