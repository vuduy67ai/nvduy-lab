import { useState } from 'react'
import { Editor } from '../ui/Editor'
import { Action, Tool } from '../ui/Controls'
import { randomSeed } from '../simulation/dataset'
import { ordered, sample } from '../arrays/steps'
import { shuffle } from '../merge/model'
import { maze, exampleBoard, type Brush } from '../graph/board'
import {
  dataset,
  hiddenSizes,
  largestK,
  round,
  shapes,
  type Settings,
  type Shape,
} from '../ml/model'
import type { ToolName } from '../ml/Plot'
import { tasks, topicFor, rateOptions, extra, type Config, type Group } from './study'

export type Update = (changes: Partial<Config>) => void
export interface Tools {
  brush: Brush
  weight: number
  tool: ToolName
}
export function startTools(group: Group): Tools {
  return {
    brush: 'wall',
    weight: 5,
    tool: group === 'curve' ? 'start' : group === 'binary' ? 'query' : 'add',
  }
}
interface Props {
  c: Config
  update: Update
  pause: () => void
  tools: Tools
  setTools: (value: Tools) => void
  change: (group: Group) => void
}
const brushNames = { wall: 'Tường', weight: 'Trọng số', erase: 'Tẩy', start: 'Đầu', goal: 'Đích' }
const toolNames = {
  a: 'Lớp A',
  b: 'Lớp B',
  add: 'Thêm điểm',
  remove: 'Xóa',
  start: 'Điểm đầu',
  query: 'Truy vấn',
}
function Target({ c, update, pause }: Pick<Props, 'c' | 'update' | 'pause'>) {
  const [value, set] = useState(String(c.goal))
  return (
    <label className="cmp-target flex">
      Số cần tìm
      <input
        inputMode="numeric"
        maxLength={2}
        value={value}
        onFocus={(e) => {
          pause()
          e.target.select()
        }}
        onChange={(e) => {
          const raw = e.target.value
          if (!/^\d{0,2}$/.test(raw)) return
          set(raw)
          if (raw) update({ goal: Number(raw) })
        }}
        onBlur={() => set(String(c.goal))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
      />
    </label>
  )
}
function Seed({ c, update, pause }: Pick<Props, 'c' | 'update' | 'pause'>) {
  const { group } = c
  const [raw, set] = useState(String((group === 'graph' ? c.board : c.data).seed ?? 42))
  function generate(value: string) {
    if (!value) return
    set(value)
    if (group === 'graph') update({ board: maze(Number(value)) })
    else if (group !== 'sorting' && group !== 'searching')
      update({ data: dataset(group, Number(value), c.settings.k, c.data.shape) })
  }
  return (
    <form
      className="cmp-seed flex"
      onSubmit={(e) => {
        e.preventDefault()
        generate(raw)
      }}
    >
      <label className="flex">
        Seed{' '}
        <input
          value={raw}
          maxLength={9}
          inputMode="numeric"
          onFocus={pause}
          onChange={(e) => {
            if (/^\d{0,9}$/.test(e.target.value)) set(e.target.value)
          }}
        />
      </label>
      <Tool name="seed" label="Đổi seed" onClick={() => generate(randomSeed())} />
      <Action disabled={!raw} type="submit">
        {group === 'graph' ? 'Tạo mê cung' : 'Tạo mẫu'}
      </Action>
    </form>
  )
}
function Choice({
  name,
  n,
  options,
  pick,
}: {
  name: string
  n: number
  options: number[]
  pick: (n: number) => void
}) {
  return (
    <label className="cmp-choice flex">
      {name}
      <select aria-label={name} value={n} onChange={(e) => pick(Number(e.target.value))}>
        {options.map((x) => (
          <option key={x} value={x}>
            {round(x)}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Setup({ c, update, pause, tools, setTools, change }: Props) {
  const { group, numbers, settings: s } = c
  const search = group === 'searching'
  const models = topicFor(group) === 'ml'
  const add = extra(c)
  const rate = group === 'line' || group === 'curve'
  const toolOptions: ToolName[] =
    group === 'binary' ? ['a', 'b', 'query', 'remove'] : group === 'curve' ? [] : ['add', 'remove']
  const edit = (part: Partial<Tools>) => {
    pause()
    setTools({ ...tools, ...part })
  }
  const adjust = (part: Partial<Settings>) => update({ settings: { ...s, ...part } })
  return (
    <div className="cmp-setup">
      {group === 'sorting' || search ? (
        <>
          <div className="cmp-values flex">
            <span>{search ? 'Dãy tăng dần' : 'Dãy chung'}</span>
            <code>{numbers.values.join('  ')}</code>
          </div>
          {search ? (
            <Target {...{ c, update, pause }} />
          ) : (
            <Action
              icon="shuffle"
              disabled={numbers.values.every((x) => x === numbers.values[0])}
              onClick={() => update({ numbers: { values: shuffle(numbers.values) } })}
            >
              Xáo trộn
            </Action>
          )}
          <Editor
            data={numbers}
            sample={search ? ordered(sample) : sample}
            binary={search}
            pause={pause}
            apply={(next) =>
              update({ numbers: search ? { ...next, values: ordered(next.values) } : next })
            }
          />
        </>
      ) : group === 'graph' ? (
        <>
          <div className="cmp-brush flex filters" role="group" aria-label="Sửa bản đồ chung">
            {(Object.keys(brushNames) as Brush[]).map((b) => (
              <button
                key={b}
                type="button"
                aria-pressed={b === tools.brush}
                onClick={() => edit({ brush: b })}
              >
                {brushNames[b]}
              </button>
            ))}
          </div>
          {tools.brush === 'weight' && (
            <Choice
              name="Chi phí"
              n={tools.weight}
              options={[2, 3, 4, 5, 6, 7, 8, 9]}
              pick={(weight) => edit({ weight })}
            />
          )}
          <Action onClick={() => update({ board: exampleBoard() })}>Mẫu</Action>
          <Action onClick={() => update({ board: exampleBoard(true) })}>Làm trống</Action>
          <Seed {...{ c, update, pause }} />
        </>
      ) : models ? (
        <>
          <select
            aria-label="Bài toán học máy"
            className="cmp-task"
            value={group}
            onChange={(e) => change(e.target.value as Group)}
          >
            {Object.entries(tasks).map(([k, t]) => (
              <option value={k} key={k}>
                {t}
              </option>
            ))}
          </select>
          {toolOptions.length > 0 && (
            <div className="filters flex cmp-brush" role="group" aria-label="Chỉnh điểm">
              {toolOptions.map((tool) => (
                <button
                  type="button"
                  key={tool}
                  aria-pressed={tool === tools.tool}
                  onClick={() => edit({ tool })}
                >
                  {toolNames[tool]}
                </button>
              ))}
            </div>
          )}
          {group === 'cluster' && (
            <Choice
              name="Số cụm"
              n={s.k}
              options={[2, 3, 4, 5, 6, 7, 8].filter((k) => k <= c.data.points.length)}
              pick={(k) => adjust({ k })}
            />
          )}
          {group === 'binary' && (
            <>
              <label className="cmp-choice flex">
                Mẫu
                <select
                  aria-label="Kiểu mẫu"
                  value={c.data.shape ?? 'blobs'}
                  onChange={(e) =>
                    update({
                      data: dataset(group, c.data.seed ?? 42, 3, e.target.value as Shape),
                    })
                  }
                >
                  {Object.entries(shapes).map(([key, name]) => (
                    <option key={key} value={key}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              {c.picks.includes('knn') && (
                <Choice
                  name="K"
                  n={s.k}
                  options={[1, 3, 5, 7, 9, 11, 13, 15].filter(
                    (k) => k <= largestK(c.data.points, s),
                  )}
                  pick={(k) => adjust({ k })}
                />
              )}
              {c.picks.includes('neural-network') && (
                <Choice
                  name="Nơ-ron ẩn"
                  n={s.hidden}
                  options={hiddenSizes}
                  pick={(hidden) => adjust({ hidden })}
                />
              )}
              <Choice
                name="Tốc độ học"
                n={s.rate}
                options={rateOptions(group)}
                pick={(rate) => adjust({ rate })}
              />
            </>
          )}
          {group === 'curve' && (
            <>
              <Choice
                name="Độ cong"
                n={s.curvature}
                options={[0.5, 1, 2, 3]}
                pick={(curvature) => adjust({ curvature })}
              />
              <Choice
                name="Cực tiểu"
                n={s.target}
                options={[-2, -1, 0, 1, 2]}
                pick={(target) => adjust({ target })}
              />
            </>
          )}
          {group !== 'cluster' && (
            <Choice
              name="Số vòng tối đa"
              n={s.steps}
              options={[10, 30, 60, 100, 200]}
              pick={(steps) => adjust({ steps })}
            />
          )}
          {group === 'binary' && (
            <label className="cmp-choice ml-check flex">
              <input
                type="checkbox"
                checked={s.holdout}
                onChange={(e) => adjust({ holdout: e.target.checked })}
              />
              Giữ lại điểm kiểm tra
            </label>
          )}
          {group !== 'curve' && <Seed {...{ c, update, pause }} />}
        </>
      ) : null}
      {add && (
        <Action className="cmp-add" icon="add" onClick={() => update(add)}>
          {rate ? 'Thêm tốc độ' : 'Thêm thuật toán'}
        </Action>
      )}
    </div>
  )
}
