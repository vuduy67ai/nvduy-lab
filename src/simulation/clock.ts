// Biểu đồ cần từng khung hình. Nội dung và nút chỉ cần biết đang ở
// mốc nguyên (đã trộn xong) hay ở giữa hai mốc (đang trộn).
export function makeClock(initial: number) {
  let time = initial
  const listeners = new Set<() => void>()
  return {
    frame: () => time,
    phase: () => (Number.isInteger(time) ? time : Math.floor(time) + 0.5),
    move(position: number) {
      if (position === time) return
      time = position
      listeners.forEach((listener) => listener())
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
export type Clock = ReturnType<typeof makeClock>
