import { describe, expect, it } from 'vitest'
import text from '../server/page/text.json'

const files = import.meta.glob<string>(
  ['../src/**/*.{css,vue}', '../server/page/*.{css,html}', '!../src/assets/styles/tokens.css'],
  { eager: true, query: '?raw', import: 'default' },
)
const find = (rule: RegExp, skip?: string) =>
  Object.entries(files)
    .filter(([path]) => !skip || !path.endsWith(skip))
    .flatMap(([path, code]) => [...code.matchAll(rule)].map(([found]) => `${path}: ${found}`))

describe('design values come from tokens.css', () => {
  it('reads the files', () => expect(find(/var\(--round-m\)/g).length).toBeGreaterThan(5))
  it('colours', () => expect(find(/(?<!&)#[0-9a-f]{3,8}\b(?=[;"\s,)])/gi)).toEqual([]))
  it('corners', () => expect(find(/border-radius:[^;]*\dpx[^;]*/g)).toEqual([]))
  // Words in the drawing are in drawing units.
  it('text sizes', () => expect(find(/font-size: [\d.]+px/g, 'map.css')).toEqual([]))
})

it('the access page has the same texts in both languages', () => {
  expect(Object.keys(text.km)).toEqual(Object.keys(text.en))
})
