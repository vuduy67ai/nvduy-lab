import { describe, it, expect } from 'vitest'
import { mlIds } from '../src/library/catalog'
import {
  clusters,
  dataset,
  defaults,
  descent,
  evaluate,
  fit,
  hiddenSizes,
  isTest,
  largestK,
  neighbors,
  netScore,
  network,
  score,
  sigmoid,
  sourceFor,
  startData,
  train,
  trainingPoints,
  type Sample,
  type Settings,
} from '../src/ml/model'
import { chord, margin, sampleGrid, trace } from '../src/ml/Region'

const dot = (x: number, y = 0, label: 0 | 1 = 0): Sample => ({ x, y, label })
describe('Dữ liệu học máy', () => {
  it('mẫu tái tạo được từ seed, có đủ hai lớp và không vượt miền vẽ', () => {
    for (const type of ['cluster', 'binary', 'line'] as const) {
      const data = dataset(type, 0)
      expect(data).toEqual(dataset(type, 0))
      expect(data.points).not.toEqual(dataset(type, 1).points)
      expect(data.points.every((p) => Math.abs(p.x) < 5 && Math.abs(p.y) < 2.5)).toBe(true)
    }
    expect(dataset('binary').points.filter((p) => p.label)).toHaveLength(22)
  })
  it('mọi thí nghiệm có bước đầu, kết thúc và có thể tua lại', () => {
    for (const id of mlIds) {
      const data = dataset(sourceFor[id])
      const orig = structuredClone(data)
      const frames = train(id, data, defaults(id))
      expect(frames[0].phase).toBe('ready')
      expect(['limit', 'stable', 'vote']).toContain(frames.at(-1)!.phase)
      expect(train(id, data, defaults(id))).toEqual(frames)
      expect(data).toEqual(orig)
    }
  })
})
describe('K-Means và K-Medians', () => {
  it('tách gán điểm, dời tâm, hội tụ và giữ nguyên khung trước', () => {
    const frames = clusters([dot(0), dot(9), dot(1), dot(8)], 2)
    expect(frames.map((f) => f.phase)).toEqual(['ready', 'assign', 'move', 'stable'])
    expect(frames[1].centers.map((c) => c.x)).toEqual([0, 9])
    expect(frames.at(-1)).toMatchObject({
      loss: 1,
      labels: [0, 1, 0, 1],
      centers: [
        { x: 0.5, y: 0 },
        { x: 8.5, y: 0 },
      ],
    })
  })
  it('trung vị theo trục khác trung bình khi có điểm ở xa', () => {
    const points = [dot(0, 2), dot(1, 0), dot(8, -1)]
    expect(clusters(points, 1, true).at(-1)).toMatchObject({ centers: [{ x: 1, y: 0 }], loss: 11 })
    expect(clusters(points, 1).at(-1)!.centers[0].x).toBe(3)
    expect(clusters([dot(1), dot(1)], 2).at(-1)).toMatchObject({
      phase: 'stable',
      loss: 0,
      labels: [0, 0],
      centers: [{ x: 1 }, { x: 1 }],
    })
    expect(() => clusters(points, 4)).toThrow()
  })
  it('SSE và L1 không tăng qua 280 lần chạy với số cụm từ 2 đến 8', () => {
    for (let seed = 1; seed <= 20; seed++)
      for (let k = 2; k <= 8; k++)
        for (const median of [false, true]) {
          const points = dataset('cluster', seed, k).points
          const frames = clusters(points, k, median)
          expect(frames.at(-1)!.phase).toBe('stable')
          expect(frames.every((f, i) => i === 0 || f.loss <= frames[i - 1].loss + 1e-9)).toBe(true)
        }
  })
})
describe('KNN', () => {
  it('ưu tiên thứ tự nhập khi bằng khoảng cách, bỏ phiếu theo đa số', () => {
    const pts = [dot(-1), dot(1, 0, 1), dot(2, 0, 1), dot(-2)]
    expect(neighbors(pts, dot(0), 1).at(-1)!.decision).toBe(0)
    const frames = neighbors(pts, dot(0), 3)
    expect(frames.map((f) => f.radius)).toEqual([0, 1, 1, 2, 2])
    expect(frames.at(-1)).toMatchObject({ nearest: [0, 1, 2], a: 1, b: 2, decision: 1 })
    expect(() => neighbors(pts, dot(0), 2)).toThrow()
    expect(() => neighbors(pts, dot(0), 5)).toThrow()
  })
  it('mẫu 42 có 3 phiếu A và 2 phiếu B', () => {
    const { points, query } = dataset('binary')
    expect(neighbors(points, query, 5).at(-1)).toMatchObject({ a: 3, b: 2, decision: 0 })
  })
})
describe('Hồi quy', () => {
  it('xấp xỉ đường thẳng đã biết và trả về hệ số theo thang đo x gốc', () => {
    const pts = [-4, -2, 0, 2, 4].map((x) => dot(x, 0.4 * x + 0.25))
    const frames = fit(pts, false, 0.3, 200)
    const final = frames.at(-1)!
    expect(final.w).toBeCloseTo(0.4, 3)
    expect(final.b).toBeCloseTo(0.25, 3)
    expect(final.phase).toBe('stable')
    expect(final.loss).toBeLessThan(1e-7)
    expect(frames.every((f, i) => !i || f.loss <= frames[i - 1].loss)).toBe(true)
  })
  it('dữ liệu trùng tọa độ và tốc độ học tối đa vẫn hữu hạn', () => {
    const pts = [dot(4.9, 2.4), dot(4.9, -1.5)]
    const frames = fit(pts, false, 0.5, 200)
    expect(
      frames.every(
        (f, i) => Number.isFinite(f.loss) && (!i || f.loss <= frames[i - 1].loss + 1e-10),
      ),
    ).toBe(true)
    expect(() => fit([], true, 0.1, 10)).toThrow()
  })
  it('đánh giá log loss, ngưỡng phân lớp và xác suất tại truy vấn', () => {
    expect(sigmoid(-1000)).toBe(0)
    expect(sigmoid(1000)).toBe(1)
    const { points, query } = dataset('binary')
    const frames = fit(points, true, 0.5, 60),
      final = frames.at(-1)!
    expect(frames[0].loss).toBeCloseTo(Math.log(2), 12)
    expect(frames[0].correct).toBe(22)
    expect(final.loss).toBeLessThan(0.27)
    expect(final.correct).toBe(37)
    expect(sigmoid(score(final, query))).toBeCloseTo(0.748, 3)
    expect(frames.every((f, i) => !i || f.loss <= frames[i - 1].loss)).toBe(true)
  })
})
describe('Gradient Descent', () => {
  const params = defaults('gradient-descent')
  it('đi ngược đạo hàm và đến cực tiểu', () => {
    const frames = descent(-2, params)
    expect(frames[0]).toMatchObject({ slope: -6, loss: 9 })
    expect(frames[1].w).toBeCloseTo(-1.1)
    expect(frames.at(-1)!.phase).toBe('stable')
    expect(frames.at(-1)!.w).toBeCloseTo(1, 3)
    expect(descent(1, params).at(-1)!.loss).toBe(0)
  })
  it('phân biệt dao động, vượt miền và hết vòng lặp', () => {
    expect(descent(-2, { ...params, rate: 1 }).at(-1)).toMatchObject({
      phase: 'cycle',
      w: -2,
      iteration: 2,
    })
    expect(descent(-3.8, { ...params, rate: 1 }).at(-1)).toMatchObject({
      phase: 'outside',
      iteration: 1,
    })
    expect(descent(0, { ...params, steps: 10, rate: 0.01 }).at(-1)).toMatchObject({
      phase: 'limit',
      iteration: 10,
    })
  })
})
describe('Mạng nơ-ron', () => {
  const s = defaults('neural-network')
  const ring = startData('neural-network')
  const fitted = (fields: Partial<Settings>, data = ring) => {
    const settings = { ...s, ...fields }
    const last = train('neural-network', data, settings).at(-1)!
    return {
      last,
      learned: evaluate(last, data, settings, 'train'),
      test: evaluate(last, data, settings, 'test'),
    }
  }
  it('mẫu vòng tròn và chéo góc cân bằng hai lớp, kể cả khi chia tập kiểm tra', () => {
    for (const shape of ['ring', 'xor'] as const)
      for (let seed = 0; seed < 30; seed++) {
        const { points } = dataset('binary', seed, 3, shape)
        expect(points).toHaveLength(78)
        expect(points.every((p) => Math.abs(p.x) < 5 && Math.abs(p.y) < 2.5)).toBe(true)
        const learned = trainingPoints(points, s)
        expect(learned).toHaveLength(52)
        expect(learned.filter((p) => p.label)).toHaveLength(26)
      }
    expect(dataset('binary', 42, 3, 'blobs')).toEqual(dataset('binary'))
  })
  it('gradient lan truyền ngược khớp đạo hàm tính bằng sai phân', () => {
    const points = trainingPoints(ring.points, s)
    const rate = 1e-3
    const [first, second] = network(points, { hidden: 3, rate, steps: 1 })
    const loss = (w: number[]) =>
      points.reduce((sum, p) => {
        const z = netScore(w, p)
        return sum + Math.log1p(Math.exp(p.label ? -z : z))
      }, 0) / points.length
    expect(loss(first.weights)).toBeCloseTo(first.loss, 12)
    first.weights.forEach((v, i) => {
      const nudge = (d: number) => first.weights.map((x, j) => (i === j ? v + d : x))
      const slope = (loss(nudge(1e-5)) - loss(nudge(-1e-5))) / 2e-5
      expect((v - second.weights[i]) / rate).toBeCloseTo(slope, 6)
    })
  })
  it('thêm nơ-ron mới bao được vòng tròn, đúng như ví dụ trong bài học', () => {
    const one = fitted({ hidden: 1 }),
      four = fitted({ hidden: 4 })
    expect(one.test.accuracy).toBeCloseTo(0.615, 3)
    expect(four.learned).toMatchObject({ total: 52, accuracy: 1 })
    expect(four.test).toEqual({
      total: 26,
      accuracy: 1,
      matrix: [
        [13, 0],
        [0, 13],
      ],
    })
  })
  it('log loss không tăng và trọng số luôn hữu hạn với mọi lựa chọn trên giao diện', () => {
    for (const shape of ['blobs', 'ring', 'xor'] as const)
      for (const hidden of hiddenSizes)
        for (let seed = 0; seed < 5; seed++) {
          const data = dataset('binary', seed, 3, shape)
          const frames = network(trainingPoints(data.points, s), { ...s, hidden, steps: 200 })
          expect(frames.every((f) => f.weights.every(Number.isFinite))).toBe(true)
          expect(frames.every((f, i) => !i || f.loss <= frames[i - 1].loss + 2e-3)).toBe(true)
        }
  })
})
describe('Tập kiểm tra', () => {
  it('điểm giữ lại không ảnh hưởng đến mô hình', () => {
    for (const id of ['knn', 'logistic-regression', 'neural-network'] as const) {
      const s = { ...defaults(id), holdout: true }
      const data = dataset('binary')
      const moved = {
        ...data,
        points: data.points.map((p, i) => (isTest(i, s) ? { ...p, x: -p.x, y: 0 } : p)),
      }
      const clean = train(id, data, s)
      expect(train(id, moved, s)).toEqual(clean)
      const last = clean.at(-1)!
      if (last.kind === 'neighbors')
        expect(last.nearest.every((i) => !isTest(i, s) && data.points[i])).toBeTruthy()
    }
  })
  it('ma trận cộng đủ số điểm, K = 1 luôn đúng trên điểm đã học', () => {
    const data = dataset('binary')
    const s = { ...defaults('knn'), k: 1, holdout: true }
    const f = train('knn', data, s).at(-1)!
    const learned = evaluate(f, data, s, 'train'),
      test = evaluate(f, data, s, 'test')
    expect(learned).toMatchObject({ total: 30, accuracy: 1 })
    expect(test.matrix.flat().reduce((a, b) => a + b)).toBe(14)
    expect(evaluate(f, data, { ...s, holdout: false }, 'test').total).toBe(0)
  })
  it('chỉ còn hai điểm vẫn chạy được', () => {
    const data = { ...dataset('binary'), points: [dot(-1), dot(1, 0, 1)] }
    for (const id of ['knn', 'logistic-regression', 'neural-network'] as const) {
      const s = { ...defaults(id), holdout: true, k: 1 }
      const f = train(id, data, s).at(-1)!
      expect(evaluate(f, data, s, 'test')).toMatchObject({ total: 0, accuracy: 0 })
    }
    expect(largestK(data.points, { ...defaults('knn'), holdout: true })).toBe(1)
  })
})
describe('Vùng quyết định', () => {
  it('phần tô và đường biên bám đúng ranh giới của một mô hình đã biết', () => {
    const { area, edge } = trace(
      sampleGrid((p) => p.x - 1.05),
      0,
    )
    const xs = [...edge.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => Number(m[1]))
    expect(xs.length).toBe(60)
    expect(xs.every((x) => x === 544.5)).toBe(true)
    expect(area.match(/M555 /g)).toHaveLength(30)
    expect(
      trace(
        sampleGrid(() => 1),
        0,
      ),
    ).toMatchObject({ edge: '' })
    expect(
      trace(
        sampleGrid(() => -1),
        0,
      ),
    ).toEqual({ area: '', edge: '' })
  })
  it('số phiếu khớp với KNN, kể cả khi hai điểm cách đều', () => {
    const points = [...dataset('binary').points, dot(1), dot(1, 0, 1), dot(-1, 0, 1)]
    for (const k of [1, 5, 15]) {
      const votes = margin(points, k)
      for (const q of [dot(0), dot(0.48, 0.26), dot(-3, 1), dot(4, -2)]) {
        const f = neighbors(points, q, k).at(-1)!
        expect(votes(q)).toBe(f.b - f.a)
      }
    }
  })
  it('đường của nơ-ron nằm trọn trong khung, bỏ qua đường ở ngoài', () => {
    expect(chord(2, 0, -1)).toEqual([
      { x: 1, y: -2.5 },
      { x: 1, y: 2.5 },
    ])
    expect(chord(0, 1, -1)?.map((p) => p.y)).toEqual([1, 1])
    expect(chord(0, 1, 9)).toBeNull()
  })
})
