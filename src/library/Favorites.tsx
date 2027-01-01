import { useSyncExternalStore } from 'react'
import { algorithms, lookup, type AlgorithmId } from './catalog'
import { Icon } from '../ui/Controls'
const key = 'nvduy-lab.favorites'
function read(): AlgorithmId[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(value)
      ? algorithms.map((x) => x.id).filter((id) => value.includes(id))
      : []
  } catch {
    return []
  }
}
let selected = read(),
  temporary = false
const listeners = new Set<() => void>()
function publish() {
  listeners.forEach((fn) => fn())
}
function refresh(e: StorageEvent) {
  if (!e.key || e.key === key) {
    selected = read()
    temporary = false
    publish()
  }
}
function subscribe(fn: () => void) {
  if (!listeners.size) window.addEventListener('storage', refresh)
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
    if (!listeners.size) window.removeEventListener('storage', refresh)
  }
}
export function useFavorites() {
  return useSyncExternalStore(subscribe, () => selected)
}
export function Bookmark({ id }: { id: AlgorithmId }) {
  const saved = useFavorites().includes(id)
  const label = (saved ? 'Bỏ lưu ' : 'Lưu ') + lookup(id).name
  return (
    <button
      type="button"
      className="btn icon bookmark"
      aria-label={label}
      title={label}
      aria-pressed={saved}
      onClick={() => {
        selected = saved ? selected.filter((v) => v !== id) : [...selected, id]
        try {
          localStorage.setItem(key, JSON.stringify(selected))
          temporary = false
        } catch {
          temporary = true
        }
        publish()
      }}
    >
      <Icon name="bookmark" />
    </button>
  )
}
export function TemporaryNote() {
  useFavorites()
  return temporary ? (
    <p role="status" className="save-note">
      Trình duyệt đã chặn lưu trữ. Mục yêu thích chỉ còn trong phiên này.
    </p>
  ) : null
}
