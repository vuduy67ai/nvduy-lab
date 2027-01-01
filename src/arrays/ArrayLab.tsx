import { useMemo, useState } from 'react'
import type { Algorithm } from '../library/catalog'
import { Stage } from '../simulation/Stage'
import { usePlayback } from '../simulation/usePlayback'
import type { DataSet } from '../simulation/dataset'
import { makeSteps, ordered, sample } from './steps'
import { stepLabels } from './frame'
import { ArrayChart, Readout } from './Chart'

const pointerHelp = {
  'bubble-sort': 'i và j đánh dấu hai ô liền kề đang xét.',
  'selection-sort':
    'i theo dõi số nhỏ nhất đã gặp, j là ô đang kiểm tra. Khi đổi chỗ, i và j đánh dấu hai ô được đổi.',
  'insertion-sort':
    'i là vị trí đang xét cho khóa. Cột nét đứt biểu thị khóa đang giữ riêng. j đánh dấu phần tử được so sánh hoặc vừa dịch.',
  'quick-sort':
    'i là ranh giới bên trái, j là chỉ số đang quét. p là chỉ số của chốt, pivot là giá trị chốt.',
  'binary-search':
    'L và R giới hạn đoạn cần tìm, M là chỉ số ở giữa. Dãy được sắp xếp trước khi tìm.',
  'linear-search': 'i là chỉ số đang kiểm tra, bắt đầu từ 0.',
  'merge-sort': '',
}
interface Props {
  item: Exclude<Algorithm, { topic: 'graph' | 'ml' }>
  data?: DataSet
  goal?: number
  setGoal: (value: number) => void
  apply: (next: DataSet) => void
}
const basic = { values: sample }
const sorted = { values: ordered(sample) }
export default function ArrayLab({ item, data, apply, goal = 7, setGoal }: Props) {
  const binary = item.id === 'binary-search',
    search = item.topic === 'searching'
  const initial = binary ? sorted : basic
  const source = data ?? initial
  const [draft, setDraft] = useState(String(goal))
  const frames = useMemo(() => {
    if (item.id === 'merge-sort') throw new Error('Merge Sort có biểu đồ riêng')
    return makeSteps(item.id, source.values, goal)
  }, [item.id, source.values, goal])
  const player = usePlayback(frames, search ? 1250 : 790)
  const { frame, controls } = player
  const target = search ? (
    <label className="target stat">
      Số cần tìm
      <input
        inputMode="numeric"
        maxLength={2}
        value={draft}
        onFocus={controls.pause}
        onChange={(e) => {
          const text = e.target.value
          if (!/^\d{0,2}$/.test(text)) return
          setDraft(text)
          if (text) {
            controls.reset()
            setGoal(Number(text))
          }
        }}
        onBlur={() => setDraft(String(goal))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
      />
    </label>
  ) : null
  return (
    <Stage
      item={item}
      inspect={{ type: 'array', id: item.id, frames, goal: search ? goal : undefined }}
      data={source}
      sample={initial.values}
      apply={(next) => apply(binary ? { ...next, values: ordered(next.values) } : next)}
      player={player}
      chart={<ArrayChart frame={frame} player={player} />}
      target={target}
      status={stepLabels[frame.kind] + (search ? ' · Tìm ' + goal : '')}
      explanation={
        <>
          {frame.message}
          {frame.kind !== 'done' && (
            <span className="sr">
              {' '}
              Dãy hiện tại gồm{' '}
              {frame.items.map((v, i) => (frame.hole === i ? 'ô trống' : v.value)).join(', ')}.
            </span>
          )}
        </>
      }
      details={
        <>
          <Readout frame={frame} id={item.id} />
          <h3>{item.label}</h3>
          <p>{item.description}</p>
          <p>{pointerHelp[item.id]}</p>
        </>
      }
    />
  )
}
