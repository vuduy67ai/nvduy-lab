import type { Item } from '../merge/model'

export type Kind =
  | 'start'
  | 'compare'
  | 'swap'
  | 'pivot'
  | 'found'
  | 'absent'
  | 'done'
  | 'shift'
  | 'insert'
  | 'write'
  | 'merged'
export const stepLabels: Record<Kind, string> = {
  start: 'Bắt đầu',
  compare: 'So sánh',
  swap: 'Đổi chỗ',
  pivot: 'Chọn chốt',
  found: 'Đã tìm thấy',
  absent: 'Không tìm thấy',
  done: 'Hoàn tất',
  shift: 'Dịch phải',
  insert: 'Chèn khóa',
  write: 'Ghi phần tử',
  merged: 'Xong lượt trộn',
}
export type Pointers = Partial<Record<'i' | 'j' | 'p' | 'L' | 'M' | 'R', number>>
export interface Frame {
  calls?: readonly string[]
  items: Item[]
  kind: Kind
  active: number[]
  range: [number, number]
  message: string
  comparisons: number
  swaps: number
  writes: number
  pointers: Pointers
  pivot?: number
  hole?: number
  key?: number
  output?: Item[]
  k?: number
}
