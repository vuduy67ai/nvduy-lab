# NVDUY LAB 1.9

Phòng thí nghiệm thuật toán độc lập, dùng React, TypeScript và Vite. Các mô phỏng và phông chữ đều chạy cục bộ. Lựa chọn giao diện và danh sách yêu thích được ghi vào bộ nhớ trình duyệt.

## Bản FINAL cho InfinityFree

Gói `NVDUY-LAB-v1.9-FINAL-InfinityFree.zip` chứa toàn bộ tệp cho thư mục gốc của tên miền mới. Giải nén trên máy và đưa sáu mục bên trong vào đúng `htdocs`. Giữ lại `.htaccess`. Không cần cài Node.js hoặc tạo MySQL trên hosting.

Để tạo lại gói này từ mã nguồn, dùng Node.js 22.12+ hoặc 24 LTS, chạy `npm ci`, `npm test` và `npm run build:infinityfree`. Nén nội dung bên trong `dist-infinityfree`, gồm cả `.htaccess`. Thư mục này cần Apache, mod_rewrite và PHP 8.x khi chạy thử. Vite dùng `scripts/infinityfree.ts` để đưa mẫu `scripts/infinityfree.php`, danh sách trang và HTML đã biên dịch vào `index.php`. URL chuẩn, Open Graph, robots và sitemap tự nhận tên miền. Các mô phỏng vẫn chạy trên trình duyệt. Bản cho InfinityFree dùng chế độ riêng và bỏ qua `LAB_ORIGIN`.

## Chạy bản đã biên dịch cho XAMPP

