import { arraySource } from './arrays'
import { gridSource } from './grid'
import { learningSource } from './learning'
import type { Input } from './model'

export const languages = { pseudo: 'Mã giả', py: 'Python', cpp: 'C++', js: 'JavaScript' }
export type Language = keyof typeof languages
const headers =
  [
    'iostream',
    'iomanip',
    'vector',
    'array',
    'algorithm',
    'numeric',
    'functional',
    'cmath',
    'queue',
    'tuple',
    'climits',
  ]
    .map((h) => '#include <' + h + '>')
    .join('\n') + '\nusing namespace std;\n\n'
export function program(input: Input, lang: Language) {
  const [body, example] =
    input.type === 'grid'
      ? gridSource(input, lang)
      : input.type === 'model'
        ? learningSource(input, lang)
        : arraySource(input, lang)
  const offsets: Record<string, number> = {}
  const lines = body.split('\n').map((line, i) =>
    line.replace(/@(\w+) /, (_, tag: string) => {
      offsets[tag] = i
      return ''
    }),
  )
  const head = lang === 'cpp' ? headers : ''
  const tail =
    lang === 'cpp'
      ? 'int main() {\n  cout << setprecision(15);\n' +
        example
          .split('\n')
          .map((s) => '  ' + s)
          .join('\n') +
        '\n}'
      : example
  const text = head + lines.join('\n') + (tail ? '\n\n' + tail : '') + '\n'
  return { lines, offsets, text, first: head.split('\n').length }
}
