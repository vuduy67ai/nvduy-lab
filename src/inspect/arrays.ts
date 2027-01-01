import type { Input } from './model'
import { names } from './model'
import type { Language } from './source'

type Arrays = Extract<Input, { type: 'array' | 'passes' }>
const pseudo = {
  'bubble-sort': `@start n ← độ dài(a)
Với end từ n − 1 về 1
  changed ← sai
  Với i từ 0 đến end − 1
    j ← i + 1
    @compare Nếu a[i] > a[j]
      @swap Đổi chỗ a[i] và a[j]
      changed ← đúng
  Nếu chưa đổi chỗ thì dừng
@done Trả về a`,
  'selection-sort': `@start n ← độ dài(a)
Với start từ 0 đến n − 2
  i ← start
  Với j từ start + 1 đến n − 1
    @compare Nếu a[j] < a[i] thì i ← j
  Nếu start ≠ i
    @swap Đổi chỗ a[start] và a[i]
@done Trả về a`,
  'insertion-sort': `@start n ← độ dài(a)
Với end từ 1 đến n − 1
  key ← a[end], i ← end
  Khi i > 0
    j ← i − 1
    @compare Nếu a[j] ≤ key thì dừng
    @shift a[i] ← a[j]
    i ← i − 1
  Nếu i ≠ end
    @insert a[i] ← key
@done Trả về a`,
  'quick-sort': `@start n ← độ dài(a)
Hàm sort_range(lo, hi)
  Nếu lo ≥ hi thì dừng
  @pivot pivot ← a[hi], i ← lo
  Với j từ lo đến hi − 1
    @compare Nếu a[j] ≤ pivot
      @swap Đổi chỗ a[i] và a[j] nếu i ≠ j
      i ← i + 1
  @place Đổi chỗ a[i] và a[hi] nếu i ≠ hi
  sort_range(lo, i − 1)
  sort_range(i + 1, hi)
sort_range(0, n − 1)
@done Trả về a`,
  'merge-sort': `@start n ← độ dài(a), width ← 1
Khi width < n
  out ← danh sách rỗng
  @merging Với từng cặp nhóm rộng width
    i, j ← đầu nhóm trái và phải
    Khi còn phần tử
      @compare Chọn đầu nhỏ hơn, ưu tiên trái khi bằng
      @write Thêm phần tử đã chọn vào out
      Tăng chỉ số của nhóm vừa lấy
  @merged a ← out, width ← 2 × width
@done Trả về a`,
  'linear-search': `@start n ← độ dài(a)
Với i từ 0 đến n − 1
  @compare Nếu a[i] = target
    @found Trả về i
@absent Trả về −1`,
  'binary-search': `@start L ← 0, R ← độ dài(a) − 1
Khi L ≤ R
  M ← ⌊(L + R) / 2⌋
  @compare Nếu a[M] = target
    @found Trả về M
  Nếu a[M] < target thì L ← M + 1
  Ngược lại R ← M − 1
@absent Trả về −1`,
}
const python = {
  'bubble-sort': `    for end in range(n - 1, 0, -1):
        changed = False
        for i in range(end):
            j = i + 1
            @compare if a[i] > a[j]:
                @swap a[i], a[j] = a[j], a[i]
                changed = True
        if not changed:
            break`,
  'selection-sort': `    for start in range(n - 1):
        i = start
        for j in range(start + 1, n):
            @compare if a[j] < a[i]:
                i = j
        if start != i:
            @swap a[start], a[i] = a[i], a[start]`,
  'insertion-sort': `    for end in range(1, n):
        key, i = a[end], end
        while i > 0:
            j = i - 1
            @compare if a[j] <= key:
                break
            @shift a[i] = a[j]
            i -= 1
        if i != end:
            @insert a[i] = key`,
  'quick-sort': `    def sort_range(lo, hi):
        if lo >= hi:
            return
        @pivot pivot, i = a[hi], lo
        for j in range(lo, hi):
            @compare if a[j] <= pivot:
                if i != j:
                    @swap a[i], a[j] = a[j], a[i]
                i += 1
        if i != hi:
            @place a[i], a[hi] = a[hi], a[i]
        sort_range(lo, i - 1)
        sort_range(i + 1, hi)
    sort_range(0, n - 1)`,
  'merge-sort': `    width = 1
    while width < n:
        out = []
        @merging for start in range(0, n, 2 * width):
            mid = min(start + width, n)
            end = min(mid + width, n)
            i, j = start, mid
            while i < mid or j < end:
                @compare left = j == end or (i < mid and a[i] <= a[j])
                @write out.append(a[i] if left else a[j])
                if left:
                    i += 1
                else:
                    j += 1
        @merged a, width = out, width * 2`,
  'linear-search': `    for i in range(n):
        @compare if a[i] == target:
            @found return i`,
  'binary-search': `    L, R = 0, n - 1
    while L <= R:
        M = (L + R) // 2
        @compare if a[M] == target:
            @found return M
        if a[M] < target:
            L = M + 1
        else:
            R = M - 1`,
}
export function arraySource(input: Arrays, lang: Language) {
  const { id } = input
  const a = input.frames[0].items.map((i) => i.value)
  const search = id.endsWith('search')
  const name = names[id]
  const cpp = lang === 'cpp'
  const args =
    (cpp ? '{' + a.join(', ') + '}' : '[' + a.join(', ') + ']') +
    (search && input.type === 'array' ? ', ' + input.goal : '')
  if (lang === 'pseudo') return [pseudo[id], '']
  const target = search ? (cpp ? ', int target' : ', target') : ''
  const end = search ? '@absent return -1' : '@done return a'
  if (lang === 'py')
    return [
      `def ${name}(a${target}):
    @start n = len(a)
${python[id]}
    ${end}`,
      `print(${name}(${args}))`,
    ]
  const t = cpp ? 'int' : 'let',
    swap = (i: string, j: string) =>
      cpp ? `swap(a[${i}], a[${j}]);` : `[a[${i}], a[${j}]] = [a[${j}], a[${i}]];`
  const code = {
    'bubble-sort': `  for (${t} end = n - 1; end > 0; --end) {
    ${cpp ? 'bool' : 'let'} changed = false;
    for (${t} i = 0; i < end; ++i) {
      ${t} j = i + 1;
      @compare if (a[i] > a[j]) {
        @swap ${swap('i', 'j')}
        changed = true;
      }
    }
    if (!changed) break;
  }`,
    'selection-sort': `  for (${t} start = 0; start < n - 1; ++start) {
    ${t} i = start;
    for (${t} j = start + 1; j < n; ++j) {
      @compare if (a[j] < a[i]) i = j;
    }
    if (i != start) {
      @swap ${swap('start', 'i')}
    }
  }`,
    'insertion-sort': `  for (${t} end = 1; end < n; ++end) {
    ${t} key = a[end], i = end;
    while (i > 0) {
      ${t} j = i - 1;
      @compare if (a[j] <= key) break;
      @shift a[i] = a[j];
      i--;
    }
    @insert if (i != end) a[i] = key;
  }`,
    'quick-sort': `  ${cpp ? 'function<void(int, int)> sort_range = [&](int lo, int hi)' : 'function sort_range(lo, hi)'} {
    if (lo >= hi) return;
    @pivot ${t} pivot = a[hi], i = lo;
    for (${t} j = lo; j < hi; ++j) {
      @compare if (a[j] <= pivot) {
        @swap if (i != j) ${swap('i', 'j')}
        ++i;
      }
    }
    @place if (i != hi) ${swap('i', 'hi')}
    sort_range(lo, i - 1);
    sort_range(i + 1, hi);
  }${cpp ? ';' : ''}
  sort_range(0, n - 1);`,
    'merge-sort': `  ${t} width = 1;
  while (width < n) {
    ${cpp ? 'vector<int> out;' : 'const out = [];'}
    @merging for (${t} start = 0; start < n; start += 2 * width) {
      ${t} mid = ${cpp ? '' : 'Math.'}min(start + width, n);
      ${t} end = ${cpp ? '' : 'Math.'}min(mid + width, n);
      ${t} i = start, j = mid;
      while (i < mid || j < end) {
        @compare ${cpp ? 'bool' : 'const'} left = j == end || (i < mid && a[i] <= a[j]);
        @write out.${cpp ? 'push_back' : 'push'}(left ? a[i++] : a[j++]);
      }
    }
    a = out;
    @merged width *= 2;
  }`,
    'linear-search': `  for (${t} i = 0; i < n; ++i) {
    @compare if (a[i] == target)
      @found return i;
  }`,
    'binary-search': `  ${t} L = 0, R = n - 1;
  while (L <= R) {
    ${t} M = ${cpp ? '(L + R) / 2' : 'Math.floor((L + R) / 2)'};
    @compare if (a[M] == target)
      @found return M;
    if (a[M] < target) L = M + 1;
    else R = M - 1;
  }`,
  }
  const start = cpp
    ? `${search ? 'int' : 'vector<int>'} ${name}(vector<int> a${target}) {`
    : `function ${name}(a${target}) {`
  return [
    `${start}
  @start ${t} n = a.${cpp ? 'size()' : 'length'};
${code[id]}
  ${end};
}`,
    cpp
      ? search
        ? `cout << ${name}(${args});`
        : `for (int x : ${name}(${args})) cout << x << " ";`
      : `console.log(${name}(${args}));`,
  ]
}