Nếu đã có bản 1.8, giải nén **NVDUY-LAB-v1.9-xampp-update.zip** vào `C:\xampp\htdocs\` và cho phép ghi đè thư mục `nvduy-lab`. Giữ lại `.htaccess`. Mở <http://localhost/nvduy-lab/> và nhấn Ctrl + F5 để tải lại lần đầu. Chỉ cần Apache để chạy bản thử.

Nếu cài từ đầu, dùng **NVDUY-LAB-v1.0-xampp.zip**. Giải nén vào `C:\xampp\htdocs\` để có `C:\xampp\htdocs\nvduy-lab\index.html` và `.htaccess` trong cùng thư mục. Giải nén lần lượt **NVDUY-LAB-v1.1-xampp-update.zip**, **NVDUY-LAB-v1.2-xampp-update.zip**, **NVDUY-LAB-v1.3-xampp-update.zip**, **NVDUY-LAB-v1.4-xampp-update.zip**, **NVDUY-LAB-v1.5-xampp-update.zip**, **NVDUY-LAB-v1.6-xampp-update.zip**, **NVDUY-LAB-v1.7-xampp-update.zip** và **NVDUY-LAB-v1.8-xampp-update.zip**, rồi áp dụng **NVDUY-LAB-v1.9-xampp-update.zip** vào cùng thư mục htdocs và cho phép ghi đè. Bật Apache trong XAMPP rồi mở <http://localhost/nvduy-lab/>. Nếu Apache dùng cổng riêng, thêm cổng sau localhost.

Thử tải lại <http://localhost/nvduy-lab/sorting/merge-sort>. Nếu Apache trả lỗi 404, kiểm tra tệp `.htaccess`, mô-đun `mod_rewrite` và quyền `AllowOverride` của thư mục. Bản này dùng đường dẫn cố định `/nvduy-lab/`.

## Phát triển từ mã nguồn

Dùng Node.js 22.12+ hoặc 24 LTS. Trong thư mục chứa `package.json`, chạy `npm ci` rồi `npm run dev`.

- `npm test` kiểm tra thuật toán, dữ liệu và đồng hồ phát.
- `npx playwright install chromium` cài trình duyệt thử nghiệm. Sau đó chạy `npm run test:browser`. Có thể đặt biến môi trường `LAB_URL` thành URL thử nghiệm có dấu / ở cuối.
- `npm run build:xampp` xuất nội dung cho thư mục `htdocs/nvduy-lab` vào `dist-xampp`.
- `npm run build` xuất bản dùng cho gốc tên miền vào `dist`.

Mã mô phỏng nằm trong `src/merge`, `src/arrays`, `src/graph` và `src/ml`, điều khiển dùng chung trong `src/ui` và bảng màu trong `src/palette.css`. Giấy phép phông chữ nằm trong `public/fonts`.

## Tiến độ #NVDUYLAB

- **1.0** đã có nhận diện nvduy.lab, giao diện sáng tối, điều hướng, trang 404 và mô phỏng Merge Sort trên trang chủ lẫn trang Thực nghiệm. Khẩu hiệu là “Hiểu thuật toán từng bước một.”
- Đã thử gói XAMPP dưới đường dẫn `/nvduy-lab/` trên Apache 2.4 với Chromium, gồm màn hình 320–1920 px và cảm ứng mô phỏng. Chưa xác nhận trên XAMPP Windows hay máy di động thật.
- **1.1** đã có thư viện ở `/thu-vien`, tìm kiếm không dấu, bộ lọc qua URL, Big O và 7 thuật toán có thể chạy thử. Dữ liệu thư viện ở `src/library/catalog.ts`. Sáu mô phỏng dạng cột nằm trong `src/arrays` và chỉ tải khi mở.
- **1.2** đã thống nhất bộ điều khiển ở `src/simulation` cho 7 thuật toán. Có thể phóng to, đổi tốc độ, tua từng bước, nhập dãy và tái tạo dữ liệu bằng mã như `9-42`. Giữ nguyên dữ liệu của từng thuật toán trong khi chuyển trang. Dừng mô phỏng nếu thẻ trình duyệt bị ẩn.
- **1.3** đã bổ sung các ô giá trị, chỉ số, chốt và ba bộ đếm cho 7 thuật toán. Merge Sort có chế độ xem theo lượt và từng bước. Có thể thử dãy tăng dần, giảm dần và gần tăng dần. Binary Search luôn sắp xếp trước khi tìm.
- **1.4** đã thêm BFS, DFS, Dijkstra và A* ở /graph/bfs, /graph/dfs, /graph/dijkstra và /graph/a-star. Bốn thuật toán dùng chung lưới 17 × 9, di chuyển theo bốn hướng. Có thể đặt tường và chi phí từ 2 đến 9, kéo hai đầu, tạo mê cung từ seed, theo dõi thứ tự duyệt, số bước và tổng chi phí. Kết quả đã được đối chiếu trên 120 lưới ngẫu nhiên và 60 mê cung. Dữ liệu thử còn trong phiên điều hướng và đặt lại khi tải lại trang.
- **1.5** đã có 16 thuật toán. Mục Học máy ở `/thu-vien?topic=ml` có K-Means (kèm K-Medians), K-Nearest Neighbors, hồi quy tuyến tính, hồi quy logistic và Gradient Descent. KNN và hồi quy logistic dùng chung điểm dữ liệu và điểm truy vấn. Hồi quy tuyến tính dùng x/5 khi học và hiển thị hệ số trên trục x gốc. Gradient Descent dùng hàm bậc hai một biến.
- **1.6** thêm Mã nguồn và Lịch sử cho cả 16 thuật toán. Mã giả, Python, JavaScript và C++17 nằm trong `src/inspect`, chỉ tải khi mở bảng tương ứng. Trình phát đánh dấu thao tác đại diện, hiển thị biến và ngăn xếp của mã minh họa, hỗ trợ sao chép mã kèm dữ liệu hiện tại. Lịch sử ghi mốc mỗi 16 bước và lưu phần thay đổi giữa các mốc trong phiên.
- **1.7** đã có bảng so sánh tại `/so-sanh`, dùng chung dữ liệu trong từng nhóm và cùng thanh phát cho 2–4 mô phỏng. Thời gian tính được đo riêng trong Web Worker. Mã nằm ở `src/compare`.
- **1.8** đã có nội dung và câu hỏi dự đoán theo bước cho 16 thí nghiệm và K-Medians. Dấu trang dùng localStorage. Có thể khôi phục cấu hình từ URL hoặc JSON và xuất biểu đồ PNG cho mô phỏng đơn và bảng so sánh.
- **1.9** tách các trang theo nhu cầu, giảm số lần dựng lại biểu đồ, sửa lỗi xuất tâm cụm và giữ giá trị tìm kiếm khi chuyển trang. Trang chủ có các mốc Merge Sort, mục đã lưu và ví dụ BFS so với Dijkstra. Hướng dẫn có mục lục. Đã tạo bản FINAL cho thư mục gốc của tên miền InfinityFree riêng.

## Kiểm tra trước khi phát hành

1. Chạy `npm ci`, `npm test` và `npm run build:xampp`. Kiểm tra trên Apache sau khi ghi đè lên phiên bản liền trước.
2. Đặt `LAB_URL` thành URL có dấu gạch chéo ở cuối, chạy `npm run test:browser`. Kiểm tra mở thẳng đường dẫn, thao tác bằng phím và cảm ứng, chia sẻ, nhập JSON, xuất PNG và cả hai giao diện.
3. Nếu cần bản tĩnh riêng cho tên miền đã biết, đặt `LAB_ORIGIN` thành địa chỉ gốc HTTPS và chạy `npm run build`. Vite tự tạo sitemap, robots, ảnh xem trước và HTML riêng cho từng đường dẫn từ `src/metadata.ts`. Bước này tạo tệp trong `dist` trên máy đang biên dịch. Không gửi dữ liệu lên hosting. Bản XAMPP bỏ qua biến này.
4. Với bản tĩnh dùng LAB_ORIGIN, kiểm tra tệp `.htaccess` và `_routes` trong thư mục xuất, mã HTTP 404 và URL chính tắc. Trên Apache có mod_headers, các tệp JS và CSS mang mã phiên bản được lưu đệm một năm. HTML được xác thực lại khi mở.

## Kiến trúc

- React Router trong `src/main.tsx` tải từng màn hình. Dữ liệu thí nghiệm được giữ trong phiên điều hướng. Chia sẻ và kiểm tra cấu hình đặt ở `src/share`.
- Đồng hồ ở `src/simulation` cung cấp mốc cho các nút và giá trị liên tục cho SVG. Merge Sort cập nhật trực tiếp các điểm chuyển động. K-Means gộp mẫu kéo theo khung hình và chỉ tính đường mức trong vùng có dữ liệu.
- `src/compare` dùng lại kết quả của các cột không đổi, giữ tối đa một bộ cột trước đó. Worker đo thời gian hoạt động độc lập với luồng vẽ. Khung hình chỉ hiển thị kết quả tính cục bộ.
