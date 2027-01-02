import { Share } from '../share/Share'
import { useRestore } from '../share/launch'
import { Bookmark, TemporaryNote } from '../library/Favorites'
import { lazy, Suspense, useState, type ReactNode } from 'react'
import type { Input } from '../inspect/model'
import type { Language } from '../inspect/source'
import { Link, useLocation } from 'react-router-dom'
import { libraryPath, type Algorithm } from '../library/catalog'
import { Action, Tool, Icon } from '../ui/Controls'
import { Editor } from '../ui/Editor'
import { fmt, shuffle } from '../merge/model'
import { speeds } from './player'
import { useStage } from './useStage'
import type { Playback, Counts, usePlayback } from './usePlayback'
import { fromSeed, randomSeed, type DataSet } from './dataset'

const Inspector = lazy(() => import('../inspect/Inspector'))
const Lesson = lazy(() => import('../learn/Lesson'))
const tabs = { overview: 'Tổng quan', learn: 'Học tập', source: 'Mã nguồn', history: 'Lịch sử' }
import { Play, StepButtons } from './PlaybackButtons'
import './stage.css'
interface Common {
  captureOptions?: { numbers?: DataSet; guides?: boolean; numbered?: boolean }
  inspect: Input
  item: Algorithm
  chart: ReactNode
  status: ReactNode
  byPass?: boolean
  explanation: ReactNode
}
interface Props extends Common {
  data: DataSet
  sample: number[]
  apply: (v: DataSet) => void
  player: ReturnType<typeof usePlayback<Counts>>
  details: ReactNode
  target?: ReactNode
}
export function Stage({ data, sample, apply, player, details, target, ...common }: Props) {
  const binary = common.item.id === 'binary-search'
  const { controls, frame: stats } = player
  const { values } = data
  function replace(next: DataSet) {
    controls.reset()
    apply(next)
  }
  return (
    <Simulation
      {...common}
      captureOptions={{ numbers: data }}
      player={player}
      sidebar={
        <>
          {' '}
          <div className="flex between data-heading">
            <h2>Dữ liệu</h2>
            <Action
              icon="shuffle"
              disabled={!binary && values.every((v) => v === values[0])}
              onClick={() => {
                if (binary) replace(fromSeed(randomSeed(), values.length, true)!)
                else replace({ values: shuffle(values) })
              }}
            >
              {binary ? 'Dãy khác' : 'Xáo trộn'}
            </Action>
          </div>
          <Editor
            data={data}
            sample={sample}
            binary={binary}
            apply={replace}
            pause={controls.pause}
          />
          {target}
          <dl className="metrics" aria-label="Thống kê đến bước hiện tại">
            <div>
              <dt>So sánh</dt>
              <dd>{stats.comparisons}</dd>
            </div>
            <div>
              <dt>Đổi chỗ</dt>
              <dd>{stats.swaps ?? 0}</dd>
            </div>
            <div>
              <dt>Lần ghi</dt>
              <dd>{stats.writes}</dd>
            </div>
          </dl>
          {details}
        </>
      }
    />
  )
}
export function Simulation({
  captureOptions,
  inspect,
  item,
  player,
  chart,
  status,
  byPass = false,
  explanation,
  sidebar,
  extra,
  below,
}: Common & { player: Playback; sidebar: ReactNode; extra?: ReactNode; below?: ReactNode }) {
  useRestore(player)
  const [tab, selectTab] = useState<keyof typeof tabs>('overview')
  const [language, selectLanguage] = useState<Language>('pseudo')
  const { state } = useLocation()
  const query = typeof state?.filters === 'string' ? state.filters : ''
  const { root, expanded, toggleStage } = useStage(player)
  const { controls, time } = player
  const graph = item.topic === 'graph'
  const ml = item.topic === 'ml'
  return (
    <div
      className={
        'wrap lab stage' +
        (ml ? ' ml-lab' : graph ? ' graph-lab' : byPass ? ' by-pass' : ' array-lab') +
        (expanded ? ' expanded' : '')
      }
      ref={root}
      tabIndex={-1}
    >
      <div className="stage-top flex between">
        {expanded ? (
          <strong>{item.name}</strong>
        ) : (
          <Link className="return-link" to={{ pathname: libraryPath, search: query }}>
            <Icon name="arrow" />
            Thư viện
          </Link>
        )}
        {!expanded && (
          <Link
            className="compare-link flex"
            state={{ filters: query, goal: inspect.type === 'array' ? inspect.goal : undefined }}
            to={'/so-sanh?from=' + item.id}
          >
            <Icon name="compare" />
            So sánh
          </Link>
        )}
        {!expanded && <Bookmark id={item.id} />}
        <Share source={inspect} player={player} options={captureOptions} />
        <Action
          className="expand"
          icon={expanded ? 'shrink' : 'expand'}
          onClick={toggleStage}
          aria-keyshortcuts="f"
          aria-label={expanded ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
        >
          <span>{expanded ? 'Thu nhỏ' : 'Toàn màn hình'}</span>
        </Action>
      </div>
      <TemporaryNote />
      {!expanded && (
        <div className="lab-heading">
          <h1>{item.name}</h1>
          <span>{item.label}</span>
          {extra}
        </div>
      )}
      <div className={'workspace' + (tab !== 'overview' ? ' inspecting' : '')}>
        <div className="board">
          <figure aria-label={'Mô phỏng ' + item.name}>
            <div className="bar">
              {item.id === 'merge-sort' || graph || ml ? (
                status
              ) : (
                <span className="mono">{status}</span>
              )}
              <div className="step">
                {byPass ? 'Lượt trộn' : 'Bước'}{' '}
                <b>
                  {fmt(Math.ceil(time))} / {fmt(controls.last)}
                </b>
              </div>
            </div>
            {chart}
            <div className="transport flex">
              <Play player={player} />
              <div className="step-buttons flex">
                <StepButtons player={player} merge={byPass} />
                <Tool
                  name="last"
                  label="Đến cuối"
                  disabled={time === controls.last}
                  onClick={() => controls.seek(controls.last)}
                />
              </div>
              <label className="speed">
                <span>Tốc độ</span>
                <select
                  aria-label="Tốc độ"
                  value={player.speed}
                  onChange={(e) => player.setSpeed(Number(e.target.value))}
                >
                  {speeds.map((s) => (
                    <option key={s} value={s}>
                      {String(s).replace('.', ',')}×
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <figcaption className="explanation" aria-live="polite">
              {explanation}
            </figcaption>
          </figure>
        </div>
        <aside>
          <div className="inspect-tabs filters flex" role="group" aria-label="Bảng thực nghiệm">
            {(Object.keys(tabs) as (keyof typeof tabs)[]).map((k) => (
              <button
                type="button"
                key={k}
                aria-pressed={tab === k}
                onClick={() => {
                  if (k === 'learn') controls.pause()
                  selectTab(k)
                }}
              >
                {tabs[k]}
              </button>
            ))}
          </div>
          {tab === 'overview' ? (
            <>
              {sidebar}
              <div className="stat">
                Thời gian xấu nhất <code>{item.worst}</code>
              </div>
              {!expanded && (
                <Link
                  to={ml ? '/huong-dan#hoc-may' : graph ? '/huong-dan#tim-duong' : '/huong-dan'}
                  className="text-link"
                >
                  Cách đọc biểu đồ <Icon name="arrow" />
                </Link>
              )}
            </>
          ) : tab === 'learn' ? (
            <Suspense fallback={<p>Đang mở bài học…</p>}>
              <Lesson input={inspect} player={player} />
            </Suspense>
          ) : (
            <Suspense fallback={<p>Đang tải mã nguồn…</p>}>
              <Inspector
                input={inspect}
                player={player}
                lang={language}
                changeLanguage={selectLanguage}
                tab={tab}
              />
            </Suspense>
          )}
        </aside>
        {below && !expanded && tab === 'overview' && <div className="below">{below}</div>}
      </div>
    </div>
  )
}
