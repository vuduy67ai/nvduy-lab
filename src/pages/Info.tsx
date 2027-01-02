import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { libraryPath } from '../library/catalog'
import { labPath } from '../merge/model'
import { Icon } from '../ui/Controls'

function OpenLab() {
  return (
    <Link className="text-link" to={labPath}>
      Mở Merge Sort <Icon name="arrow" />
    </Link>
  )
}
const links = [
  ['hoc-tap', 'Học và tự kiểm tra'],
  ['chia-se', 'Chia sẻ thí nghiệm'],
  ['so-sanh', 'So sánh thuật toán'],
  ['ma-nguon', 'Mã nguồn và lịch sử'],
  ['du-lieu', 'Dữ liệu và seed'],
  ['bieu-do', 'Biểu đồ cột'],
  ['bo-dem', 'Các bộ đếm'],
  ['tim-kiem', 'Tìm kiếm'],
  ['merge-sort', 'Biểu đồ Merge Sort'],
  ['tron-day', 'Trộn hai dãy'],
  ['hoc-may', 'Học máy'],
  ['tim-duong', 'Tìm đường'],
  ['ban-phim', 'Phím tắt'],
  ['so-luot', 'Số lượt trộn'],
]
function Contents() {
  const { hash } = useLocation()
  const [active, setActive] = useState(links[0][0])
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const sections = links.map(([id]) => document.getElementById(id)!)
    let frame = 0
    function check() {
      frame = 0
      const here = sections
        .filter((s) => s.getBoundingClientRect().top <= Math.min(innerHeight * 0.32, 235))
        .at(-1)
      const last = scrollY + innerHeight >= document.documentElement.scrollHeight - 3
      setActive(last ? links.at(-1)![0] : (here?.id ?? links[0][0]))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check)
    }
    check()
    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', schedule)
    return () => {
      removeEventListener('scroll', schedule)
      removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
    }
  }, [])
  useLayoutEffect(() => {
    if (!hash || !links.some(([id]) => '#' + id === hash)) return
    const frame = requestAnimationFrame(() =>
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'instant' }),
    )
    return () => cancelAnimationFrame(frame)
  }, [hash])
  useLayoutEffect(() => {
    const box = ref.current
    const link = box?.querySelector<HTMLElement>('[aria-current]')
    if (box && link && box.clientHeight) {
      if (link.offsetTop < box.scrollTop) box.scrollTop = link.offsetTop
      else if (link.offsetTop + link.offsetHeight > box.scrollTop + box.clientHeight)
        box.scrollTop = link.offsetTop + link.offsetHeight - box.clientHeight
    }
  }, [active])
  return (
    <div className="guide-toc" role="navigation" aria-label="Mục lục hướng dẫn">
      <div ref={ref}>
        {links.map(([id, title]) => (
          <a key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined}>
            {title}
          </a>
        ))}
      </div>
      <label>
        Mục lục
        <select
          aria-label="Mục lục"
          value={active}
          onChange={(e) => {
            const id = e.target.value
            location.hash = id
            document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
          }}
        >
          {links.map(([id, title]) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
export function Guide() {
  return (
    <article className="wrap reading guide">
      <h1 className="title ruled">Hướng dẫn thực nghiệm</h1>
      <p className="lead">
        Chọn một thuật toán trong thư viện, nhập dãy số, vẽ bản đồ hoặc đặt các điểm dữ liệu rồi
        dùng nút tiến từng bước để kiểm tra dự đoán. Bạn cũng có thể chạy tự động và điều chỉnh tốc
        độ.
      </p>
      <Link className="text-link" to={libraryPath}>
        Mở thư viện <Icon name="arrow" />
      </Link>
      <div className="guide-body">
        <Contents />
        <div className="chapters">
          {' '}
          <section className="row" id="hoc-tap">
            <h2>Học và tự kiểm tra</h2>
            <div>
              <p>
                Chọn <strong>Học tập</strong> để dừng mô phỏng và đoán thao tác tiếp theo. Chọn một
                đáp án, đọc giải thích rồi nhấn <strong>Xem bước này</strong> để đối chiếu với biểu
                đồ. Bên dưới là nguyên lý, công thức, ví dụ và ứng dụng.
              </p>
              <p>
                Nhấn biểu tượng đánh dấu cạnh mỗi thuật toán để lưu trên thiết bị. Trong thư viện,
                chọn <strong>Đã lưu</strong> để lọc danh sách.
              </p>
              <p>
                Số câu đúng của từng thuật toán được lưu trên thiết bị này. Thư viện hiện tổng kết
                và có nút <strong>Xóa kết quả</strong>.
              </p>
              <a
                className="text-link"
                href="https://nvduy.42web.io/blog"
                target="_blank"
                rel="noopener noreferrer"
              >
                Sổ tay NVDUY <Icon name="external" />
              </a>
            </div>
          </section>
          <section className="row" id="chia-se">
            <h2>Chia sẻ thí nghiệm</h2>
            <div>
              <p>
                Nút <strong>Chia sẻ</strong> dừng mô phỏng tại bước đang xem. Sao chép liên kết để
                mở lại cùng dữ liệu và tốc độ, hoặc xuất PNG để minh họa kết quả.
              </p>
              <p>
                Địa chỉ localhost trỏ tới máy của người mở. Khi thử bằng XAMPP trên hai máy, hãy
                chọn <strong>Xuất JSON</strong> rồi dùng <strong>Nhập JSON</strong> trong thư viện
                của máy còn lại.
              </p>
              <p>
                Liên kết và tệp JSON chứa cả dữ liệu đầu vào. Chỉ chia sẻ dữ liệu bạn muốn người
                nhận xem.
              </p>
            </div>
          </section>
          <section className="row" id="so-sanh">
            <h2>So sánh thuật toán</h2>
            <div>
              <p>
                Chọn <strong>So sánh</strong> trong một thí nghiệm để dùng lại dữ liệu đang xem. Mỗi
                nhịp phát đưa từng thuật toán tiến một bước. Thuật toán nào xong trước sẽ giữ kết
                quả để bạn đối chiếu. Khi tìm kiếm, cả hai thuật toán đều dùng dãy tăng dần.
              </p>
              <p>
                Thử bản đồ mẫu với BFS và Dijkstra. Chọn <strong>Xem kết quả</strong> rồi chuyển
                biểu đồ từ <strong>Độ dài</strong> sang <strong>Chi phí</strong>. Đường ít bước nhất
                có thể đi qua các ô đắt hơn.
              </p>
              <p>
                Tốc độ phát chỉ điều chỉnh hoạt ảnh. Trình duyệt đo riêng phần tính toán theo lô rồi
                lấy trung vị của 5 lượt, quy về một lần chạy. Kết quả phụ thuộc vào thiết bị và các
                tác vụ đang chạy. Với dãy ngắn, hãy ưu tiên so sánh số phép toán.
              </p>
              <Link className="text-link" to="/so-sanh?topic=graph">
                So sánh trên bản đồ <Icon name="arrow" />
              </Link>
            </div>
          </section>
          <section className="row" id="ma-nguon">
            <h2>Đọc mã và tua lại</h2>
            <div>
              <p>
                Mở <strong>Mã nguồn</strong> bên cạnh biểu đồ hoặc bên dưới trên điện thoại. Chọn mã
                giả, Python, JavaScript hay C++17. Vệt xanh đánh dấu dòng tương ứng với thao tác
                trên biểu đồ. Một bước có thể gồm nhiều câu lệnh. Các biến vừa đổi so với bước trước
                có màu xanh.
              </p>
              <p>
                Thử Quick Sort rồi nhấn nút tiến đến khi thuật toán chia dãy. Mỗi lần hàm{' '}
                <code>sort_range</code> gọi lại chính nó, ngăn xếp có thêm một dòng. Lời gọi đang xử
                lý nằm ở dưới cùng. Với DFS, bạn cũng có thể theo dõi các lần đi sâu và quay lui.
              </p>
              <p>
                Mở <strong>Lịch sử</strong> để chọn một thao tác hoặc nhập số bước và nhấn Enter.
                Bước 0 là điểm bắt đầu. Mỗi lần đổi dữ liệu, Lab tạo lịch sử mới. Với Merge Sort,
                chọn <strong>Từng bước</strong> để theo dõi từng lần ghi, hoặc{' '}
                <strong>Theo lượt</strong> để xem kết quả sau mỗi lượt trộn.
              </p>
              <p>
                <strong>Sao chép</strong> lấy mã của thuật toán. Với ba ngôn ngữ lập trình, bản sao
                có cả lời gọi và dữ liệu đầu vào hiện tại để bạn chạy trên máy. Mã dùng chỉ số bắt
                đầu từ 0. Ví dụ, trên bản đồ có 17 cột, ô B5 có chỉ số 4 × 17 + 1 = 69.
              </p>
              <Link className="text-link" to="/sorting/quick-sort">
                Thử Quick Sort <Icon name="arrow" />
              </Link>
            </div>
          </section>
          <section className="row" id="du-lieu">
            <h2>Dùng lại cùng một dãy</h2>
            <div>
              <p>
                Trong phần <strong>Dữ liệu</strong>, chọn <strong>Tạo từ seed</strong>. Nhập mã{' '}
                <code>9-42</code> để tạo 9 phần tử từ seed 42. Bạn có thể đổi số phần tử, xem trước
                kết quả rồi chọn <strong>Áp dụng</strong>.
              </p>
              <p>
                Thử chạy Bubble Sort với dãy này, sau đó sao chép mã để dùng trong Insertion Sort.
                So sánh số lần đổi chỗ và số lần so sánh của hai thuật toán. Riêng Binary Search sẽ
                sắp xếp dãy trước khi tìm.
              </p>
            </div>
          </section>
          <section className="row" id="bieu-do">
            <h2>Đọc biểu đồ cột</h2>
            <div>
              <p>
                Hàng ô ngay dưới các cột chứa giá trị của từng phần tử. Hàng dưới cùng là chỉ số,
                bắt đầu từ 0. Chữ trên cột đánh dấu vị trí thuật toán đang xét. Trong Quick Sort,{' '}
                <code>p</code> là chỉ số của chốt và <code>pivot</code> là giá trị tại ô đó.
              </p>
              <p>
                Thử nhập <code>8, 3, 5</code> trong Bubble Sort. Hai chỉ số <code>i</code> và{' '}
                <code>j</code> đánh dấu 8 và 3. Nhấn nút tiến để xem hai số đổi chỗ rồi kéo thanh
                ngang về đầu để xem lại.
              </p>
              <p>
                Để thử một dãy gần có thứ tự, chọn <strong>Nhập dãy</strong> rồi chọn{' '}
                <strong>Gần tăng dần</strong>. Thao tác này sắp xếp dãy và đảo một cặp liền kề có
                giá trị khác nhau, nếu có.
              </p>
            </div>
          </section>
          <section className="row" id="bo-dem">
            <h2>Đọc ba bộ đếm</h2>
            <div>
              <p>
                Mỗi lần đối chiếu hai giá trị hoặc kiểm tra một giá trị với số cần tìm được tính là
                một lần <strong>so sánh</strong>. Mỗi lần <strong>đổi chỗ</strong> hai phần tử gồm
                hai lần <strong>ghi</strong> vào mảng.
              </p>
              <p>
                Thử Insertion Sort với <code>3, 1, 2</code>. Thuật toán giữ riêng số 1, dịch 3 sang
                phải rồi ghi 1 vào chỗ trống. Cột nét đứt đánh dấu số đang giữ. Sau khi chèn tiếp số
                2, tổng cộng có 3 lần so sánh, 4 lần ghi và 0 lần đổi chỗ.
              </p>
            </div>
          </section>
          <section className="row" id="tim-kiem">
            <h2>Tìm một số</h2>
            <div>
              <p>
                Nhập giá trị từ 0 đến 99 vào ô <strong>Số cần tìm</strong>. Linear Search xét lần
                lượt từ trái sang phải. Binary Search tự sắp xếp dãy rồi thu hẹp phạm vi sau mỗi lần
                so sánh. Chỉ số kết quả của Binary Search nằm trong dãy đã sắp xếp.
              </p>
              <p>
                Hãy thử tìm 7 trong dãy <code>1, 3, 5, 7, 9</code> bằng cả hai cách và đối chiếu số
                lần so sánh. Bộ đếm của Binary Search chỉ tính giai đoạn tìm kiếm.
              </p>
            </div>
          </section>
          <section className="row" id="merge-sort">
            <h2>Đọc biểu đồ Merge Sort</h2>
            <div>
              <p>
                Ở chế độ <strong>Theo lượt</strong>, chọn một số bên trái và lần theo đường màu của
                nó đến cột cuối. Kéo ngang rồi thả tay để dừng ở lượt gần nhất. Bộ đếm cập nhật mỗi
                khi hoàn tất một lượt.
              </p>
              <p>
                Chọn <strong>Từng bước</strong> để xem cách trộn hai nhóm. Chỉ số <code>i</code> và{' '}
                <code>j</code> đánh dấu hai số đang xét, còn <code>k</code> là vị trí ghi trong mảng
                đích. Mỗi phần tử được ghi một lần mỗi lượt, kể cả phần tử ở nhóm lẻ cuối dãy.
              </p>
              <p>
                Dùng <strong>Chạy thử</strong> để phát tự động hoặc <strong>Tạm dừng</strong> để xem
                kỹ. Nút mũi tên tròn đưa vạch về đầu và giữ nguyên thứ tự dãy ban đầu.
              </p>
            </div>
          </section>
          <section className="row" id="tron-day">
            <h2>Trộn một dãy ngắn</h2>
            <div>
              <p>
                Trong Merge Sort, chọn <strong>Nhập dãy</strong>, nhập <code>4, 2, 3, 1</code> rồi
                chọn <strong>Áp dụng</strong>. Dùng nút sang lượt tiếp theo để xem hai lần trộn.
              </p>
              <ol className="example">
                <li>
                  <span>Ban đầu</span>
                  <code>[4] [2] [3] [1]</code>
                </li>
                <li>
                  <span>Lượt 1</span>
                  <code>[2 4] [1 3]</code>
                </li>
                <li>
                  <span>Lượt 2</span>
                  <code>[1 2 3 4]</code>
                </li>
              </ol>
              <p>
                Ở lượt 2, ta so sánh 2 với 1, rồi 2 với 3, cuối cùng là 4 với 3. Chỉ còn số 4 nên ta
                đưa thẳng vào cuối dãy. Sau hai lượt có tổng cộng 5 lần so sánh và 8 lần ghi.
              </p>
            </div>
          </section>
          <section className="row" id="hoc-may">
            <h2>Thử nghiệm học máy</h2>
            <div>
              <p>
                Chọn <strong>Thêm điểm</strong> hoặc một lớp rồi chạm vào khoảng trống trên biểu đồ.
                Kéo điểm để đổi vị trí hoặc chọn <strong>Xóa</strong> rồi chạm vào điểm muốn bỏ. Khi
                chọn biểu đồ bằng bàn phím, dùng các phím mũi tên để di chuyển và Enter để áp dụng
                công cụ. Chọn <strong>Mẫu gốc</strong> để đặt lại cả dữ liệu và tham số.
              </p>
              <p>
                Trong <strong>K-Means</strong>, chọn số cụm rồi nhấn <strong>Tạo mẫu</strong>. Các
                điểm đầu tiên làm tâm ban đầu. Bấm tiến hai bước để lần lượt xem cách gán điểm và
                dời tâm. SSE là tổng bình phương khoảng cách từ mỗi điểm đến tâm cụm của nó. Chuyển
                sang <strong>K-Medians</strong> để dùng trung vị theo từng trục và tổng khoảng cách
                Manhattan.
              </p>
              <p>
                <strong>KNN</strong> và <strong>hồi quy logistic</strong> dùng chung các điểm và dấu
                hỏi khi bạn chuyển qua lại giữa hai mô phỏng. Thử mẫu gốc với mã seed 42 và kéo
                thanh tua đến cuối. KNN chọn lớp A với 3 trong 5 phiếu. Sau 60 vòng, hồi quy
                logistic ước tính xác suất thuộc lớp B là 74,8%. Kéo dấu hỏi để so sánh dự đoán ở vị
                trí khác.
              </p>
              <p>
                Với <strong>hồi quy tuyến tính</strong>, các đoạn thẳng đứng biểu diễn sai số. Hãy
                kéo một điểm ra xa đường thẳng rồi chạy lại để xem sai số bình phương trung bình
                (MSE) thay đổi thế nào. Hồi quy logistic dùng log loss để đo mức sai lệch của xác
                suất dự đoán. Số dự đoán đúng được tính trên chính tập huấn luyện.
              </p>
              <p>
                <strong>Mạng nơ-ron</strong> mở đầu bằng mẫu Vòng tròn, nơi một đường thẳng không
                tách nổi hai lớp. Đặt <strong>Số nơ-ron ẩn</strong> bằng 1 rồi chạy, sau đó tăng lên
                4 để thấy ranh giới uốn thành vòng kín. Mỗi đường nét đứt có số là một nơ-ron, khớp
                với nút cùng số trong sơ đồ <strong>Bên trong mạng</strong>.
              </p>
              <p>
                Với ba thuật toán phân lớp, bạn có thể <strong>giữ lại 1/3 số điểm</strong> để kiểm
                tra. Các điểm này chỉ có viền và không tham gia học.{' '}
                <strong>Ma trận nhầm lẫn</strong> đếm số lần đoán đúng và sai của từng lớp. Nếu mô
                hình đúng nhiều trên điểm đã học nhưng kém trên điểm mới, có thể nó chỉ học thuộc.
              </p>
              <p>
                Trong <strong>Gradient Descent</strong>, giữ độ cong bằng 1 và chọn điểm đầu ở w =
                −2. So sánh tốc độ học 0,15 với 1 để thấy sự khác biệt giữa hội tụ và dao động.{' '}
                <strong>Tốc độ học</strong> quyết định độ lớn mỗi bước cập nhật, còn{' '}
                <strong>Tốc độ</strong> dưới biểu đồ chỉ thay đổi tốc độ phát.
              </p>
              <Link className="text-link" to="/ml/k-means">
                Thử phân cụm <Icon name="arrow" />
              </Link>
            </div>
          </section>
          <section className="row" id="tim-duong">
            <h2>Tìm đường trên lưới</h2>
            <div>
              <p>
                Chọn <strong>Tường</strong>, <strong>Trọng số</strong> hoặc <strong>Tẩy</strong> rồi
                kéo trên bản đồ. Bạn có thể kéo điểm đầu màu xanh và đích màu đỏ sang ô thường, hoặc
                chọn công cụ <strong>Đầu</strong> hay <strong>Đích</strong> rồi chạm vào ô mới. Mỗi
                lần sửa sẽ đưa mô phỏng về đầu.
              </p>
              <p>
                Trên bản đồ mẫu, chạy BFS rồi chuyển sang Dijkstra bằng các liên kết cạnh tên thuật
                toán. Hai thuật toán dùng cùng bản đồ. BFS chọn đường ít bước nhất, còn Dijkstra
                tính cả chi phí của những ô ghi số. Mỗi bước chỉ đi ngang hoặc dọc và không tính phí
                ở ô xuất phát.
              </p>
              <p>
                Bật <strong>Thứ tự duyệt</strong> để xem số thứ tự trên ô màu xanh dương. Khi đó, số
                thứ tự thay cho chi phí trên các ô đã duyệt. Góc màu vàng vẫn đánh dấu ô có trọng
                số. Hai ký hiệu đầu và đích luôn hiện rõ. Đường màu xanh lá nối các ô của đường đi
                tìm được.
              </p>
              <p>
                Dùng cùng mã seed và bấm <strong>Tạo mê cung</strong> để dựng lại mê cung ban đầu.
                Nút xúc xắc tạo mã mới. Khi lưới được chọn bằng bàn phím, dùng các phím mũi tên để
                di chuyển, Enter để vẽ và Delete để tẩy.
              </p>
              <Link className="text-link" to="/graph/bfs">
                Thử tìm đường <Icon name="arrow" />
              </Link>
            </div>
          </section>
          <section className="row" id="ban-phim">
            <h2>Dùng bàn phím</h2>
            <p>
              Khi xem thí nghiệm, nhấn <kbd>Space</kbd> để chạy hoặc tạm dừng, <kbd>←</kbd> và{' '}
              <kbd>→</kbd> để lùi và tiến từng bước. Nhấn <kbd>Home</kbd> để về đầu, <kbd>End</kbd>{' '}
              để xem kết quả. Dùng <kbd>F</kbd> để phóng to, <kbd>Esc</kbd> để đóng hộp nhập hoặc
              thoát toàn màn hình. Khi đang chọn nút hay ô nhập, các phím vẫn thực hiện chức năng
              của điều khiển đó.
            </p>
          </section>
          <section className="row" id="so-luot">
            <h2>Vì sao chỉ cần 4 lượt?</h2>
            <div>
              <p>
                Với 16 số, kích thước mỗi nhóm tăng gấp đôi sau mỗi lượt, từ 1 lên 2, 4, 8 rồi 16.
                Nếu số nhóm lẻ, nhóm cuối chuyển sang lượt sau. Khi hai số bằng nhau, ta lấy số bên
                trái trước để giữ thứ tự ban đầu.
              </p>
              <p>
                Mỗi lượt xử lý toàn bộ <em>n</em> phần tử. Số lượt là <code>⌈log₂ n⌉</code> nên thời
                gian chạy là <code>O(n log n)</code>. Bản mô phỏng lưu thêm kết quả từng lượt để bạn
                có thể tua lại.
              </p>
              <OpenLab />
            </div>
          </section>
        </div>
      </div>{' '}
    </article>
  )
}
export function About({ light }: { light: boolean }) {
  return (
    <article className="wrap reading">
      <h1 className="title ruled">Về NVDUY LAB</h1>
      <p className="lead">
        Mình là Nguyễn Vũ Duy. Mình tạo phòng thí nghiệm này để bạn có thể thay đổi dữ liệu, dự đoán
        kết quả rồi kiểm tra từng bước của thuật toán.
      </p>
      <div className="specimens" aria-hidden="true">
        <div className="specimen">
          <img
            src={import.meta.env.BASE_URL + 'brand/logo-' + (light ? 'light' : 'dark') + '.svg'}
            alt=""
          />
        </div>
        <div className="specimen">
          <span className="mark"></span>
        </div>
      </div>
      <section className="row">
        <h2>Thử một câu hỏi nhỏ</h2>
        <div>
          <p>
            Nếu dãy số đã tăng dần, Merge Sort có cần so sánh nữa không? Thử chạy cùng một dãy hai
            lần, một lần giữ nguyên và một lần xáo trộn. Hãy nhìn vào tổng số lần so sánh sau lượt
            cuối.
          </p>
          <OpenLab />
        </div>
      </section>
      <section className="row">
        <h2>Từ lý thuyết đến thực hành</h2>
        <div>
          <p>
            Thay một giá trị, thử dự đoán bước kế tiếp rồi kiểm tra bằng mã nguồn. Bạn có thể mở hai
            mô phỏng trên cùng dữ liệu để tìm lý do kết quả khác nhau.
          </p>
          <Link className="text-link" to="/so-sanh">
            Mở bảng so sánh <Icon name="arrow" />
          </Link>
        </div>
      </section>
      <section className="row">
        <h2>Dữ liệu của bạn</h2>
        <p>
          Mô phỏng chạy trên thiết bị của bạn. Trình duyệt có thể lưu giao diện sáng tối, danh sách
          yêu thích và kết quả tự kiểm tra. Bạn có thể xóa kết quả tự kiểm tra trong Thư viện. Dữ
          liệu thử chỉ ở trong phiên hiện tại, trừ khi bạn xuất tệp hoặc tạo liên kết. Liên kết mang
          dữ liệu sau dấu # và có thể xuất hiện trong lịch sử trình duyệt.
        </p>
      </section>
    </article>
  )
}
export function NotFound() {
  return (
    <div className="wrap reading missing">
      <div className="missing-trace" aria-hidden="true">
        <div className="error-code">404</div>
        <svg viewBox="0 0 410 135">
          <path d="M8 70H88V15H164V70H205" fill="none" stroke="var(--accent)" strokeWidth="3" />
          <path
            d="M256 70H306V120H400"
            fill="none"
            stroke="var(--secondary)"
            strokeWidth="2"
            strokeDasharray="6 7"
          />
          <circle cx="8" cy="70" r="7" fill="var(--accent)" />
          <path d="M220 60l20 20m0-20-20 20" stroke="var(--guide)" strokeWidth="4" />
          <circle cx="400" cy="120" r="7" stroke="var(--guide)" strokeWidth="3" fill="none" />
        </svg>
      </div>
      <h1 className="title ruled">Không tìm thấy trang</h1>
      <p className="lead">
        Đường dẫn này không dẫn tới thí nghiệm nào. Hãy kiểm tra lại địa chỉ hoặc tìm thuật toán
        trong thư viện.
      </p>
      <Link className="text-link" to={libraryPath}>
        Tìm thuật toán <Icon name="arrow" />
      </Link>
      <Link className="text-link" to="/">
        Về trang chủ <Icon name="arrow" />
      </Link>
    </div>
  )
}
