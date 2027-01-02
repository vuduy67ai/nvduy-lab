import type { AlgorithmId } from '../library/catalog'
type Lesson = {
  principle: string
  formula: string
  meaning: string
  example: string
  strength: string
  limit: string
  use: string
}

export const lessons: Record<AlgorithmId | 'k-medians', Lesson> = {
  'bubble-sort': {
    principle:
      'Đi từ trái sang phải, so sánh hai phần tử kề nhau. Nếu số bên trái lớn hơn, đổi chỗ chúng. Sau mỗi lượt, phần tử lớn nhất còn lại đã ở đúng vị trí cuối đoạn.',
    formula: 'Cₘₐₓ = n(n − 1) / 2',
    meaning:
      'Với n số, lượt đầu so sánh n − 1 cặp. Các lượt sau bớt dần một cặp. Nếu không đổi chỗ lần nào, thuật toán dừng sớm.',
    example:
      'Với [4, 2, 3], đổi 4 và 2 rồi đổi 4 và 3. Lượt đầu kết thúc ở [2, 3, 4]. Lượt sau chỉ cần kiểm tra 2 và 3.',
    strength: 'Giữ thứ tự tương đối của các giá trị bằng nhau và chỉ cần một lượt nếu dãy đã tăng.',
    limit: 'Dãy giảm buộc mọi cặp đổi chỗ. Số lần ghi tăng nhanh theo độ dài dãy.',
    use: 'Minh họa nghịch thế hoặc kiểm tra một dãy ngắn gần đúng thứ tự.',
  },
  'selection-sort': {
    principle:
      'Đánh dấu vị trí nhỏ nhất trong phần chưa sắp xếp. Quét hết phần đó rồi mới đổi số nhỏ nhất với phần tử đầu đoạn.',
    formula: 'C = n(n − 1) / 2',
    meaning: 'Số lần so sánh cố định với n phần tử. Có tối đa n − 1 lần đổi chỗ.',
    example:
      'Trong [5, 2, 4, 1], vị trí nhỏ nhất lần lượt là 0, 1 rồi 3. Đổi 5 với 1 một lần để thu được [1, 2, 4, 5].',
    strength: 'Ít đổi chỗ, dễ theo dõi phần nào đã cố định.',
    limit: 'Vẫn phải quét khi dãy đã tăng. Một lần đổi xa có thể đảo thứ tự các phần tử bằng nhau.',
    use: 'Sắp một tập nhỏ khi chi phí ghi cao hơn nhiều so với chi phí so sánh.',
  },
  'insertion-sort': {
    principle:
      'Giữ riêng phần tử cần chèn, gọi là khóa. Dịch từng số lớn hơn khóa sang phải rồi đặt khóa vào ô trống. Đoạn bên trái luôn có thứ tự sau mỗi lần chèn.',
    formula: 'Số lần dịch = số cặp nghịch thế',
    meaning:
      'Cặp chỉ số i < j tạo một nghịch thế nếu a[i] > a[j]. Mỗi lần dịch loại đúng một nghịch thế.',
    example:
      'Để chèn 3 vào [2, 5, 8], dịch 8 rồi 5 sang phải. Dừng ở 2 và đặt 3 sau nó. Phải dịch hai lần.',
    strength: 'Hiệu quả khi dữ liệu đã gần tăng. Hai giá trị bằng nhau giữ nguyên thứ tự.',
    limit: 'Chèn vào đầu một đoạn dài có thể phải dịch cả đoạn.',
    use: 'Cập nhật một danh sách nhỏ khi phần tử mới đến lần lượt.',
  },
  'quick-sort': {
    principle:
      'Chọn số cuối đoạn làm chốt. Dồn các phần tử nhỏ hơn hoặc bằng chốt về bên trái, đặt chốt vào ranh giới rồi xử lý riêng hai phía.',
    formula: 'T(n) = T(k) + T(n − k − 1) + Θ(n)',
    meaning:
      'k là số phần tử bên trái chốt. Một lần phân hoạch quét qua cả đoạn. Hai nửa cân bằng thường cho ít tầng đệ quy hơn.',
    example:
      'Với [4, 1, 3], chốt là 3. Đưa 1 sang trái, sau đó đặt 3 giữa 1 và 4. Hai đoạn còn lại đều chỉ có một phần tử.',
    strength: 'Phân hoạch ngay trên dãy và thường chạy nhanh với dữ liệu xáo trộn.',
    limit:
      'Chọn chốt cuối có thể tạo nhánh lệch trên dãy đã tăng hoặc toàn số bằng nhau, dẫn đến O(n²).',
    use: 'Sắp xếp mảng trong bộ nhớ khi thứ tự cũ của các phần tử bằng nhau không quan trọng.',
  },
  'merge-sort': {
    principle:
      'Bắt đầu từ các nhóm một phần tử. Ghép từng cặp nhóm đã tăng bằng cách lấy số nhỏ hơn ở hai đầu. Khi hai số bằng nhau, lấy bên trái trước.',
    formula: 'Số lượt = ⌈log₂ n⌉',
    meaning:
      'Với n phần tử, độ rộng nhóm tối đa tăng gấp đôi sau mỗi lượt. Mỗi lượt ghi đủ n phần tử sang mảng đích.',
    example:
      'Ghép [2, 7] với [2, 5]. Chọn 2 bên trái trước, sau đó là 2 bên phải, 5 rồi 7. Hai số 2 giữ nguyên thứ tự ban đầu.',
    strength:
      'Thời gian O(n log n) ngay cả khi dãy giảm. Có thể giữ thứ tự của các phần tử bằng nhau.',
    limit: 'Bản trộn mảng này cần vùng nhớ phụ O(n) và ghi lại cả dãy qua mỗi lượt.',
    use: 'Ghép các tệp nhật ký đã sắp xếp theo thời gian thành một dòng sự kiện.',
  },
  'linear-search': {
    principle:
      'Bắt đầu từ chỉ số 0. Kiểm tra từng phần tử cho đến khi gặp giá trị cần tìm hoặc đi hết dãy.',
    formula: 'C = i + 1',
    meaning:
      'Nếu kết quả đầu tiên ở chỉ số i, cần i + 1 lần so sánh. Khi không có kết quả, cần n lần cho dãy dài n.',
    example:
      'Tìm 7 trong [8, 7, 2, 7]. Lần đầu gặp 8, lần thứ hai gặp 7. Kết quả là chỉ số 1 dù còn một số 7 khác.',
    strength: 'Dùng ngay trên dãy chưa sắp xếp và trả về lần xuất hiện đầu tiên.',
    limit: 'Tìm nhiều lần trong một dãy dài có thể phải quét lại toàn bộ dữ liệu.',
    use: 'Tìm phần tử đầu tiên thỏa điều kiện trong danh sách nhỏ hoặc luồng dữ liệu.',
  },
  'binary-search': {
    principle:
      'Giữ đoạn tìm kiếm từ L đến R trên dãy tăng dần. So sánh số ở giữa với mục tiêu và loại nửa chắc chắn không chứa đáp án.',
    formula: 'M = ⌊(L + R) / 2⌋',
    meaning:
      'Nếu a[M] nhỏ hơn mục tiêu, đặt L = M + 1. Nếu lớn hơn, đặt R = M − 1. Dừng khi tìm thấy hoặc L > R.',
    example:
      'Tìm 7 trong [1, 3, 5, 7, 9]. M = 2 cho số 5 nên giữ đoạn [3, 4]. M tiếp theo là 3, đúng vị trí của 7.',
    strength: 'Mỗi lần so sánh loại được khoảng một nửa đoạn còn lại.',
    limit:
      'Cần thứ tự tăng dần và truy cập nhanh theo chỉ số. Khi có số trùng, kết quả có thể không phải vị trí đầu.',
    use: 'Tra cứu nhiều lần trong bảng mã được sắp xếp sẵn. Lab bỏ qua thời gian sắp xếp khi đếm phép tìm.',
  },
  bfs: {
    principle:
      'Đưa ô đầu vào hàng đợi. Lấy ô vào trước ra trước, thêm các ô kề chưa gặp vào cuối hàng. Các ô được duyệt theo từng lớp khoảng cách.',
    formula: 'd(v) = d(u) + 1',
    meaning:
      'Khi lần đầu phát hiện v từ u, số bước tới v bằng số bước tới u cộng một. Ô đầu có khoảng cách 0.',
    example:
      'Từ A1 trên lưới trống, B1 và A2 đều cách một bước. B2 thuộc lớp hai bước. Tăng chi phí B1 lên 9 không làm thay đổi lớp của ô này.',
    strength: 'Tìm đường ít bước nhất khi mỗi lần di chuyển được tính là một bước.',
    limit: 'Hàng đợi có thể rất rộng. Đường ít bước có thể đi qua các ô chi phí cao.',
    use: 'Tìm số lần chuyển tuyến ít nhất hoặc khoảng cách theo số cạnh trên mạng không trọng số.',
  },
  dfs: {
    principle:
      'Đi sâu theo một nhánh bằng ngăn xếp. Khi ô hiện tại hết láng giềng chưa thăm, quay về ô trước để thử hướng khác.',
    formula: 'T = O(V + E)',
    meaning:
      'V là số đỉnh, E là số cạnh. Mỗi ô được đánh dấu khi đi vào. Lab thử các hướng trên, phải, dưới rồi trái.',
    example:
      'Từ A1 đi sang B1. Nếu mọi lối từ B1 đều bị chặn trừ đường về, lấy B1 ra khỏi ngăn xếp rồi thử A2 từ A1.',
    strength: 'Phù hợp để khám phá thành phần liên thông và thử các nhánh có thể quay lui.',
    limit: 'Có thể đi đường vòng dài trước khi gặp đích. Độ sâu ngăn xếp có thể đạt V.',
    use: 'Kiểm tra hai vị trí có thông nhau hoặc tạo mê cung bằng cách đi sâu và quay lui.',
  },
  dijkstra: {
    principle:
      'Ưu tiên ô có tổng chi phí nhỏ nhất tính từ điểm đầu. Mỗi lần đi qua một cạnh, thử cải thiện chi phí tốt nhất đã biết của ô kề.',
    formula: 'd(v) ← min(d(v), d(u) + w(u,v))',
    meaning:
      'w là chi phí đi vào v. Nếu đi qua u rẻ hơn, cập nhật cả chi phí và ô trước của v để truy ngược đường.',
    example:
      'Đi thẳng qua ô giá 5 rồi vào đích giá 1 tốn 6. Một đường vòng bốn ô giá 1 chỉ tốn 4 nên được chọn.',
    strength: 'Tìm đường có tổng chi phí nhỏ nhất khi mọi trọng số không âm.',
    limit: 'Có thể phải duyệt nhiều ô ở xa hướng đích. Thuật toán cần trọng số không âm.',
    use: 'Lập lộ trình với thời gian đi qua từng đoạn đường khác nhau.',
  },
  'a-star': {
    principle:
      'Ưu tiên ô có tổng chi phí đã đi và ước lượng phần còn lại nhỏ nhất. Lab dùng khoảng cách Manhattan cho lưới chỉ đi ngang hoặc dọc.',
    formula: 'f(v) = g(v) + |Δx| + |Δy|',
    meaning:
      'g là chi phí từ đầu đến v. Hai độ lệch tọa độ cho số bước tối thiểu còn lại khi bỏ qua tường. Mỗi bước trong Lab tốn ít nhất 1.',
    example:
      'Từ B2 đến E4, độ lệch là 3 cột và 2 hàng. Nếu đã tốn 4 điểm tới B2 thì điểm ưu tiên là 4 + 3 + 2 = 9.',
    strength:
      'Ước lượng tốt giúp tập trung tìm kiếm về phía đích mà vẫn đảm bảo đường tối ưu trên lưới này.',
    limit:
      'Tường có thể làm ước lượng kém hữu ích. Đánh giá quá cao chi phí còn lại có thể làm mất đảm bảo tối ưu.',
    use: 'Tìm đường cho nhân vật trên bản đồ ô vuông hoặc robot trong kho.',
  },
  'k-means': {
    principle:
      'Khởi tạo k tâm từ k điểm đầu. Gán mỗi điểm cho tâm gần nhất rồi thay tâm bằng trung bình của các điểm trong cụm. Lặp đến khi nhãn ổn định hoặc chạm giới hạn.',
    formula: 'SSE = Σᵢ ‖xᵢ − μ₍ᵢ₎‖²',
    meaning:
      'Mỗi điểm x đóng góp bình phương khoảng cách Euclid tới tâm μ của cụm mình. Tâm của cụm rỗng được giữ nguyên.',
    example:
      'Cụm chỉ có hai điểm (1, 0) và (3, 2) sẽ dời tâm đến (2, 1). Bình phương khoảng cách từ mỗi điểm đến tâm là 2, nên SSE là 4.',
    strength: 'Các bước gán và cập nhật đơn giản, dễ quan sát trên mặt phẳng.',
    limit: 'Cần chọn k trước. Tâm khởi tạo và các điểm ngoại lệ có thể làm thay đổi kết quả.',
    use: 'Phân nhóm các mẫu có đặc trưng gần nhau hoặc chọn màu đại diện cho ảnh.',
  },
  'k-medians': {
    principle:
      'Gán mỗi điểm cho tâm gần nhất theo khoảng cách Manhattan. Cập nhật từng tọa độ tâm bằng trung vị trên trục đó.',
    formula: 'L₁ = Σᵢ (|Δxᵢ| + |Δyᵢ|)',
    meaning:
      'Cộng độ lệch tuyệt đối trên hai trục giữa mỗi điểm và tâm cụm. Nếu số mẫu chẵn, Lab lấy trung bình hai giá trị giữa.',
    example:
      'Ba điểm có hoành độ 0, 1 và 8 cùng nằm trên trục ngang. Trung vị là 1, trong khi trung bình là 3. Điểm xa ít kéo tâm hơn.',
    strength: 'Trung vị ít nhạy với các giá trị rất lớn hoặc rất nhỏ.',
    limit: 'Tìm trung vị cần thêm công việc sắp xếp. Giá trị L₁ và SSE có đơn vị khác nhau.',
    use: 'Chọn vị trí đại diện khi chi phí di chuyển theo từng trục được cộng lại.',
  },
  knn: {
    principle:
      'Đo khoảng cách từ điểm hỏi tới các mẫu đã gắn nhãn. Chọn k mẫu gần nhất, mỗi mẫu có một phiếu. Lớp nhiều phiếu hơn là dự đoán.',
    formula: 'd² = (x − x₀)² + (y − y₀)²',
    meaning:
      'Có thể xếp hạng bằng bình phương khoảng cách. Khi khoảng cách bằng nhau, Lab ưu tiên điểm nhập trước. k lẻ giúp tránh hòa giữa hai lớp.',
    example:
      'Với k = 3, ba điểm gần nhất có nhãn B, A, B. Điểm hỏi được xếp vào B với hai phiếu. Hai phần ba là tỉ lệ phiếu trong nhóm này.',
    strength: 'Thêm mẫu mới ngay, không cần huấn luyện lại một bộ trọng số.',
    limit:
      'Mỗi truy vấn cần xét nhiều mẫu. Thang đo của các trục và giá trị k đều ảnh hưởng đến kết quả.',
    use: 'Gợi ý nhãn cho một mẫu mới dựa trên những mẫu tương tự đã biết.',
  },
  'linear-regression': {
    principle:
      'Tìm đường thẳng ŷ = wx + b sao cho dự đoán gần các điểm quan sát. Mỗi vòng học điều chỉnh độ dốc và hệ số chặn theo hướng giảm sai số.',
    formula: 'MSE = Σᵢ (ŷᵢ − yᵢ)² / n',
    meaning:
      'Lấy trung bình bình phương sai số của n điểm. Lab dùng x/5 để cập nhật ổn định hơn rồi hiển thị hệ số trên trục x gốc.',
    example:
      'Hai điểm có giá trị thật 2 và 5. Đường thẳng dự đoán 3 và 3. MSE là (1² + 2²) / 2 = 2,5.',
    strength: 'Dễ giải thích mức thay đổi của giá trị dự đoán khi x tăng một đơn vị.',
    limit:
      'Đường thẳng khó mô tả quan hệ cong. Bình phương sai số làm điểm ngoại lệ ảnh hưởng mạnh.',
    use: 'Ước lượng một đại lượng liên tục như thời gian xử lý theo kích thước đầu vào trong vùng gần tuyến tính.',
  },
  'logistic-regression': {
    principle:
      'Kết hợp hai tọa độ thành điểm số z = wx + vy + b, sau đó dùng hàm sigmoid để ước tính xác suất thuộc lớp B. Lab cập nhật trọng số bằng gradient của log loss.',
    formula: 'P(B) = 1 / (1 + exp(−z))',
    meaning:
      'Ngưỡng quyết định là 0,5. Khi z ≥ 0, mô hình chọn B. Các điểm với z = 0 nằm trên đường phân tách.',
    example:
      'Nếu z = 0 thì P(B) = 0,5. Tăng z lên 1 cho xác suất khoảng 0,731. Cả hai trường hợp đều được dự đoán là B.',
    strength: 'Sau khi học, mỗi truy vấn chỉ cần tính điểm số và một lần sigmoid.',
    limit: 'Đường phân tách tuyến tính khó bao quanh một cụm nằm giữa lớp còn lại.',
    use: 'Phân loại hai nhãn khi cần cả điểm xác suất lẫn quyết định cuối cùng.',
  },
  'gradient-descent': {
    principle:
      'Tính độ dốc của hàm mất mát tại vị trí hiện tại. Đi ngược hướng dốc một đoạn tỉ lệ với tốc độ học η, sau đó tính lại độ dốc.',
    formula: 'w′ = w − η · 2a(w − c)',
    meaning:
      'Lab dùng J(w) = a(w − c)² có cực tiểu tại c. Khi 0 < ηa < 1, khoảng cách tới c giảm sau mỗi bước với w khác c.',
    example:
      'Chọn a = 1, c = 1, w = −3 và η = 0,15. Độ dốc là −8 nên w mới bằng −3 + 1,2 = −1,8. Giá trị J giảm từ 16 xuống 7,84.',
    strength: 'Có thể tiến dần tới cực tiểu chỉ nhờ thông tin đạo hàm tại chỗ.',
    limit:
      'Tốc độ học quá nhỏ làm chậm hội tụ. Bước quá lớn có thể gây dao động hoặc vượt miền hiển thị.',
    use: 'Tối ưu trọng số của mô hình hồi quy và nhiều mô hình học máy khác.',
  },
  'neural-network': {
    principle:
      'Mỗi nơ-ron ẩn kẻ một đường thẳng, rồi dùng hàm tanh để nén kết quả về khoảng từ −1 đến 1. Nơ-ron đầu ra cộng các kết quả theo trọng số u. Nhiều đường thẳng ghép lại thành một ranh giới cong.',
    formula: 'P(B) = σ(Σ uⱼ · tanh(aⱼx/2 + bⱼy + cⱼ) + d)',
    meaning:
      'Lan truyền ngược bắt đầu từ sai số ở đầu ra, rồi tính xem từng trọng số góp bao nhiêu vào sai số đó. Gradient descent dùng kết quả này để chỉnh mọi trọng số cùng lúc.',
    example:
      'Mẫu Vòng tròn với seed 42 có 52 điểm để học và 26 điểm kiểm tra. Sau 100 vòng, một nơ-ron chỉ đoán đúng khoảng 62% điểm kiểm tra. Với bốn nơ-ron, mạng đoán đúng cả 26 điểm.',
    strength: 'Tách được hai lớp mà một đường thẳng không tách nổi, như vòng tròn hoặc chéo góc.',
    limit:
      'Khó giải thích từng trọng số. Kết quả phụ thuộc cách khởi tạo, và quá nhiều nơ-ron có thể học thuộc dữ liệu ít ỏi.',
    use: 'Nhận dạng ảnh, giọng nói, văn bản và các bài toán có quan hệ phức tạp giữa đầu vào với kết quả.',
  },
}
