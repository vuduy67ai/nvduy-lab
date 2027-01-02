import { algorithms } from './library/catalog'

interface Metadata {
  title: string
  description: string
}
export const pages = new Map<string, Metadata>([
  [
    '/',
    {
      title: 'Phòng thí nghiệm thuật toán',
      description:
        'Khám phá 17 thuật toán sắp xếp, tìm kiếm, đồ thị và học máy. Thay đổi dữ liệu, xem mã nguồn và tua lại từng bước mô phỏng.',
    },
  ],
  [
    '/thu-vien',
    {
      title: 'Thư viện thuật toán',
      description:
        'Tìm và lưu thuật toán theo chủ đề hoặc độ khó. Xem độ phức tạp và thử mô phỏng trên dữ liệu của bạn.',
    },
  ],
  [
    '/so-sanh',
    {
      title: 'So sánh thuật toán',
      description:
        'Chạy song song từ 2 đến 4 mô phỏng trên cùng dữ liệu. Đối chiếu kết quả, số bước và thời gian tính.',
    },
  ],
  [
    '/huong-dan',
    {
      title: 'Hướng dẫn',
      description:
        'Cách nhập dữ liệu, điều khiển mô phỏng, đọc biểu đồ, so sánh kết quả và chia sẻ thí nghiệm trong NVDUY LAB.',
    },
  ],
  [
    '/gioi-thieu',
    {
      title: 'Giới thiệu',
      description:
        'Tìm hiểu cách Nguyễn Vũ Duy xây dựng NVDUY LAB để học thuật toán bằng việc thử nghiệm và quan sát.',
    },
  ],
  ...algorithms.map(
    (a) =>
      [
        a.path,
        {
          title: a.name,
          description:
            a.label + '. ' + a.description + ' Chạy thử và xem từng bước trên NVDUY LAB.',
        },
      ] as const,
  ),
])
export function updateMetadata(pathname: string) {
  const path = pathname.replace(/\/$/, '').toLowerCase() || '/'
  const meta = pages.get(path)
  const description =
    meta?.description ??
    'Trang này không tồn tại. Tìm bài thực nghiệm trong thư viện thuật toán của NVDUY LAB.'
  document.title = (meta?.title ?? 'Không tìm thấy trang') + ' · NVDUY LAB'
  document.querySelector('meta[name=description]')?.setAttribute('content', description)
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', document.title)
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', description)
  document
    .querySelector('meta[name=robots]')
    ?.setAttribute('content', meta ? 'index,follow' : 'noindex')
  const canonical = document.querySelector<HTMLLinkElement>('link[rel=canonical]')
  if (canonical) {
    const base = import.meta.env.BASE_URL.slice(0, -1)
    const url = new URL(base + (meta ? path : '/'), canonical.href).href
    canonical.href = url
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', url)
  }
}
