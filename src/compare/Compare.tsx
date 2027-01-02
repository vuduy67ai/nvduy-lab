import '../simulation/stage.css'
import { Share } from '../share/Share'
import { useLaunch, useRestore } from '../share/launch'
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { topics, libraryPath, lookup, type AlgorithmId } from '../library/catalog'
import { useStage } from '../simulation/useStage'
import { usePlayback } from '../simulation/usePlayback'
import { Play, StepButtons } from '../simulation/PlaybackButtons'
import { speeds } from '../simulation/player'
import { ArrayPlot, Timeline } from '../arrays/Chart'
import { Grid } from '../graph/Grid'
import { Plot } from '../ml/Plot'
import { largestK, round } from '../ml/model'
import { Action, Tool, Icon } from '../ui/Controls'
import { Setup, startTools, type Update, type Tools } from './Setup'
import { Results } from './Results'
import {
  groupFor,
  requestedGroup,
  initial,
  choices,
  prepareLanes,
  report,
  span,
  jobs,
  topicFor,
  durationFor,
  indexAt,
  rateOptions,
  title,
  type Config,
  type Group,
  type Shared,
  type Lane,
} from './study'
import { useTiming } from './useTiming'
import '../ml/ml.css'
import '../graph/graph.css'
import './compare.css'

