import { algorithms } from '../src/library/catalog'
import { mergeDetails } from '../src/merge/detail'
import { makeSteps, ordered } from '../src/arrays/steps'
import { exampleBoard } from '../src/graph/board'
import { solve } from '../src/graph/search'
import { dataset, defaults, train, sourceFor } from '../src/ml/model'
import type { Input } from '../src/inspect/model'
export function cases(): Input[] {
  const cases: Input[] = []
  const values = [8, 3, 5, 6, 5, 2, 7, 1, 0, 3, 9, 11, 4]
  for (const { id, topic } of algorithms) {
    if (topic === 'graph') {
      const board = exampleBoard()
      cases.push({ type: 'grid', id, board, trace: solve(board, id) })
    } else if (topic === 'ml') {
      const data = dataset(sourceFor[id])
      const settings = defaults(id)
      cases.push({ type: 'model', id, settings, data, frames: train(id, data, settings) })
    } else if (id === 'merge-sort') {
      cases.push({ type: 'array', id, frames: mergeDetails(values).frames })
    } else
      cases.push({
        type: 'array',
        id,
        goal: topic === 'searching' ? 7 : undefined,
        frames: makeSteps(id, id === 'binary-search' ? ordered(values) : values, 7),
      })
  }
  return cases
}
