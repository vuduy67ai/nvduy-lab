import type { Input } from '../inspect/model'
import { stepLabels } from '../arrays/frame'
import { cellName } from '../graph/board'
import { logit, round, sigmoid, trainingPoints } from '../ml/model'
export function predict(input: Input, index: number) {
  const j = index + 1
  const limit = input.type === 'grid' ? input.trace.frames.length : input.frames.length
  if (j >= limit) return null
  function question(prompt: string, answer: string, others: string[], explanation: string) {
    const distractors = [...new Set(others)].filter((x) => x !== answer)
    const options = distractors.slice(0, 2)
    const position =
      (j * 13 + input.id.length * 7 + answer.length + answer.charCodeAt(0)) % (options.length + 1)
    options.splice(position, 0, answer)
    return { prompt, answer, options, explanation }
  }
  function number(prompt: string, n: number, values: number[], why: string) {
    return question(prompt, String(n), values.map(String), why)
  }
  if (input.type === 'passes') {
    const f = input.frames[j]
    const i = f.items.findIndex((v, i) => v.id !== input.frames[index].items[i].id)
    const k = i < 0 ? index % f.items.length : i
    const a = f.items[k].value
    return number(
      'Sau lượt trộn tới, ô có chỉ số ' + k + ' chứa số nào?',
      a,
      [...f.items.map((x) => x.value), a + 1, a + 2],
      'Ghép từng cặp nhóm từ trái qua phải, ta được [' +
        f.items.map((x) => x.value).join(', ') +
        '].',
    )
  }
  if (input.type === 'array') {
    const f = input.frames[j],
      a = f.active[0]
    if (f.kind === 'compare' && input.goal !== undefined) {
      return number(
        'Để tìm ' + input.goal + ', thuật toán sẽ kiểm tra chỉ số nào tiếp theo?',
        a,
        [0, Math.floor((f.items.length - 1) / 2), f.items.length - 1, 1],
        f.message,
      )
    }
    if (f.kind === 'write' && a !== undefined) {
      const value = f.items[a].value
      return number(
        'Số nào được ghi vào ô ' + f.k + ' của mảng đích?',
        value,
        [...f.items.map((x) => x.value), value + 1, value + 2],
        f.message,
      )
    }
    if (f.kind === 'pivot' && f.pivot !== undefined) {
      const value = f.items[f.pivot].value
      return number(
        'Giá trị chốt của đoạn sắp chia là bao nhiêu?',
        value,
        [...f.items.map((x) => x.value), value + 1, value + 2],
        f.message,
      )
    }
    const kinds =
      input.goal !== undefined
        ? (['compare', 'found', 'absent'] as const)
        : input.id === 'merge-sort'
          ? (['compare', 'write', 'merged', 'done'] as const)
          : input.id === 'insertion-sort'
            ? (['compare', 'shift', 'insert', 'done'] as const)
            : (['compare', 'swap', 'done', 'pivot'] as const)
    return question(
      'Thao tác kế tiếp là gì?',
      stepLabels[f.kind],
      kinds.map((k) => stepLabels[k]),
      f.message,
    )
  }
  if (input.type === 'grid') {
    const f = input.trace.frames[j],
      b = input.board
    if (f.phase === 'absent')
      return question(
        'Thuật toán sẽ kết luận gì ở bước tới?',
        'Không có đường',
        ['Đã đến đích', 'Cần mở rộng thêm'],
        'Hết ô có thể đi tới mà chưa gặp đích.',
      )
    const name = (i: number) => cellName(b, i)
    const others = input.trace.frames
      .slice(Math.max(0, j - 2), j + 4)
      .filter((x) => x.cell >= 0)
      .map((x) => name(x.cell))
    const visiting = f.phase === 'visit'
    const rule = {
      bfs: 'BFS lấy ô ở đầu hàng đợi.',
      dfs: 'DFS đi sâu theo nhánh còn mở, quay lui khi gặp ngõ cụt.',
      dijkstra: 'Dijkstra chọn chi phí nhỏ nhất đã biết.',
      'a-star': 'A* ưu tiên chi phí đã đi cộng ước lượng Manhattan.',
    }
    return question(
      visiting ? 'Ô nào được duyệt tiếp theo?' : 'Đường kết quả sẽ đi tiếp qua ô nào?',
      name(f.cell),
      [...others, name(b.start), name(b.goal), 'A1', 'B1'],
      visiting
        ? rule[input.id] + ' Ô ' + name(f.cell) + ' đứng thứ ' + f.count + ' trong thứ tự duyệt.'
        : 'Đi theo đường đã truy vết đến ' +
            name(f.cell) +
            ', tổng chi phí lúc này là ' +
            f.cost +
            '.',
    )
  }
  const f = input.frames[j],
    before = input.frames[index]
  if (f.kind === 'neighbors') {
    if (f.decision !== null)
      return question(
        'Mô hình chọn lớp nào?',
        'AB'[f.decision],
        ['A', 'B'],
        'Có ' + f.a + ' phiếu A và ' + f.b + ' phiếu B. Lớp có nhiều phiếu hơn thắng.',
      )
    const neighbor = f.nearest.at(-1)!
    const p = input.data.points[neighbor]
    return question(
      'Láng giềng kế tiếp bỏ phiếu cho lớp nào?',
      'AB'[p.label],
      ['A', 'B'],
      'Điểm (' +
        round(p.x) +
        ' | ' +
        round(p.y) +
        ') có khoảng cách ' +
        round(f.radius, 3) +
        ' đến điểm hỏi.',
    )
  }
  if (f.kind === 'cluster') {
    const phase = { move: 'Dời tâm', assign: 'Gán cụm', stable: 'Hội tụ', limit: 'Hết vòng' }
    const answer = phase[f.phase as keyof typeof phase]
    return question(
      'Bước phân cụm kế tiếp là gì?',
      answer,
      Object.values(phase),
      f.phase === 'stable'
        ? 'Không có điểm nào đổi nhãn sau lần gán lại.'
        : f.phase === 'assign'
          ? 'Tìm tâm gần nhất cho từng điểm rồi mới dời tâm.'
          : 'Cập nhật tâm bằng ' +
            (input.settings.median ? 'trung vị từng trục.' : 'trung bình của các điểm trong cụm.'),
    )
  }
  if (f.kind === 'binary') {
    const p = sigmoid(logit(f, input.data.query))
    return question(
      'Sau lần cập nhật tới, điểm hỏi thuộc lớp nào?',
      p >= 0.5 ? 'B' : 'A',
      ['A', 'B'],
      'Xác suất lớp B là ' + round(100 * p, 2) + '%. Mô hình chọn B khi xác suất đạt ít nhất 50%.',
    )
  }
  if (f.kind === 'net' && before.kind === 'net') {
    const n = trainingPoints(input.data.points, input.settings).length
    const near = [before.correct, f.correct - 2, f.correct + 2, f.correct - 5, f.correct - 9]
    return number(
      'Sau lần cập nhật tới, mạng đoán đúng bao nhiêu trên ' + n + ' điểm đã học?',
      f.correct,
      near.filter((v) => v >= 0 && v <= n),
      'Số điểm đoán đúng đi từ ' +
        before.correct +
        ' đến ' +
        f.correct +
        ', còn log loss từ ' +
        round(before.loss, 4) +
        ' đến ' +
        round(f.loss, 4) +
        '. Log loss vẫn có thể giảm khi số điểm đúng đứng yên, vì mạng chắc chắn hơn.',
    )
  }
  if ('w' in before && 'w' in f) {
    const delta = f.w - before.w
    const direction = delta === 0 ? 'Giữ nguyên' : delta > 0 ? 'Tăng' : 'Giảm'
    if (f.kind === 'curve' && before.kind === 'curve') {
      const options = [f.w, before.w, 2 * before.w - f.w, f.w + 1, f.w - 1].map((x) => round(x, 4))
      return question(
        'Bước tới đưa w đến giá trị nào? Dùng tối đa 4 chữ số thập phân.',
        options[0],
        options.slice(1),
        'Lấy ' +
          round(before.w, 5) +
          ' trừ ' +
          round(input.settings.rate) +
          ' × (' +
          round(before.slope, 5) +
          '). Kết quả xấp xỉ ' +
          options[0] +
          '.',
      )
    }
    return question(
      'Sau lần cập nhật tới, độ dốc w thay đổi thế nào?',
      direction,
      ['Tăng', 'Giảm', 'Giữ nguyên'],
      'Hệ số w chuyển từ ' +
        round(before.w, 7) +
        ' sang ' +
        round(f.w, 7) +
        ' theo hướng ngược gradient.',
    )
  }
  return null
}