const hints: Record<Group, string> = {
  sorting:
    'Mỗi nhịp, mỗi thuật toán tiến một bước. Thuật toán hoàn tất trước sẽ giữ nguyên kết quả.',
  searching:
    'Hai thuật toán cùng tìm trên dãy đã sắp xếp. Chỉ số bắt đầu từ 0. Với các số trùng, kết quả có thể khác vị trí.',
  graph:
    'Vẽ trên một bản đồ để cập nhật tất cả. Kéo hai đầu để đổi vị trí. Chi phí tính khi đi vào ô.',
  binary:
    'Kéo dấu hỏi để thử một vị trí khác. KNN đếm phiếu, hồi quy logistic và mạng nơ-ron ước tính xác suất thuộc lớp B.',
  cluster:
    'Kéo một điểm ra xa để xem tâm cụm thay đổi. Hai mô hình khởi tạo cùng tâm và dùng hai thước đo khác nhau.',
  curve:
    'Chạm vào đồ thị để chọn điểm đầu chung. Thử các tốc độ học η để quan sát hội tụ hoặc dao động.',
  line: 'Kéo một điểm để đổi dữ liệu cho mọi đường hồi quy. Chọn tốc độ học η khác nhau để so sánh MSE.',
}
interface CardProps {
  lane: Lane
  index: number
  tools: Tools
  update: Update
  pause: () => void
  reset: () => void
  message: (value: string) => void
}
const Picture = memo(function Picture({
  lane,
  index,
  tools,
  update,
  pause,
  reset,
  message,
}: CardProps) {
  if (lane.kind === 'numbers') return <ArrayPlot frame={lane.frames[index]} />
  if (lane.kind === 'graph')
    return (
      <Grid
        board={lane.job.board}
        trace={lane.trace}
        frame={lane.frames[index]}
        brush={tools.brush}
        weight={tools.weight}
        numbered={false}
        reset={reset}
        apply={(board) => update({ board })}
      />
    )
  return (
    <Plot
      data={lane.job.data}
      frames={lane.frames}
      settings={lane.job.s}
      index={index}
      tool={tools.tool}
      guide={lane.job.id !== 'neural-network'}
      pause={pause}
      apply={(data) => update({ data })}
      message={message}
    />
  )
})
function LaneTitle({
  lane,
  slot,
  c,
  update,
}: {
  lane: Lane
  slot: number
  c: Config
  update: Update
}) {
  const { job } = lane
  const rate = c.group === 'line' || c.group === 'curve'
  const options = choices(c.group)
  const selectable = rate || options.length > 2
  const many = rate ? c.rates.length > 2 : c.picks.length > 2
  function replace(v: string) {
    if (rate) update({ rates: c.rates.map((x, i) => (i === slot ? Number(v) : x)) })
    else update({ picks: c.picks.map((x, i) => (i === slot ? (v as AlgorithmId) : x)) })
  }
  return (
    <div className="cmp-lane-title flex">
      <span className="cmp-dot" aria-hidden="true" />
      <h2>{title(job)}</h2>
      {selectable && (
        <>
          <Icon name="down" />
          <select
            aria-label={(rate ? 'Tốc độ học ' : 'Thuật toán ') + (slot + 1)}
            value={rate ? c.rates[slot] : job.id}
            onChange={(e) => replace(e.target.value)}
          >
            {rate
              ? rateOptions(c.group).map((v) => (
                  <option key={v} value={v} disabled={v !== c.rates[slot] && c.rates.includes(v)}>
                    η = {round(v)}
                  </option>
                ))
              : options.map((id) => (
                  <option key={id} value={id} disabled={job.id !== id && c.picks.includes(id)}>
                    {lookup(id).name}
                  </option>
                ))}
          </select>
        </>
      )}
      {many && (
        <Tool
          name="close"
          label={'Bỏ ' + title(job)}
          onClick={() =>
            rate
              ? update({ rates: c.rates.filter((_, i) => i !== slot) })
              : update({ picks: c.picks.filter((_, i) => i !== slot) })
          }
        />
      )}
    </div>
  )
}
function Card({ slot, c, ...props }: CardProps & { slot: number; c: Config }) {
  const { lane, index, update } = props
  const summary = report(lane, index)
  const last = lane.frames.length - 1
  const merge =
    lane.kind === 'numbers' && lane.job.id === 'merge-sort' ? lane.frames[index] : undefined
  return (
    <article
      className={'cmp-lane cmp-tone-' + slot}
      aria-label={title(lane.job)}
      data-finished={index === last}
    >
      <div className="cmp-head flex between">
        <LaneTitle {...{ lane, slot, c, update }} />
        <span className="cmp-marker mono">
          {index === last && <Icon name="check" />}
          {index} / {last}
        </span>
      </div>
      <Picture {...props} />
      <dl className="cmp-counts flex">
        {summary.stats.map(([key, value]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="cmp-detail">
        <b>{summary.state}</b>
        {merge?.output && merge.kind !== 'done' && merge.kind !== 'merged' ? (
          <span className="mono">Đích [{merge.output.map((x) => x.value).join(', ')}]</span>
        ) : (
          <span>{summary.detail}</span>
        )}
      </div>
    </article>
  )
}

export default function Compare({ shared }: { shared: Shared }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [start] = useState(() => requestedGroup(location.search))
  const launch = useLaunch()
  const [group, setGroup] = useState<Group>(launch?.group ?? start.group)
  const [memory, save] = useState<Partial<Record<Group, Config>>>(() => {
    const restored =
      launch?.mode === 'compare'
        ? Object.fromEntries(
            Object.entries(launch).filter(
              ([key, v]) =>
                ['picks', 'numbers', 'goal', 'board', 'data', 'settings', 'rates'].includes(key) &&
                v !== undefined,
            ),
          )
        : {}
    return {
      [group]: {
        ...initial(
          group,
          location.state?.example ? { ...shared, board: undefined } : shared,
          start.id,
          location.state?.goal,
        ),
        ...restored,
      },
    }
  })
  const c = memory[group]!
  const [tools, setTools] = useState(() => startTools(group))
  const [notice, message] = useState('')
  const lastModel = useRef<Group>(topicFor(group) === 'ml' ? group : 'binary')
  const plans = useMemo(() => jobs(c), [c])
  const previous = useRef<Lane[]>([])
  const lanes = useMemo(() => prepareLanes(plans, previous.current), [plans])
  useLayoutEffect(() => {
    previous.current = lanes
  }, [lanes])
  const { times, remeasure } = useTiming(plans)
  const frames = useMemo(() => Array.from({ length: span(lanes) + 1 }, (_, i) => i), [lanes])
  const duration = durationFor(group)
  const player = usePlayback(frames, duration)
  useRestore(player)
  const { controls, index } = player
  const { root, expanded, toggleStage } = useStage(player)
  const keepStep = useRef(0)
  useLayoutEffect(() => {
    if (keepStep.current) controls.seek(keepStep.current)
    keepStep.current = 0
  }, [controls])
  const update = useCallback(
    (patch: Partial<Config>) => {
      if (group === 'binary') {
        const settings = patch.settings ?? c.settings
        const k = largestK((patch.data ?? c.data).points, settings)
        if (k < settings.k) {
          // Chỉ chặn khi đang xóa điểm trên biểu đồ có KNN, các trường hợp khác tự hạ K.
          const removing = patch.data && patch.data.points.length === c.data.points.length - 1
          if (removing && c.picks.includes('knn')) {
            message('Hãy giảm K hoặc thêm điểm trước khi xóa.')
            return
          }
          patch = { ...patch, settings: { ...settings, k } }
        }
      }
      if (group === 'binary' && patch.data?.points === c.data.points)
        keepStep.current = controls.snapshot().time
      else controls.reset()
      message('')
      save((old) => ({ ...old, [group]: { ...old[group]!, ...patch } }))
    },
    [group, controls, c.settings, c.data, c.picks],
  )
  const showResults = () => {
    controls.seek(controls.last)
    requestAnimationFrame(() =>
      document.getElementById('ket-qua')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    )
  }
  const change = (next: Group) => {
    if (next === group) return
    controls.pause()
    if (topicFor(next) === 'ml') lastModel.current = next
    if (!memory[next]) save((old) => ({ ...old, [next]: initial(next, shared) }))
    setTools(startTools(next))
    message('')
    setGroup(next)
    navigate(
      '/so-sanh?topic=' + topicFor(next) + (topicFor(next) === 'ml' ? '&task=' + next : ''),
      { replace: true, state: location.state },
    )
  }
  const origin = location.state?.back
  const back =
    typeof origin === 'string' && origin === libraryPath
      ? { pathname: libraryPath, search: location.state?.filters ?? '' }
      : undefined
  const source = start.id && groupFor(start.id) === group ? lookup(start.id) : undefined
  return (
    <div
      ref={root}
      tabIndex={-1}
      className={'wrap stage lab compare' + (expanded ? ' expanded' : '')}
      data-group={group}
    >
      <div className="stage-top flex between">
        {expanded ? (
          <strong>So sánh thuật toán</strong>
        ) : (
          <Link
            className="return-link"
            to={source?.path ?? back ?? libraryPath}
            state={{ filters: location.state?.filters }}
          >
            <Icon name="arrow" />
            {source?.name ?? 'Thư viện'}
          </Link>
        )}
        <Share source={c} player={player} />
        <Action
          className="expand"
          icon={expanded ? 'shrink' : 'expand'}
          onClick={toggleStage}
          aria-label={expanded ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
          aria-keyshortcuts="f"
        >
          <span>{expanded ? 'Thu nhỏ' : 'Toàn màn hình'}</span>
        </Action>
      </div>
      {!expanded && (
        <div className="cmp-heading flex between">
          <h1 className="ruled">So sánh thuật toán</h1>
          <div role="group" aria-label="Lĩnh vực so sánh" className="filters flex">
            {(Object.keys(topics) as (keyof typeof topics)[]).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={topicFor(group) === k}
                onClick={() => change(k === 'ml' ? lastModel.current : k)}
              >
                {topics[k]}
              </button>
            ))}
          </div>
        </div>
      )}
      <Setup
        key={'setup-' + group}
        {...{ c, update, tools, setTools, change }}
        pause={controls.pause}
      />
      <div className="cmp-deck">
        <div className="cmp-player transport flex">
          <Play player={player} />
          <div className="step-buttons flex">
            <StepButtons player={player} />
            <Tool
              name="last"
              label="Đến cuối"
              disabled={index === controls.last}
              onClick={() => controls.seek(controls.last)}
            />
          </div>
          <div className="cmp-time flex">
            <Timeline player={player} />
            <span className="step">
              Bước{' '}
              <b>
                {index} / {controls.last}
              </b>
            </span>
          </div>
          <label className="speed">
            <span>Tốc độ</span>
            <select
              aria-label="Tốc độ"
              value={player.speed}
              onChange={(e) => player.setSpeed(Number(e.target.value))}
            >
              {speeds.map((x) => (
                <option key={x} value={x}>
                  {round(x)}×
                </option>
              ))}
            </select>
          </label>
        </div>
        <div
          className={'cmp-tracks' + (topicFor(group) === 'ml' ? ' ml-lab' : '')}
          data-count={lanes.length}
        >
          {lanes.map((lane, slot) => (
            <Card
              key={title(lane.job)}
              {...{ lane, slot, c, tools, update, message }}
              index={indexAt(lane, index)}
              pause={controls.pause}
              reset={controls.reset}
            />
          ))}
        </div>
      </div>
      <div className="cmp-guidance flex between">
        <p>{notice || hints[group]}</p>
        <Action icon="down" onClick={showResults}>
          Xem kết quả
        </Action>
      </div>
      <Results
        key={'results-' + group}
        {...{ lanes, index, group, times, remeasure }}
        seconds={(duration * controls.last) / player.speed / 1000}
      />
    </div>
  )
}
