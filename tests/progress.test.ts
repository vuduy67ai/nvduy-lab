import { describe, it, expect } from 'vitest'
import { parseProgress, total } from '../src/learn/progress'

describe('Kết quả tự kiểm tra', () => {
  it('cộng đúng tổng số câu', () => {
    const p = parseProgress({ knn: [3, 5], bfs: [0, 2] })
    expect(p).toEqual({ knn: [3, 5], bfs: [0, 2] })
    expect(total(p)).toEqual([3, 7])
    expect(total({})).toEqual([0, 0])
  })
  it('bỏ qua dữ liệu lạ hoặc bị sửa trong trình duyệt', () => {
    for (const raw of [null, 3, 'x', [], [1, 2], { abc: [1, 2], __proto__: [1, 1] }])
      expect(parseProgress(raw)).toEqual({})
    expect(
      parseProgress({
        knn: [6, 5],
        bfs: [1],
        dfs: [0, 0],
        'a-star': ['1', 2],
        'k-means': [1.5, 2],
      }),
    ).toEqual({})
  })
})
