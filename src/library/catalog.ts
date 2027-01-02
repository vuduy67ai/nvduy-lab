export const topics = { sorting: 'Sắp xếp', searching: 'Tìm kiếm', graph: 'Đồ thị', ml: 'Học máy' }
export const levels = { basic: 'Cơ bản', medium: 'Trung bình', advanced: 'Nâng cao' }
export const libraryPath = '/thu-vien'

interface Entry {
  name: string
  label: string
  topic: keyof typeof topics
  level: keyof typeof levels
  worst: string
  description: string
  keywords: string
}

// Thời gian trong trường hợp xấu nhất, với dữ liệu thỏa điều kiện đầu vào.
const catalog = {
  'merge-sort': {
    name: 'Merge Sort',
    label: 'Sắp xếp trộn',
    topic: 'sorting',
    level: 'medium',
    worst: 'O(n log n)',
    description: 'Ghép từng cặp dãy đã có thứ tự cho đến khi chỉ còn một dãy.',
    keywords: 'chia để trị gộp hợp nhất ổn định mergesort',
  },
  'bubble-sort': {
    name: 'Bubble Sort',
    label: 'Sắp xếp nổi bọt',
    topic: 'sorting',
    level: 'basic',
    worst: 'O(n²)',
    description: 'Đổi chỗ hai số liền kề để đưa số lớn nhất về cuối dãy.',
    keywords: 'bubblesort hoán đổi ổn định',
  },
  'selection-sort': {
    name: 'Selection Sort',
    label: 'Sắp xếp chọn',
    topic: 'sorting',
    level: 'basic',
    worst: 'O(n²)',
    description: 'Chọn số nhỏ nhất trong phần chưa sắp xếp rồi đưa lên đầu phần đó.',
    keywords: 'selectionsort cực tiểu minimum nhỏ nhất',
  },
  'insertion-sort': {
    name: 'Insertion Sort',
    label: 'Sắp xếp chèn',
    topic: 'sorting',
    level: 'medium',
    worst: 'O(n²)',
    description: 'Chèn từng số vào đúng vị trí trong đoạn đã có thứ tự bên trái.',
    keywords: 'insertionsort xếp bài ổn định',
  },
  'quick-sort': {
    name: 'Quick Sort',
    label: 'Sắp xếp nhanh',
    topic: 'sorting',
    level: 'advanced',
    worst: 'O(n²)',
    description: 'Chọn một số làm chốt, chia dãy thành hai phần rồi sắp xếp từng phần.',
    keywords: 'quicksort pivot phân hoạch chia để trị chốt',
  },
  'linear-search': {
    name: 'Linear Search',
    label: 'Tìm kiếm tuyến tính',
    topic: 'searching',
    level: 'basic',
    worst: 'O(n)',
    description: 'Kiểm tra từng số từ trái sang phải cho đến khi gặp số cần tìm.',
    keywords: 'linearsearch tuần tự duyệt sequential',
  },
  'binary-search': {
    name: 'Binary Search',
    label: 'Tìm kiếm nhị phân',
    topic: 'searching',
    level: 'medium',
    worst: 'O(log n)',
    description: 'So sánh với số ở giữa để loại dần một nửa dãy đã sắp xếp.',
    keywords: 'binarysearch chia đôi tìm nhị phân chia để trị',
  },
  bfs: {
    name: 'BFS',
    label: 'Duyệt theo chiều rộng',
    topic: 'graph',
    level: 'basic',
    worst: 'O(V + E)',
    description: 'Mở rộng từng lớp để tìm đường có ít bước nhất.',
    keywords: 'breadth first search hang doi duyet rong tim duong maze luoi',
  },
  dfs: {
    name: 'DFS',
    label: 'Duyệt theo chiều sâu',
    topic: 'graph',
    level: 'basic',
    worst: 'O(V + E)',
    description: 'Đi sâu vào một nhánh rồi quay lui khi gặp ngõ cụt.',
    keywords: 'depth first search ngan xep duyet sau tim duong maze luoi',
  },
  dijkstra: {
    name: 'Dijkstra',
    label: 'Đường đi chi phí thấp nhất',
    topic: 'graph',
    level: 'medium',
    worst: 'O(V log V)',
    description: 'Chọn ô có chi phí thấp nhất tính từ điểm đầu.',
    keywords: 'trong so duong di ngan nhat tim duong priority queue luoi',
  },
  'a-star': {
    name: 'A*',
    label: 'Tìm đường có định hướng',
    topic: 'graph',
    level: 'advanced',
    worst: 'O(V log V)',
    description: 'Ước lượng quãng đường còn lại để ưu tiên các ô gần đích.',
    keywords: 'a star astar heuristic manhattan trong so tim duong ngan nhat luoi',
  },
  'k-means': {
    name: 'K-Means',
    label: 'Phân cụm dữ liệu',
    topic: 'ml',
    level: 'medium',
    worst: 'O(n·k·t)',
    description: 'Gán điểm vào cụm gần nhất rồi cập nhật vị trí từng tâm.',
    keywords: 'kmeans kmedians k medians clustering phan cum lloyd sse trung binh trung vi',
  },
  knn: {
    name: 'KNN',
    label: 'K láng giềng gần nhất',
    topic: 'ml',
    level: 'basic',
    worst: 'O(n log n)',
    description: 'Dự đoán lớp của một điểm bằng phiếu bầu của các láng giềng gần nhất.',
    keywords: 'k nearest neighbors neighbours phan loai khoang cach knn',
  },
  'linear-regression': {
    name: 'Linear Regression',
    label: 'Hồi quy tuyến tính',
    topic: 'ml',
    level: 'medium',
    worst: 'O(n·t)',
    description: 'Dịch chuyển đường thẳng để giảm sai số dự đoán.',
    keywords: 'du doan mse binh phuong duong thang',
  },
  'logistic-regression': {
    name: 'Logistic Regression',
    label: 'Hồi quy logistic',
    topic: 'ml',
    level: 'advanced',
    worst: 'O(n·t)',
    description: 'Ước tính xác suất thuộc một trong hai lớp và vẽ đường phân chia.',
    keywords: 'sigmoid phan loai xac suat log loss',
  },
  'gradient-descent': {
    name: 'Gradient Descent',
    label: 'Hạ gradient',
    topic: 'ml',
    level: 'medium',
    worst: 'O(t)',
    description: 'Đi theo chiều giảm của hàm mất mát và thử các tốc độ học khác nhau.',
    keywords: 'toi uu dao ham hoi tu cuc tieu do doc ha doc learning rate',
  },
  'neural-network': {
    name: 'Neural Network',
    label: 'Mạng nơ-ron',
    topic: 'ml',
    level: 'advanced',
    worst: 'O(n·h·t)',
    description: 'Ghép vài đường thẳng thành một ranh giới cong để tách hai lớp.',
    keywords:
      'mang no ron nhan tao than kinh mlp perceptron backpropagation lan truyen nguoc lop an tanh deep learning hoc sau phan loai',
  },
} as const satisfies Record<string, Entry>
export type AlgorithmId = keyof typeof catalog
export const graphIds = ['bfs', 'dfs', 'dijkstra', 'a-star'] as const
export type GraphId = (typeof graphIds)[number]
export const mlIds = [
  'k-means',
  'knn',
  'linear-regression',
  'logistic-regression',
  'gradient-descent',
  'neural-network',
] as const
export type MLId = (typeof mlIds)[number]
export type ArrayId = Exclude<AlgorithmId, GraphId | MLId>
export type Algorithm = Entry & { path: string } & (
    | { id: MLId; topic: 'ml' }
    | { id: GraphId; topic: 'graph' }
    | { id: ArrayId; topic: 'sorting' | 'searching' }
  )
export function lookup(id: AlgorithmId): Algorithm {
  const item = catalog[id]
  return { ...item, id, path: '/' + item.topic + '/' + id } as Algorithm
}
export const algorithms = (Object.keys(catalog) as AlgorithmId[]).map(lookup)
export const collections = {
  'Nổi bật': [lookup('bubble-sort'), lookup('a-star'), lookup('k-means')],
  'Mới thêm': [lookup('neural-network'), lookup('knn'), lookup('gradient-descent')],
}
export function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[²]/g, '2')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}
const entries = algorithms.map((item) => ({
  item,
  keys: normalize(
    [item.name, item.label, topics[item.topic], levels[item.level], item.keywords, item.worst].join(
      ' ',
    ),
  ),
}))
export function filterLibrary(query = '', topic = '', level = '') {
  const terms = normalize(query.replace(/a\s*\*/gi, 'astar')).split(' ')
  return entries
    .filter(
      ({ item, keys }) =>
        (!topic || topic === item.topic) &&
        (!level || level === item.level) &&
        terms.every((term) => keys.includes(term)),
    )
    .map((e) => e.item)
}
