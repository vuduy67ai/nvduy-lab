import { names, type Input } from './model'
import { trainingPoints } from '../ml/model'
import type { Language } from './source'
type Model = Extract<Input, { type: 'model' }>
function pseudocode({ id, settings: s }: Model) {
  switch (id) {
    case 'k-means':
      return `@ready Chọn k điểm đầu làm tâm ban đầu
Lặp tối đa 100 vòng
  @assign Gán mỗi điểm cho tâm gần nhất theo ${s.median ? 'L1' : 'Euclid'}
  Nếu nhãn không đổi kể từ vòng trước
    @stable Trả về tâm và nhãn
  Với từng cụm có điểm
    @move Tâm ← ${s.median ? 'trung vị' : 'trung bình'} theo từng trục
@limit Trả về tâm và nhãn`
    case 'knn':
      return `@ready Sắp xếp điểm theo khoảng cách tới q
A ← 0, B ← 0
Với k điểm đầu theo thứ tự gần nhất
  @neighbor Tăng số phiếu cho lớp của điểm
@vote Trả về lớp có nhiều phiếu hơn`
    case 'neural-network':
      return `@ready Gán ngẫu nhiên trọng số a, b, c, u cho ${s.hidden} nơ-ron, độ lệch d ← 0
Với t từ 0 đến giới hạn
  Với từng điểm (x, y) có nhãn L
    h[j] ← tanh(a[j]·x/2 + b[j]·y + c[j])
    p ← sigmoid(tổng u[j]·h[j] + d)
    sai ← p − L
    ngược[j] ← sai × u[j] × (1 − h[j]²)
    Cộng dồn gradient của u, d, a, b, c
  @stable Nếu gradient trung bình đủ nhỏ thì dừng
  @limit Nếu hết số vòng thì dừng
  @update Mỗi trọng số ← trọng số − rate × gradient
Trả về các trọng số`
    case 'gradient-descent':
      return `@ready Nhận w ban đầu, hệ số a, target, rate
Với t từ 0 đến giới hạn
  slope ← 2 × a × (w − target)
  @outside Nếu |w| > 5 thì dừng
  @stable Nếu t > 0 và |slope| < 0,0001 thì dừng
  @cycle Nếu w lặp lại sau 2 bước thì dừng
  @limit Nếu hết số vòng thì dừng
  @update w ← w − rate × slope
Trả về w`
    default:
      return `@ready Khởi tạo các hệ số bằng 0
Với t từ 0 đến giới hạn
  ${id === 'linear-regression' ? 'Chuẩn hóa x bằng cách chia cho 5' : 'Tính xác suất bằng sigmoid'}
  Tính gradient trung bình của ${id === 'linear-regression' ? 'MSE' : 'log loss'}
  @stable Nếu t > 0 và độ lớn gradient < 0,0001 thì dừng
  @limit Nếu hết số vòng thì dừng
  @update Hệ số ← hệ số − rate × gradient
Trả về các hệ số trên trục ban đầu`
  }
}
function cluster(lang: Language, median: boolean) {
  if (lang === 'py')
    return `from statistics import ${median ? 'median' : 'mean'}

def cluster(points, k):
    @ready centers = points[:k]
    labels = []
    def distance(p, c):
        return ${median ? 'abs(p[0]-c[0]) + abs(p[1]-c[1])' : '(p[0]-c[0])**2 + (p[1]-c[1])**2'}
    for t in range(1, 101):
        @assign new = [min(range(k), key=lambda i: distance(p, centers[i])) for p in points]
        if new == labels:
            @stable return centers, labels
        labels = new
        groups = [[] for _ in centers]
        for p, i in zip(points, labels):
            groups[i].append(p)
        for i, group in enumerate(groups):
            if group:
                @move centers[i] = [${median ? 'median' : 'mean'}(axis) for axis in zip(*group)]
    @limit return centers, labels`
  if (lang === 'js')
    return `function cluster(points, k) {
  @ready const centers = points.slice(0, k);
  let labels = [];
  const distance = (p, c) =>
    ${median ? 'Math.abs(p[0]-c[0]) + Math.abs(p[1]-c[1])' : '(p[0]-c[0])**2 + (p[1]-c[1])**2'};
  function center(a) {
    ${
      median
        ? `a.sort((x,y) => x-y);
    const n = a.length;
    return (a[(n-1)>>1] + a[n>>1]) / 2;`
        : `return a.reduce((s,x) => s+x, 0) / a.length;`
    }
  }
  for (let t = 1; t <= 100; ++t) {
    @assign const next = points.map(p => centers.reduce(
      (i,c,j) => distance(p,c) < distance(p,centers[i]) ? j : i, 0));
    if (next.every((v,i) => v === labels[i]))
      @stable return [centers, labels];
    labels = next;
    const groups = centers.map(() => []);
    points.forEach((p,i) => groups[labels[i]].push(p));
    groups.forEach((group,i) => {
      if (group.length)
        @move centers[i] = [0,1].map(j => center(group.map(p => p[j])));
    });
  }
  @limit return [centers, labels];
}`
  return `using Point = array<double, 2>;
pair<vector<Point>, vector<int>> cluster(vector<Point> points, int k) {
  @ready vector<Point> centers(points.begin(), points.begin()+k);
  vector<int> labels;
  auto distance = [](Point p, Point c) {
    double x = p[0]-c[0], y = p[1]-c[1];
    return ${median ? 'abs(x) + abs(y)' : 'x*x + y*y'};
  };
  auto center = [](vector<double> axis) {
    int n = axis.size();
    ${
      median
        ? `sort(axis.begin(), axis.end());
    return (axis[(n-1)/2] + axis[n/2]) / 2;`
        : `return accumulate(axis.begin(), axis.end(), 0.0) / n;`
    }
  };
  for (int t = 1; t <= 100; ++t) {
    vector<int> next;
    vector<array<vector<double>, 2>> groups(k);
    for (auto p : points) {
      int i = 0;
      for (int j = 1; j < k; j++)
        if (distance(p,centers[j]) < distance(p,centers[i])) i = j;
      @assign next.push_back(i);
      for (int j : {0,1}) groups[i][j].push_back(p[j]);
    }
    @stable if (next == labels) return {centers, labels};
    labels = next;
    for (int i = 0; i < k; ++i)
      if (!groups[i][0].empty())
        for (int j : {0,1})
          @move centers[i][j] = center(groups[i][j]);
  }
  @limit return {centers, labels};
}`
}
function knn(lang: Language) {
  if (lang === 'py')
    return `def knn(points, q, k):
    def distance(p):
        return (p[0] - q[0])**2 + (p[1] - q[1])**2
    @ready order = sorted(points, key=distance)
    A = B = 0
    for x, y, label in order[:k]:
        @neighbor A, B = A + (1 - label), B + label
    @vote return "B" if B > A else "A"`
  if (lang === 'js')
    return `function knn(points, q, k) {
  const dist = p => (p[0]-q[0])**2 + (p[1]-q[1])**2;
  @ready const order = [...points].sort((a,b) => dist(a) - dist(b));
  let A = 0, B = 0;
  for (const [x,y,label] of order.slice(0,k)) {
    @neighbor label ? ++B : ++A;
  }
  @vote return B > A ? "B" : "A";
}`
  return `char knn(vector<array<double, 3>> points, array<double, 2> q, int k) {
  auto dist = [&](auto p) {
    double x = p[0]-q[0], y = p[1]-q[1];
    return x*x + y*y;
  };
  @ready stable_sort(points.begin(), points.end(),
    [&](auto a, auto b) { return dist(a) < dist(b); });
  int A = 0, B = 0;
  for (int i = 0; i < k; ++i)
    @neighbor points[i][2] ? ++B : ++A;
  @vote return B > A ? 'B' : 'A';
}`
}
function descend(lang: Language) {
  if (lang === 'py')
    return `def descend(w, a, target, rate, steps):
    @ready prev = older = None
    for t in range(steps + 1):
        slope = 2*a*(w - target)
        @outside if abs(w) > 5:
            break
        @stable if t and abs(slope) < 1e-4:
            break
        @cycle if t >= 2 and abs(w - older) < 1e-10:
            break
        @limit if t == steps:
            break
        older, prev = prev, w
        @update w -= rate * slope
    return w`
  const cpp = lang === 'cpp',
    d = cpp ? 'double' : 'let',
    abs = cpp ? 'abs' : 'Math.abs'
  return `${cpp ? 'double descend(double w, double a, double target, double rate, int steps)' : 'function descend(w, a, target, rate, steps)'} {
  @ready ${d} prev = 0, older = 0;
  for (${cpp ? 'int' : 'let'} t = 0; t <= steps; ++t) {
    ${d} slope = 2*a*(w - target);
    @outside if (${abs}(w) > 5) break;
    @stable if (t && ${abs}(slope) < 1e-4) break;
    @cycle if (t >= 2 && ${abs}(w - older) < 1e-10) break;
    @limit if (t == steps) break;
    older = prev;
    prev = w;
    @update w -= rate * slope;
  }
  return w;
}`
}
function fit(lang: Language, binary: boolean) {
  const name = binary ? 'logistic_fit' : 'linear_fit'
  if (lang === 'py')
    return `from math import hypot, exp

def ${name}(points, rate, steps):
    @ready w = v = b = 0.0
    n = len(points)
    for t in range(steps + 1):
        dx = dy = db = 0.0
        for x, y${binary ? ', label' : ''} in points:
            ${
              binary
                ? `z = w*x + v*y + b
            p = 1/(1+exp(-z)) if z >= 0 else exp(z)/(1+exp(z))
            delta = p - label
            dy += delta*y`
                : `x /= 5
            delta = 2*(w*x + b - y)`
            }
            dx += delta*x
            db += delta
        @stable if t and hypot(dx, dy, db)/n < 1e-4:
            break
        @limit if t == steps:
            break
        @update w -= rate*dx/n
${binary ? '        v -= rate*dy/n\n' : ''}        b -= rate*db/n
    return ${binary ? 'w, v, b' : 'w/5, b'}`
  const cpp = lang === 'cpp',
    d = cpp ? 'double' : 'let',
    exp = cpp ? 'exp' : 'Math.exp'
  return `${cpp ? `vector<double> ${name}(vector<array<double, ${binary ? 3 : 2}>> points, double rate, int steps)` : `function ${name}(points, rate, steps)`} {
  @ready ${d} w = 0, v = 0, b = 0;
  ${cpp ? 'int n = points.size()' : 'const n = points.length'};
  for (${cpp ? 'int' : 'let'} t = 0; t <= steps; ++t) {
    ${d} dx = 0, dy = 0, db = 0;
    for (${cpp ? 'auto' : 'let'} [x, y${binary ? ', label' : ''}] ${cpp ? ':' : 'of'} points) {
      ${
        binary
          ? `${d} z = w*x + v*y + b;
      ${d} p = z >= 0 ? 1/(1+${exp}(-z)) : ${exp}(z)/(1+${exp}(z));
      ${d} delta = p - label;
      dy += delta*y;`
          : `x /= 5;
      ${d} delta = 2*(w*x + b - y);`
      }
      dx += delta*x;
      db += delta;
    }
    @stable if (t && ${cpp ? '' : 'Math.'}hypot(dx,dy,db)/n < 1e-4) break;
    @limit if (t == steps) break;
    @update w -= rate*dx/n;
${binary ? '    v -= rate*dy/n;\n' : ''}    b -= rate*db/n;
  }
  return ${cpp ? '{' : '['}${binary ? 'w, v, b' : 'w/5, b'}${cpp ? '}' : ']'};
}`
}
function neural(lang: Language) {
  if (lang === 'py')
    return `from math import exp, sqrt, tanh

def neural_fit(points, h, rate, steps):
    state, w = 8, []
    for i in range(4*h):
        state = state*48271 % 2147483647
        w.append(2*state/2147483647 - 1)
    @ready w.append(0.0)
    n = len(points)
    for t in range(steps + 1):
        g = [0.0]*len(w)
        for x, y, label in points:
            z, out = w[-1], []
            for j in range(h):
                a, b, c, u = w[4*j:4*j+4]
                out.append(tanh(a*x/2 + b*y + c))
                z += u*out[j]
            p = 1/(1+exp(-z)) if z >= 0 else exp(z)/(1+exp(z))
            delta = p - label
            for j in range(h):
                back = delta*w[4*j+3]*(1 - out[j]**2)
                g[4*j] += back*x/2
                g[4*j+1] += back*y
                g[4*j+2] += back
                g[4*j+3] += delta*out[j]
            g[-1] += delta
        @stable if t and sqrt(sum(v*v for v in g))/n < 1e-4:
            break
        @limit if t == steps:
            break
        @update w = [v - rate*d/n for v, d in zip(w, g)]
    return w`
  const cpp = lang === 'cpp',
    d = cpp ? 'double' : 'let',
    i = cpp ? 'int' : 'let',
    m = cpp ? '' : 'Math.'
  return `${cpp ? 'vector<double> neural_fit(vector<array<double, 3>> points, int h, double rate, int steps)' : 'function neural_fit(points, h, rate, steps)'} {
  ${cpp ? 'long long state = 8' : 'let state = 8'};
  ${cpp ? 'vector<double> w' : 'const w = []'};
  for (${i} i = 0; i < 4*h; ++i) {
    state = state*48271 % 2147483647;
    w.${cpp ? 'push_back' : 'push'}(2${cpp ? '.0' : ''}*state/2147483647 - 1);
  }
  @ready w.${cpp ? 'push_back' : 'push'}(0);
  const ${cpp ? 'int ' : ''}n = points.${cpp ? 'size()' : 'length'};
  for (${i} t = 0; t <= steps; ++t) {
    ${cpp ? 'vector<double> g(4*h+1), out(h)' : 'const g = w.map(() => 0), out = []'};
    for (${cpp ? 'auto' : 'const'} [x, y, label] ${cpp ? ':' : 'of'} points) {
      ${d} z = w[4*h];
      for (${i} j = 0; j < h; ++j) {
        out[j] = ${m}tanh(w[4*j]*x/2 + w[4*j+1]*y + w[4*j+2]);
        z += w[4*j+3]*out[j];
      }
      ${d} p = z >= 0 ? 1/(1+${m}exp(-z)) : ${m}exp(z)/(1+${m}exp(z));
      ${d} delta = p - label;
      for (${i} j = 0; j < h; ++j) {
        ${d} back = delta*w[4*j+3]*(1 - out[j]*out[j]);
        g[4*j] += back*x/2;
        g[4*j+1] += back*y;
        g[4*j+2] += back;
        g[4*j+3] += delta*out[j];
      }
      g[4*h] += delta;
    }
    ${d} size = 0;
    for (${d} v ${cpp ? ':' : 'of'} g) size += v*v;
    @stable if (t && ${m}sqrt(size)/n < 1e-4) break;
    @limit if (t == steps) break;
    @update for (${i} i = 0; i <= 4*h; ++i) w[i] -= rate*g[i]/n;
  }
  return w;
}`
}
export function learningSource(input: Model, lang: Language) {
  if (lang === 'pseudo') return [pseudocode(input), '']
  const { id, settings: s } = input
  const { query } = input.data
  const points = trainingPoints(input.data.points, s)
  const cpp = lang === 'cpp',
    py = lang === 'py',
    fn = names[id]
  const list = (xs: number[]) => (cpp ? '{' : '[') + xs.join(', ') + (cpp ? '}' : ']')
  const labeled = ['knn', 'logistic-regression', 'neural-network'].includes(id),
    curve = id === 'gradient-descent'
  const clusterMode = id === 'k-means'
  const code = clusterMode
    ? cluster(lang, s.median)
    : id === 'knn'
      ? knn(lang)
      : curve
        ? descend(lang)
        : id === 'neural-network'
          ? neural(lang)
          : fit(lang, labeled)
  const args = curve
    ? [query.x, s.curvature, s.target, s.rate, s.steps]
    : clusterMode
      ? ['points', s.k]
      : id === 'knn'
        ? ['points', list([query.x, query.y]), s.k]
        : id === 'neural-network'
          ? ['points', s.hidden, s.rate, s.steps]
          : ['points', s.rate, s.steps]
  const call = fn + '(' + args.join(', ') + ')'
  const raw = points.map((p) => '  ' + list(labeled ? [p.x, p.y, p.label] : [p.x, p.y])).join(',\n')
  const sample = curve
    ? ''
    : `${cpp ? `vector<array<double, ${labeled ? 3 : 2}>> ` : py ? '' : 'const '}points = ${cpp ? '{' : '['}
${raw}
${cpp ? '};' : py ? ']' : '];'}
`
  const run = py
    ? `print(${call})`
    : !cpp
      ? `console.log(${call});`
      : curve || id === 'knn'
        ? `cout << ${call};`
        : clusterMode
          ? `auto [centers, labels] = ${call};
for (auto p : centers) cout << p[0] << " " << p[1] << endl;
for (int i : labels) cout << i << " ";`
          : `for (double x : ${call}) cout << x << " ";`
  return [code, sample + run]
}
