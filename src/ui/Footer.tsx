import { Link } from 'react-router-dom'
import { libraryPath } from '../library/catalog'
import { reveal } from '../motion'
import { Icon } from './Controls'

const inside = [
  [libraryPath, 'Thư viện thuật toán'],
  ['/so-sanh', 'Bảng so sánh'],
  ['/huong-dan', 'Cách sử dụng'],
  ['/gioi-thieu', 'Về dự án'],
]
const outside = [
  ['https://nvduy.42web.io/blog', 'Sổ tay'],
  ['https://nvduy.42web.io/du-an', 'Dự án'],
  ['https://vuduy67ai.github.io/ban-tin-ai/', 'Bản tin AI'],
  ['https://github.com/vuduy67ai/nvduy-lab', 'Mã nguồn'],
]
export function Footer() {
  return (
    <footer>
      <div className="foot-main">
        <div className="foot-invite">
          <h2 className="ruled" ref={reveal}>
            Xem dự án
            <br />
            khác của mình.
          </h2>
          <p>
            Ngoài phòng thí nghiệm này, mình có trang portfolio, một bản tin AI và sổ tay ghi lại
            những gì đang học.
          </p>
          <a className="btn pill" href="https://nvduy.42web.io/">
            Xem portfolio <Icon name="external" />
          </a>
        </div>
        <nav className="foot-links" aria-label="Điều hướng cuối trang">
          <div>
            <h3>Phòng thí nghiệm</h3>
            {inside.map(([to, name]) => (
              <Link key={to} to={to}>
                {name}
              </Link>
            ))}
          </div>
          <div>
            <h3>Trang khác của mình</h3>
            {outside.map(([href, name]) => (
              <a key={href} href={href}>
                {name}
              </a>
            ))}
          </div>
        </nav>
        <p className="foot-name" aria-hidden="true" ref={reveal}>
          <span>nvduy.</span>
        </p>
      </div>
      <div className="foot-end">
        <small>© {new Date().getFullYear()} Nguyễn Vũ Duy · Phòng thí nghiệm thuật toán</small>
        <button
          type="button"
          className="to-top flex"
          onClick={() => {
            window.scrollTo({ top: 0 })
            document
              .querySelector<HTMLAnchorElement>('header .brand')
              ?.focus({ preventScroll: true })
          }}
        >
          Lên đầu trang <Icon name="up" />
        </button>
      </div>
    </footer>
  )
}
