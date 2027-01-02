import { algorithms, lookup, type AlgorithmId } from './catalog'
import { Icon } from '../ui/Controls'
import { stored } from '../ui/stored'

const favorites = stored<AlgorithmId[]>('nvduy-lab.favorites', (raw) =>
  Array.isArray(raw) ? algorithms.map((x) => x.id).filter((id) => raw.includes(id)) : [],
)
export const useFavorites = favorites.use
export function Bookmark({ id }: { id: AlgorithmId }) {
  const selected = useFavorites()
  const saved = selected.includes(id)
  const label = (saved ? 'Bỏ lưu ' : 'Lưu ') + lookup(id).name
  return (
    <button
      type="button"
      className="btn icon bookmark"
      aria-label={label}
      title={label}
      aria-pressed={saved}
      onClick={() => favorites.set(saved ? selected.filter((v) => v !== id) : [...selected, id])}
    >
      <Icon name="bookmark" />
    </button>
  )
}
export function TemporaryNote() {
  return favorites.useTemporary() ? (
    <p role="status" className="save-note">
      Trình duyệt đã chặn lưu trữ. Mục yêu thích chỉ còn trong phiên này.
    </p>
  ) : null
}
