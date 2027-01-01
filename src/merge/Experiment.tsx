import { useLaunch } from '../share/launch'
import { ArrayChart, Readout } from '../arrays/Chart'
import { mergeDetails } from './detail'
import type { Pass } from './model'
import { useState, type ReactNode, useMemo } from 'react'
import { lookup } from '../library/catalog'
import { Stage } from '../simulation/Stage'
import type { DataSet } from '../simulation/dataset'
import { usePlayback } from '../simulation/usePlayback'
import { Trace } from './Trace'
import { example } from './model'

interface Props {
  data: DataSet
  apply: (next: DataSet) => void
}
export default function Experiment({ data, apply }: Props) {
  const { values } = data
  const detailData = useMemo(() => mergeDetails(values), [values])
  const passes = useMemo(() => {
    let comparisons = 0,
      writes = 0
    return detailData.passes.map((pass) => {
      comparisons += pass.comparisons
      writes += pass.writes
      return { ...pass, comparisons, writes }
    })
  }, [detailData])
  const player = usePlayback(passes, 1550, true)
  const { index: current, frame: pass, controls } = player
  const chart = <Trace passes={passes} clock={controls.clock} seek={controls.seek} />
  const result = 'Sau lượt ' + current + ', dãy là ' + pass.items.map((i) => i.value).join(', ')
  return (
    <MergeLab
      detailData={detailData}
      data={data}
      apply={apply}
      player={player}
      chart={chart}
      result={result}
    />
  )
}
type Overview = ReturnType<typeof usePlayback<Pass>>
function MergeLab({
  data,
  apply,
  player,
  chart,
  result,
  detailData,
}: Props & {
  player: Overview
  chart: ReactNode
  result: string
  detailData: ReturnType<typeof mergeDetails>
}) {
  const [detail, setDetail] = useState(useLaunch()?.detail ?? false)
  const { frames, ends } = detailData
  const micro = usePlayback(frames, 780)
  const current = player.index
  const pass = player.frame
  const partial = player.time !== current
  const groups = Math.ceil(data.values.length / pass.width)
  // Khi chuyển giữa hai chế độ, giữ lại bước dở dang cho đến khi người dùng đặt lại.
  const passControls = useMemo(
    () => ({
      ...player.controls,
      reset: () => {
        player.controls.reset()
        micro.controls.reset()
      },
    }),
    [player.controls, micro.controls],
  )
  const active = detail ? micro : { ...player, controls: passControls }
  const completed =
    micro.frame.kind === 'start'
      ? 0
      : micro.frame.pass - (micro.frame.kind === 'merged' || micro.frame.kind === 'done' ? 0 : 1)
  function change(next: boolean) {
    if (detail === next) return
    active.controls.pause()
    if (next) {
      micro.setSpeed(player.speed)
      if (completed !== current) micro.controls.seek(ends[current])
    } else {
      player.setSpeed(micro.speed)
      player.controls.seek(completed)
    }
    setDetail(next)
  }
  const overviewMessage =
    current === player.controls.last
      ? 'Đã ghép tất cả nhóm thành một dãy tăng dần. Những số bằng nhau vẫn giữ thứ tự ban đầu.'
      : partial
        ? 'Đang trộn lượt ' + (current + 1) + '. Mảng và bộ đếm cập nhật khi hoàn tất lượt.'
        : current === 0
          ? 'Trộn từng cặp nhóm liền kề. Chọn “Từng bước” để theo dõi mỗi lần so sánh và ghi vào mảng đích.'
          : 'Đã hoàn tất lượt ' +
            current +
            '. Lượt tiếp theo sẽ ghép từng cặp nhóm có tối đa ' +
            pass.width +
            ' phần tử.'
  return (
    <Stage
      item={lookup('merge-sort')}
      inspect={
        detail
          ? { type: 'array', id: 'merge-sort', frames }
          : { type: 'passes', id: 'merge-sort', frames: detailData.passes }
      }
      data={data}
      apply={apply}
      sample={example}
      player={active}
      byPass={!detail}
      chart={detail ? <ArrayChart frame={micro.frame} player={micro} merge /> : chart}
      status={
        <div className="modes filters flex" role="group" aria-label="Cách xem Merge Sort">
          <button type="button" aria-pressed={!detail} onClick={() => change(false)}>
            Theo lượt
          </button>
          <button type="button" aria-pressed={detail} onClick={() => change(true)}>
            Từng bước
          </button>
        </div>
      }
      explanation={
        detail ? (
          micro.frame.message
        ) : (
          <>
            {overviewMessage}
            <span className="sr"> {result}</span>
          </>
        )
      }
      details={
        detail ? (
          <>
            <Readout frame={micro.frame} id="merge-sort" />
            <h3>
              Lượt trộn {Math.max(micro.frame.pass, 1)} / {ends.length - 1}
            </h3>
            <p>
              i và j chỉ phần tử đầu tiên còn lại của mỗi nhóm. k chỉ ô đang ghi trong mảng đích.
            </p>
          </>
        ) : (
          <>
            <h3>{current ? 'Kết quả lượt ' + current : 'Dãy ban đầu'}</h3>
            <div className="groups">
              {Array.from({ length: groups }, (_, i) => (
                <code key={i}>
                  {pass.items
                    .slice(i * pass.width, (i + 1) * pass.width)
                    .map((v) => v.value)
                    .join(' ')}
                </code>
              ))}
            </div>
          </>
        )
      }
    />
  )
}
