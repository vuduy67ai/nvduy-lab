import { useSyncExternalStore } from 'react'

// Một giá trị nhỏ lưu trên máy, đồng bộ giữa các thẻ đang mở.
// parse phải tự bỏ phần dữ liệu lạ, vì người dùng có thể sửa localStorage.
export function stored<T>(key: string, parse: (raw: unknown) => T) {
  function read() {
    try {
      return parse(JSON.parse(localStorage.getItem(key) ?? 'null'))
    } catch {
      return parse(null)
    }
  }
  let value = read(),
    temporary = false
  const listeners = new Set<() => void>()
  const publish = () => listeners.forEach((fn) => fn())
  function refresh(e: StorageEvent) {
    if (e.key && e.key !== key) return
    value = read()
    temporary = false
    publish()
  }
  function subscribe(fn: () => void) {
    if (!listeners.size) window.addEventListener('storage', refresh)
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
      if (!listeners.size) window.removeEventListener('storage', refresh)
    }
  }
  return {
    get: () => value,
    set(next: T) {
      value = next
      try {
        localStorage.setItem(key, JSON.stringify(next))
        temporary = false
      } catch {
        temporary = true
      }
      publish()
    },
    use: () => useSyncExternalStore(subscribe, () => value),
    useTemporary: () => useSyncExternalStore(subscribe, () => temporary),
  }
}
