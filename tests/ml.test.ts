import { describe, it, expect } from 'vitest'
import { mlIds } from '../src/library/catalog'
import {
  clusters,
  dataset,
  defaults,
  descent,
  fit,
  neighbors,
  score,
  sigmoid,
  sourceFor,
  train,
  type Sample,
} from '../src/ml/model'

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
  it('cả năm thí nghiệm có bước đầu, kết thúc và có thể tua lại', () => {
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
