# NVDUY LAB

Phòng thí nghiệm thuật toán tương tác của Nguyễn Vũ Duy. Bạn nhập dữ liệu, chạy từng bước và xem thuật toán thay đổi dữ liệu đó ra sao, ngay trên trình duyệt.

**Dùng thử:** <https://vuduy67ai.github.io/nvduy-lab/>

![Mạng nơ-ron bốn nơ-ron ẩn bao quanh lớp A trong mẫu Vòng tròn](docs/mang-no-ron.png)

## 17 thuật toán

| Chủ đề | Thuật toán |
|---|---|
| Sắp xếp | Merge Sort, Bubble Sort, Selection Sort, Insertion Sort, Quick Sort |
| Tìm kiếm | Linear Search, Binary Search |
| Đồ thị | BFS, DFS, Dijkstra, A\* |
| Học máy | K-Means (kèm K-Medians), KNN, hồi quy tuyến tính, hồi quy logistic, Gradient Descent, mạng nơ-ron |

## Tính năng

- **Chạy từng bước:** phát tự động, tạm dừng, tua lại và đổi tốc độ.
- **Dữ liệu tự chọn:** nhập dãy số, vẽ bản đồ có tường và trọng số, hoặc đặt điểm trên biểu đồ. Mã seed như `9-42` giúp tạo lại đúng một dãy số.
- **Mã nguồn song song:** mã giả, Python, JavaScript và C++17, đánh dấu dòng tương ứng với bước đang xem.
- **Mạng nơ-ron:** chọn số nơ-ron ẩn và tốc độ học, xem ranh giới uốn dần, đường của từng nơ-ron và trọng số trong mạng.
- **Đánh giá mô hình:** giữ lại 1/3 số điểm để kiểm tra, xem tỉ lệ đúng và ma trận nhầm lẫn của các mô hình phân lớp.
- **So sánh:** chạy 2–4 mô phỏng trên cùng dữ liệu, đối chiếu số bước, kết quả và thời gian tính.
- **Tự kiểm tra:** đoán thao tác tiếp theo rồi xem giải thích. Số câu đúng được lưu theo từng thuật toán và có nút xóa.
- **Chia sẻ:** sao chép liên kết mở lại đúng thí nghiệm, xuất ảnh PNG hoặc file JSON.
- **Thư viện:** tìm kiếm không cần gõ dấu, lọc theo chủ đề và độ khó, lưu thuật toán yêu thích.

Mọi phép tính chạy trên trình duyệt. Website không gửi dữ liệu bạn nhập lên máy chủ và không cần cơ sở dữ liệu. Giao diện sáng hoặc tối, danh sách đã lưu và kết quả tự kiểm tra nằm trong `localStorage` của thiết bị.

## Công nghệ

- React 19, React Router 7, TypeScript
- Vite để phát triển và build
- Biểu đồ tự vẽ bằng SVG và CSS, không dùng thư viện biểu đồ
- Chuyển động viết bằng CSS, tự tắt khi thiết bị bật chế độ giảm chuyển động
- Web Worker để đo thời gian tính, tách khỏi phần vẽ
- Vitest cho thuật toán, Playwright cho giao diện

## Chạy trên máy

Cần [Node.js](https://nodejs.org) 22.12 trở lên hoặc 24 LTS.

```
git clone https://github.com/vuduy67ai/nvduy-lab.git
cd nvduy-lab
npm ci
npm run dev
```

Sau đó mở địa chỉ hiện trong cửa sổ lệnh, thường là <http://localhost:5173>.

## Các lệnh

| Lệnh | Công dụng |
|---|---|
| `npm run dev` | Chạy bản phát triển |
| `npm run check` | Kiểm tra kiểu TypeScript |
| `npm test` | Kiểm tra thuật toán và dữ liệu |
| `npm run test:browser` | Kiểm tra giao diện trên Chromium |
| `npm run build` | Build cho gốc tên miền, xuất ra `dist` |
| `npm run build:xampp` | Build cho XAMPP, xuất ra `dist-xampp` |
| `npm run build:github` | Build cho GitHub Pages, xuất ra `dist-github` |
| `npm run preview` | Xem thử bản trong `dist` |

Trước khi chạy `test:browser` lần đầu, cài Chromium bằng `npx playwright install chromium`. Để kiểm tra một website đang chạy, đặt biến môi trường `LAB_URL` thành địa chỉ của website, có dấu `/` ở cuối.

## Triển khai

**GitHub Pages**

Đẩy lên `main` là web tự cập nhật. GitHub Actions chạy test thuật toán, build, kiểm tra giao diện trên Chromium, đạt hết mới đưa lên. Nhánh khác chỉ chạy kiểm tra. Các bước nằm trong `.github/workflows/len-mang.yml`.

Mỗi trang có file HTML riêng với tiêu đề, mô tả và ảnh xem trước, kèm `sitemap.xml` và `404.html`. Khi đổi địa chỉ web, sửa `githubPages` trong `scripts/public-metadata.ts` và `--base` trong `package.json`.

**XAMPP**

1. Chạy `npm run build:xampp`.
2. Chép toàn bộ nội dung trong `dist-xampp`, gồm cả `.htaccess`, vào `htdocs/nvduy-lab`.
3. Bật Apache rồi mở <http://localhost/nvduy-lab/>.

Bản này dùng đường dẫn cố định `/nvduy-lab/`, nên giữ nguyên tên thư mục. Nếu tải lại trang con bị lỗi 404, kiểm tra `mod_rewrite` và `AllowOverride` của Apache.

**Hosting Apache**

Đặt biến môi trường `LAB_ORIGIN` thành địa chỉ gốc HTTPS, ví dụ `https://example.com`, rồi chạy `npm run build`. Vite sẽ tạo thêm sitemap, robots, ảnh xem trước và HTML riêng cho từng trang.

## Cấu trúc thư mục

```
nvduy-lab/
├── docs/            Ảnh dùng trong README
├── public/          Logo, phông chữ và .htaccess
├── scripts/         Tạo HTML riêng cho từng trang, sitemap và ảnh xem trước
├── src/
│   ├── arrays/      Sắp xếp và tìm kiếm trên dãy số
│   ├── merge/       Merge Sort
│   ├── graph/       Tìm đường trên lưới
│   ├── ml/          Học máy, mạng nơ-ron và phần chấm điểm mô hình
│   ├── simulation/  Bộ điều khiển phát, tua và tốc độ
│   ├── inspect/     Mã nguồn và lịch sử từng bước
│   ├── compare/     So sánh thuật toán
│   ├── learn/       Bài học, câu hỏi và kết quả tự kiểm tra
│   ├── library/     Danh mục, tìm kiếm, mục đã lưu
│   ├── share/       Liên kết, JSON và ảnh PNG
│   ├── pages/       Trang chủ, hướng dẫn, giới thiệu
│   └── ui/          Thành phần dùng chung
└── tests/           *.test.ts cho thuật toán, *.spec.ts cho giao diện
```

Màu nằm trong `src/palette.css`, khung và chuyển động dùng chung nằm trong `src/brand.css` và `src/motion.ts`.

Để sửa tên, mô tả hoặc độ khó của thuật toán, xem `src/library/catalog.ts`.

## Dự án liên quan

[nvduy](https://nvduy.42web.io) là portfolio và sổ tay học tập, có các bài viết về trí tuệ nhân tạo và khai phá dữ liệu.

## Giấy phép phông chữ

Phông Geist và Geist Mono dùng giấy phép OFL, đặt trong `public/fonts`.
