import type { Input } from '../inspect/model'
import { lookup } from '../library/catalog'
import type { Snapshot } from './format'
type Pen = CanvasRenderingContext2D
function theme(name: string) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue('--' + name)
    .trim()
}
const words = (node: Element | null) => node?.textContent?.trim().replace(/\s+/g, ' ') ?? ''
function text(
  p: Pen,
  s: string,
  x: number,
  y: number,
  px: number,
  color: string,
  width: number,
  mono = false,
) {
  p.fillStyle = color
  p.font =
    (mono ? '500 ' : '560 ') +
    px +
    'px ' +
    (mono ? '"Geist Mono",monospace' : 'Geist,Arial,sans-serif')
  p.fillText(s, x, y, width)
}
// Biểu đồ SVG của Lab chỉ gồm hình học và văn bản cục bộ. Ghi các thuộc tính
// đã tính để giữ bảng màu, đường đi, vùng cắt và lớp mật độ khi tách khỏi trang.
async function svgImage(svg: SVGSVGElement) {
  const copy = svg.cloneNode(true) as SVGSVGElement
  const props = [
    'color',
    'fill',
    'fill-opacity',
    'stroke',
    'stroke-opacity',
    'stroke-width',
    'stroke-dasharray',
    'stroke-dashoffset',
    'stroke-linecap',
    'stroke-linejoin',
    'opacity',
    'font-size',
    'font-weight',
    'text-anchor',
    'visibility',
    'display',
    'stop-color',
    'stop-opacity',
    'clip-path',
    'paint-order',
    'dominant-baseline',
  ]
  const originals = [svg, ...svg.querySelectorAll('*')]
  ;[copy, ...copy.querySelectorAll('*')].forEach((el, i) => {
    const style = getComputedStyle(originals[i])
    // Giữ tọa độ đích của tâm cụm ngay cả khi giao diện đang chuyển động.
    const transform = el instanceof SVGElement ? el.style.transform : ''
    el.removeAttribute('style')
    if (transform && el instanceof SVGElement) el.style.transform = transform
    for (const prop of props) {
      const v = style
        .getPropertyValue(prop)
        .replace(/url\(["']?[^#)]*#([^)"']+)["']?\)/g, 'url(#$1)')
      if (v && v !== getComputedDefault(prop)) el.setAttribute(prop, v)
      else el.removeAttribute(prop)
    }
    if (el.tagName === 'text') el.setAttribute('font-family', 'Arial,sans-serif')
  })
  const { width, height } = svg.viewBox.baseVal
  copy.setAttribute('width', String(width * 3))
  copy.setAttribute('height', String(height * 3))
  const str = new XMLSerializer().serializeToString(copy)
  const img = new Image()
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(str)
  await img.decode()
  return img
}
function getComputedDefault(prop: string) {
  if (
    prop === 'opacity' ||
    prop === 'fill-opacity' ||
    prop === 'stroke-opacity' ||
    prop === 'stop-opacity'
  )
    return '1'
  if (prop === 'visibility') return 'visible'
  if (prop === 'display') return 'inline'
  if (prop === 'clip-path') return 'none'
  return ''
}
function bars(p: Pen, plot: Element, x: number, y: number, w: number, h: number) {
  const values = Array.from(plot.querySelectorAll(':scope>.vector .cell'))
  const sticks = Array.from(plot.querySelectorAll<HTMLElement>('.column'))
  const dest = plot.querySelector('.destination')
  const max = Math.max(...values.map((c) => Number(words(c.querySelector('.element'))) || 0), 1)
  const slot = w / values.length,
    base = y + h - (dest ? 140 : 92)
  p.textAlign = 'center'
  values.forEach((cell, i) => {
    const mid = x + slot * (i + 0.5)
    const value = words(cell.querySelector('.element'))
    const color =
      (
        {
          green: theme('accent'),
          red: theme('guide'),
          gold: theme('focus'),
          blue: theme('data'),
          outside: theme('line'),
        } as Record<string, string>
      )[cell.getAttribute('data-tone') ?? ''] ?? theme('data')
    const stick = sticks.find(
      (col) => Math.round(parseFloat(col.style.transform.slice(11)) / 100) === i,
    )
    const size = 14 + ((Number(value) || 0) / max) * (base - y - 94)
    if (stick?.dataset.held !== 'true') {
      const gradient = p.createLinearGradient(0, base - size, 0, base)
      gradient.addColorStop(0, color)
      gradient.addColorStop(1, theme('paper'))
      p.fillStyle = gradient
      p.globalAlpha = 0.74
      p.fillRect(mid - slot * 0.29, base - size, slot * 0.58, size)
      p.globalAlpha = 1
      p.fillStyle = color
      p.fillRect(mid - slot * 0.29, base - size, slot * 0.58, 4)
    }
    const marks = stick
      ? Array.from(stick.querySelectorAll('.pointers span')).map(words).join(' ')
      : ''
    text(p, marks, mid, base - size - 14, 22, color, slot - 4, true)
    text(p, value, mid, base + 39, 29, theme('ink'), slot - 6, true)
    text(p, String(i), mid, base + 72, 19, theme('secondary'), slot - 6, true)
  })
  p.textAlign = 'left'
  p.fillStyle = theme('line')
  p.fillRect(x, base, w, 2)
  if (dest)
    text(
      p,
      'Đích   ' + Array.from(dest.querySelectorAll('.element')).map(words).join('  '),
      x,
      base + 121,
      24,
      theme('accent'),
      w,
      true,
    )
}
function measurements(input: Input, index: number) {
  const f = input.type === 'grid' ? input.trace.frames[index] : input.frames[index]
  if (!f) return ''
  const summary = (...items: string[]) => items.join('   ·   ')
  if ('writes' in f)
    return summary(
      'So sánh ' + f.comparisons,
      ...('swaps' in f ? ['Đổi chỗ ' + f.swaps] : []),
      'Ghi ' + f.writes,
    )
  if ('cell' in f)
    return summary(
      'Đã duyệt ' + f.count,
      'Độ dài ' + (f.length ?? '–'),
      'Chi phí ' + (f.cost ?? '–'),
    )
  if (f.kind === 'neighbors')
    return summary(
      'Phiếu A ' + f.a,
      'Phiếu B ' + f.b,
      ...(f.decision === null ? [] : ['Lớp ' + (f.decision ? 'B' : 'A')]),
    )
  const lossName =
    f.kind === 'cluster'
      ? input.type === 'model' && input.settings.median
        ? 'L1'
        : 'SSE'
      : f.kind === 'curve'
        ? 'J(w)'
        : f.kind === 'line'
          ? 'MSE'
          : 'Log loss'
  return summary(
    'Vòng ' + f.iteration,
    lossName + ' ' + String(+f.loss.toFixed(5)).replace('.', ','),
  )
}
export async function draw(root: HTMLElement, s: Snapshot, input?: Input): Promise<Blob> {
  await document.fonts.ready
  const comp = s.mode === 'compare'
  const lanes = Array.from(root.querySelectorAll(comp ? '.cmp-lane' : '.workspace .board'))
  if (!lanes.length) throw Error()
  const cols = comp ? 2 : 1,
    rows = Math.ceil(lanes.length / cols),
    w = comp ? 1120 : 1440,
    h = comp ? 782 : 945
  const canvas = document.createElement('canvas')
  canvas.width = cols * w
  canvas.height = rows * h + 132
  try {
    const ctx = canvas.getContext('2d')!
    const paper = theme('paper'),
      ink = theme('ink'),
      line = theme('line'),
      accent = theme('accent'),
      muted = theme('secondary')
    ctx.fillStyle = paper
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    text(ctx, 'nvduy.lab', 54, 70, 40, accent, 240)
    text(ctx, comp ? 'So sánh thuật toán' : 'Thí nghiệm thuật toán', 278, 69, 28, ink, 700)
    ctx.textAlign = 'right'
    text(
      ctx,
      (s.detail === false ? 'Lượt ' : 'Bước ') +
        String(Number(s.step.toFixed(2))).replace('.', ',') +
        '   /   ' +
        s.speed +
        '×',
      canvas.width - 54,
      68,
      25,
      muted,
      340,
      true,
    )
    ctx.textAlign = 'left'
    ctx.fillStyle = line
    ctx.fillRect(54, 108, canvas.width - 108, 2)
    for (let i = 0; i < lanes.length; i++) {
      const lane = lanes[i]
      const x = (i % cols) * w + 54,
        y = 132 + Math.floor(i / cols) * h,
        width = w - 108
      const name = comp
        ? words(lane.querySelector('h2'))
        : s.settings?.median
          ? 'K-Medians'
          : lookup(s.picks[0]).name
      const title = comp && s.rates ? lookup(s.picks[0]).name + ' · ' + name : name
      const tone = comp ? getComputedStyle(lane).getPropertyValue('--tone').trim() : accent
      const subtitle = comp ? words(lane.querySelector('.cmp-detail b')) : lookup(s.picks[0]).label
      text(ctx, title, x, y + 45, 42, ink, width * 0.65)
      ctx.textAlign = 'right'
      text(ctx, subtitle, x + width, y + 42, 25, tone, width * 0.34)
      ctx.textAlign = 'left'
      const top = y + 84,
        height = h - 235
      const plot = lane.querySelector('.plot')
      const svg = lane.querySelector<SVGSVGElement>('.route-grid,.ml-plane,[role=slider] svg')
      if (plot) bars(ctx, plot, x, top, width, height)
      else if (svg) {
        const img = await svgImage(svg)
        const grid = svg.classList.contains('route-grid')
        const scale = Math.min(
          (width - (grid ? 64 : 0)) / img.width,
          (height - (grid ? 50 : 0)) / img.height,
        )
        const dw = img.width * scale,
          dh = img.height * scale
        const left = x + (width - dw) / 2,
          above = top + (height - dh) / 2 + (grid ? 12 : 0)
        ctx.drawImage(img, left, above, dw, dh)
        if (grid) {
          ctx.textAlign = 'center'
          for (let c = 0; c < 17; c++)
            text(
              ctx,
              String.fromCharCode(65 + c),
              left + (dw * (c + 0.5)) / 17,
              above - 12,
              18,
              muted,
              30,
              true,
            )
          for (let r = 0; r < 9; r++)
            text(
              ctx,
              String(r + 1),
              left - 17,
              above + (dh * (r + 0.5)) / 9 + 6,
              18,
              muted,
              30,
              true,
            )
          ctx.textAlign = 'left'
        }
      } else throw Error('Chưa có biểu đồ')
      const stats = input
        ? measurements(input, Math.floor(s.step))
        : Array.from(lane.querySelectorAll('.cmp-counts dt'))
            .map((dt) => words(dt) + ' ' + words(dt.nextElementSibling))
            .join('   ·   ')
      const caption = lane.querySelector('figcaption')?.cloneNode(true) as HTMLElement | undefined
      caption?.querySelectorAll('.sr').forEach((e) => e.remove())
      const foot = comp ? words(lane.querySelector('.cmp-detail span')) : words(caption ?? null)
      const features = [
        s.goal !== undefined ? 'Tìm ' + s.goal : '',
        s.settings &&
        (s.group === 'cluster' || (s.group === 'binary' && (comp ? i === 0 : s.picks[0] === 'knn')))
          ? 'k = ' + s.settings.k
          : '',
        s.settings &&
        s.group !== 'cluster' &&
        !s.rates &&
        !(s.group === 'binary' && (comp ? i === 0 : s.picks[0] === 'knn'))
          ? 'η = ' + s.settings.rate
          : '',
        stats || (!comp ? words(lane.querySelector('.bar .step')) : ''),
      ].filter(Boolean)
      ctx.fillStyle = line
      ctx.fillRect(x, y + h - 128, width, 2)
      text(ctx, features.join('   ·   '), x, y + h - 77, 26, tone, width, true)
      text(ctx, foot.trim().replace(/\s+/g, ' '), x, y + h - 32, 24, muted, width)
    }
    if (lanes.length === 3) {
      const x = w + 54,
        y = h + 132
      text(ctx, 'Đối chiếu', x, y + 45, 40, ink, w - 108)
      text(
        ctx,
        root.querySelector<HTMLSelectElement>('.cmp-report-heading select')?.selectedOptions[0]
          ?.text ?? '',
        x,
        y + 106,
        27,
        muted,
        w - 108,
      )
      root.querySelectorAll<HTMLElement>('.cmp-bar').forEach((bar, i) => {
        const top = y + 204 + i * 150
        const tone = getComputedStyle(bar).getPropertyValue('--tone').trim()
        text(
          ctx,
          words(bar.querySelector('span')) + '    ' + words(bar.querySelector('b')),
          x,
          top,
          29,
          ink,
          w - 108,
        )
        ctx.fillStyle = line
        ctx.fillRect(x, top + 24, w - 108, 24)
        ctx.fillStyle = tone
        ctx.fillRect(
          x,
          top + 24,
          ((w - 108) * parseFloat(bar.querySelector('i')!.style.width)) / 100,
          24,
        )
      })
    }
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(Error())), 'image/png'),
    )
  } finally {
    canvas.width = canvas.height = 0
  }
}
