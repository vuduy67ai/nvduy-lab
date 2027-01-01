import type { ButtonHTMLAttributes, ReactNode } from 'react'
const paths = {
  bookmark: 'M6 3h12v18l-6-4-6 4Z',
  share: 'M12 15V2l-4 4m4-4 4 4M5 11H3v10h18V11h-2',
  upload: 'M3 16v5h18v-5M12 16V3m-5 5 5-5 5 5',
  image: 'M3 4h18v16H3ZM3 17l6-6 5 5 3-3 4 4M16 8a1 1 0 1 0 .01 0',
  download: 'M3 16v5h18v-5M12 3v13m-5-5 5 5 5-5',
  external: 'M5 19 19 5M6 5h13v13',
  book: 'M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14',
  add: 'M5 12H19M12 5V19',
  last: 'M20 5v14M5 5v14l11-7Z',
  compare: 'M3 7h17l-4-4m4 4-4 4M21 17H4l4-4m-4 4 4 4',
  expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
  shrink: 'M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5',
  seed: 'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3M7.5 7.5h1v1h-1zm4 4h1v1h-1zm4 4h1v1h-1z',
  copy: 'M8 8h12v13H8zM4 16H3V3h12v1',
  check: 'M4 13l5 5L20 6',
  search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15.5 15.5l5 5',
  play: 'M6 3L21 12 6 21Z',
  pause: 'M5 3h5v18H5zM14 3h5v18h-5z',
  shuffle:
    'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-2 4-3.5M14 9c1-1.5 2-3 4-3h3m-3-3 3 3-3 3',
  sun: 'M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  moon: 'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  prev: 'M5 5v14m14-14L9 12l10 7Z',
  next: 'M19 5v14M5 5l10 7-10 7Z',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  up: 'M12 20V4M5 11l7-7 7 7',
  menu: 'M3 8h18M3 16h18',
  close: 'M5 5l14 14M19 5L5 19',
  edit: 'M4 20l1-5L17 3l4 4L9 19l-5 1M14 6l4 4',
  down: 'M6 9l6 6 6-6',
}
type Name = keyof typeof paths
export function Icon({ name }: { name: Name }) {
  const solid = name === 'play' || name === 'pause'
  return (
    <svg
      className="glyph"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      fill={solid ? 'currentColor' : 'none'}
      stroke={solid ? 'none' : 'currentColor'}
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}
type Props = ButtonHTMLAttributes<HTMLButtonElement>
export function Action({
  icon,
  children,
  className = '',
  ...rest
}: Props & { icon?: Name; children: ReactNode }) {
  return (
    <button type="button" className={'btn ' + className} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  )
}
export function Tool({
  name,
  label,
  className = '',
  ...rest
}: Props & { name: Name; label: string }) {
  return (
    <button type="button" aria-label={label} className={'btn icon ' + className} {...rest}>
      <Icon name={name} />
      <span className="tip" aria-hidden="true">
        {label}
      </span>
    </button>
  )
}
