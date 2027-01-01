import { names, type Input } from './model'
import type { Language } from './source'

const heapJS = `  const heap = [];
  let serial = 0;
  const before = (a, b) =>
    (a.f - b.f || a.h - b.h || a.order - b.order) < 0;
  function push(u) {
    const h = estimate(u);
    const item = {u, h, f: g[u] + h, order: serial++};
    let i = heap.length;
    while (i > 0) {
      const j = (i - 1) >> 1;
      if (!before(item, heap[j])) break;
      heap[i] = heap[j];
      i = j;
    }
    heap[i] = item;
  }
  function pop() {
    const first = heap[0], last = heap.pop();
    if (heap.length) {
      let i = 0;
      while (2 * i + 1 < heap.length) {
        let j = 2 * i + 1;
        if (j + 1 < heap.length && before(heap[j + 1], heap[j])) j++;
        if (!before(heap[j], last)) break;
        heap[i] = heap[j];
        i = j;
      }
      heap[i] = last;
    }
    return first;
  }`

export function gridSource({ id, board: b }: Extract<Input, { type: 'grid' }>, lang: Language) {
  const astar = id === 'a-star',
    dfs = id === 'dfs',
    bfs = id === 'bfs'
  const fn = names[id]
  const args = `${b.width}, ${b.start}, ${b.goal}`
  const grid = Array.from(
    { length: b.height },
    (_, i) => '  ' + b.cells.slice(i * b.width, (i + 1) * b.width).join(', '),
  ).join(',\n')
  if (lang === 'pseudo')
    return [
      `@ready Đánh dấu điểm đầu, tạo bảng cha
${
  dfs
    ? `Hàm visit(u)
  @visit Đánh dấu đã duyệt u
  Nếu u là đích thì trả về đúng
  Với từng ô v kề u chưa gặp
    Ghi cha của v là u
    Nếu visit(v) đúng thì trả về đúng
  Trả về sai
Gọi visit(start)`
    : bfs
      ? `Đưa start vào hàng đợi
Khi hàng đợi còn ô
  @visit Lấy u ở đầu hàng đợi
  Nếu u là đích thì dừng
  Với từng ô v kề u chưa gặp
    Ghi cha của v là u
    Thêm v vào cuối hàng đợi`
      : `g[start] ← 0, các g khác ← ∞
${astar ? 'h(u) ← khoảng cách Manhattan đến đích' : 'h(u) ← 0'}
Đưa start vào hàng đợi ưu tiên
Khi hàng đợi còn ô
  @visit Lấy ô chưa duyệt u có g + h nhỏ nhất
  Nếu u là đích thì dừng
  Với từng ô v có thể đi từ u
    Nếu g[u] + phí(v) < g[v]
      g[v] ← g[u] + phí(v)
      Ghi cha của v là u
      Đưa v vào hàng đợi ưu tiên`
}
@absent Nếu chưa đến đích thì trả về rỗng
Lần ngược bảng cha rồi đảo đường đi
@path Cộng phí từng ô đi vào, bỏ qua start
@found Trả về đường đi và tổng phí`,
      '',
    ]
  if (lang === 'py') {
    const main = dfs
      ? `    def visit(u):
        @visit seen.add(u)
        if u == goal:
            return True
        for v in neighbors(u):
            if v not in seen:
                parent[v] = u
                if visit(v):
                    return True
        return False
    visit(start)`
      : bfs
        ? `    queue = deque([start])
    while queue:
        @visit u = queue.popleft()
        seen.add(u)
        if u == goal:
            break
        for v in neighbors(u):
            if v not in parent:
                parent[v] = u
                queue.append(v)`
        : `    g = [float("inf")] * len(cells)
    g[start] = 0
    heap = []
    def push(u):
        h = ${astar ? 'abs(u % w - goal % w) + abs(u // w - goal // w)' : '0'}
        heappush(heap, (g[u] + h, h, next(serial), u))
    serial = count()
    push(start)
    while heap:
        f, h, _, u = heappop(heap)
        if u in seen:
            continue
        @visit seen.add(u)
        if u == goal:
            break
        for v in neighbors(u):
            if v not in seen and g[u] + cells[v] < g[v]:
                g[v] = g[u] + cells[v]
                parent[v] = u
                push(v)`
    return [
      `${bfs ? 'from collections import deque\n' : dfs ? '' : 'from heapq import heappush, heappop\nfrom itertools import count\n'}def ${fn}(cells, w, start, goal):
    @ready parent, seen = {start: -1}, set()
    def neighbors(u):
        for d in (-w, 1, w, -1):
            v = u + d
            if not (0 <= v < len(cells) and cells[v]):
                continue
            if abs(v % w - u % w) + abs(v // w - u // w) == 1:
                yield v
${main}
    if goal not in seen:
        @absent return [], 0
    path, u = [], goal
    while u != -1:
        path.append(u)
        u = parent[u]
    path.reverse()
    cost = 0
    for u in path[1:]:
        @path cost += cells[u]
    @found return path, cost`,
      `cells = [
${grid}
]
print(${fn}(cells, ${args}))`,
    ]
  }
  if (lang === 'js') {
    const main = dfs
      ? `  function visit(u) {
    @visit seen.add(u);
    if (u === goal) return true;
    for (const v of neighbors(u)) {
      if (seen.has(v)) continue;
      parent[v] = u;
      if (visit(v)) return true;
    }
    return false;
  }
  visit(start);`
      : bfs
        ? `  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    @visit const u = queue[head];
    seen.add(u);
    if (u === goal) break;
    for (const v of neighbors(u)) {
      if (parent[v] !== -2) continue;
      parent[v] = u;
      queue.push(v);
    }
  }`
        : `  const g = Array(cells.length).fill(Infinity);
  g[start] = 0;
  const estimate = u => ${astar ? 'Math.abs(u % w - goal % w) + Math.abs(row(u) - row(goal))' : '0'};
${heapJS}
  push(start);
  while (heap.length) {
    const {u, f, h} = pop();
    if (seen.has(u)) continue;
    @visit seen.add(u);
    if (u === goal) break;
    for (const v of neighbors(u)) {
      if (seen.has(v) || g[u] + cells[v] >= g[v]) continue;
      g[v] = g[u] + cells[v];
      parent[v] = u;
      push(v);
    }
  }`
    return [
      `function ${fn}(cells, w, start, goal) {
  @ready const parent = Array(cells.length).fill(-2);
  parent[start] = -1;
  const seen = new Set();
  const row = u => Math.floor(u / w);
  function neighbors(u) {
    return [u - w, u + 1, u + w, u - 1].filter(v =>
      cells[v] && Math.abs(v % w - u % w) +
      Math.abs(row(v) - row(u)) === 1);
  }
${main}
  @absent if (!seen.has(goal)) return [[], 0];
  const path = [];
  for (let u = goal; u !== -1; u = parent[u]) path.push(u);
  path.reverse();
  let cost = 0;
  for (const u of path.slice(1)) {
    @path cost += cells[u];
  }
  @found return [path, cost];
}`,
      `const cells = [
${grid}
];
console.log(${fn}(cells, ${args}));`,
    ]
  }
  const main = dfs
    ? `  function<bool(int)> visit = [&](int u) {
    @visit seen[u] = true;
    if (u == goal) return true;
    for (int v : neighbors(u)) {
      if (seen[v]) continue;
      parent[v] = u;
      if (visit(v)) return true;
    }
    return false;
  };
  visit(start);`
    : bfs
      ? `  queue<int> q;
  q.push(start);
  while (!q.empty()) {
    @visit int u = q.front();
    q.pop();
    seen[u] = true;
    if (u == goal) break;
    for (int v : neighbors(u)) {
      if (parent[v] != -2) continue;
      parent[v] = u;
      q.push(v);
    }
  }`
      : `  vector<int> g(n, INT_MAX);
  g[start] = 0;
  using Entry = tuple<int, int, int, int>;
  priority_queue<Entry, vector<Entry>, greater<Entry>> heap;
  int serial = 0;
  auto push = [&](int u) {
    int h = ${astar ? 'abs(u % w - goal % w) + abs(u / w - goal / w)' : '0'};
    heap.emplace(g[u] + h, h, serial++, u);
  };
  push(start);
  while (!heap.empty()) {
    auto [f, h, order, u] = heap.top();
    heap.pop();
    if (seen[u]) continue;
    @visit seen[u] = true;
    if (u == goal) break;
    for (int v : neighbors(u)) {
      if (seen[v] || g[u] + cells[v] >= g[v]) continue;
      g[v] = g[u] + cells[v];
      parent[v] = u;
      push(v);
    }
  }`
  return [
    `pair<vector<int>, int> ${fn}(
    vector<int> cells, int w, int start, int goal) {
  @ready int n = cells.size();
  vector<int> parent(n, -2);
  parent[start] = -1;
  vector<bool> seen(n);
  auto neighbors = [&](int u) {
    vector<int> out;
    for (int v : {u-w, u+1, u+w, u-1})
      if (v >= 0 && v < n && cells[v] &&
          abs(v % w - u % w) + abs(v / w - u / w) == 1)
        out.push_back(v);
    return out;
  };
${main}
  @absent if (!seen[goal]) return {{}, 0};
  vector<int> path;
  for (int u = goal; u != -1; u = parent[u]) path.push_back(u);
  reverse(path.begin(), path.end());
  int cost = 0;
  for (int u : path) {
    @path if (u != start) cost += cells[u];
  }
  @found return {path, cost};
}`,
    `vector<int> cells = {
${grid}
};
auto [path, cost] = ${fn}(cells, ${args});
for (int u : path) cout << u << ' ';
cout << "| " << cost;`,
  ]
}
