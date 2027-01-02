// Hai hiệu ứng dùng chung với nvduy: phần tử hiện dần khi cuộn tới và khung 8 dấu vuông.
const still = matchMedia('(prefers-reduced-motion: reduce)')
let watcher: IntersectionObserver | undefined

// Gắn vào ref. Phần nằm dưới màn hình chờ tới lúc được cuộn tới mới chạy hiệu ứng.
// Dùng thuộc tính data-waiting vì React không ghi đè thuộc tính nó không quản lý.
export function reveal(el: Element | null) {
  if (!el || still.matches) return
  watcher ??= new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting && boundingClientRect.top > 0) {
          target.setAttribute('data-waiting', '')
          continue
        }
        target.removeAttribute('data-waiting')
        watcher!.unobserve(target)
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  )
  const current = watcher
  current.observe(el)
  return () => current.unobserve(el)
}

// Trình duyệt chỉ đổi :hover khi chuột di chuyển. Khi trang cuộn dưới con trỏ đứng yên,
// phải tự xem mục nào đang nằm dưới con trỏ.
export function frameOnHover() {
  const frame = document.createElement('span')
  frame.className = 'hover-frame'
  frame.setAttribute('aria-hidden', 'true')
  for (let i = 0; i < 8; i++) frame.append(document.createElement('i'))
  let mouse: { x: number; y: number } | null = null
  let current: Element | null = null
  let pending = 0
  function check() {
    pending = 0
    const next =
      (mouse && document.elementFromPoint(mouse.x, mouse.y)?.closest('[data-frame]')) || null
    if (next === current && (!next || frame.parentNode === next)) return
    current?.removeAttribute('data-hovered')
    current = next
    if (next) {
      next.setAttribute('data-hovered', '')
      next.append(frame)
    } else frame.remove()
  }
  const schedule = () => {
    pending ||= requestAnimationFrame(check)
  }
  const point = (e: PointerEvent) => {
    mouse = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY }
    schedule()
  }
  const scroll = () => {
    if (mouse) schedule()
  }
  const leave = () => {
    mouse = null
    schedule()
  }
  addEventListener('pointermove', point, { passive: true })
  addEventListener('pointerdown', point, { passive: true })
  addEventListener('scroll', scroll, { passive: true })
  document.documentElement.addEventListener('pointerleave', leave)
  return () => {
    removeEventListener('pointermove', point)
    removeEventListener('pointerdown', point)
    removeEventListener('scroll', scroll)
    document.documentElement.removeEventListener('pointerleave', leave)
    cancelAnimationFrame(pending)
    current?.removeAttribute('data-hovered')
    frame.remove()
  }
}

// Hai ảnh chụp của trang hòa vào nhau khi đổi nền sáng, tối.
export function crossfade(change: () => void) {
  if (still.matches || !document.startViewTransition) {
    change()
    return
  }
  const root = document.documentElement
  root.classList.add('switching-theme')
  document
    .startViewTransition(change)
    .finished.catch(() => undefined)
    .finally(() => root.classList.remove('switching-theme'))
}
