import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import text from './page/text.json' with { type: 'json' }

// Browsers hash inline code after they turn CRLF into LF.
const read = (path: string) =>
  readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8').replace(/\r\n/g, '\n')
const hash = (code: string) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`

export type Message = Exclude<keyof typeof text.en, 'title'>

/** The access page: one document with nothing from the guide in it. */
export const createPage = () => {
  const style = ['../src/assets/styles/tokens.css', '../src/assets/styles/controls.css', './page/page.css']
    .map(read)
    .join('\n')
  const script = read('./page/page.js')
  const html = read('./page/page.html')
    .replace('/* style */', () => style)
    .replace('/* script */', () => script)
    .replace('/* text */', () => JSON.stringify(text).replace(/</g, '\\u003c'))

  return {
    render: (message?: Message, n = 0) =>
      html.replace('<!-- message -->', () => (message ? text.en[message].replace('{n}', String(n)) : '')),
    policy: [
      "default-src 'none'",
      `script-src ${hash(script)}`,
      `style-src ${hash(style)}`,
      "font-src 'self'",
      "img-src 'self'",
      "connect-src 'self'",
      "form-action 'self'",
      "base-uri 'none'",
      "frame-ancestors 'none'",
    ].join('; '),
  }
}

/** The two fonts of the page, from the build. Without a build the system font is used. */
export const readFonts = (dist: string) => {
  const fonts = new Map<string, Buffer>()
  try {
    for (const file of readdirSync(`${dist}/assets`)) {
      const name = /^inter-latin-wght/.test(file)
        ? 'inter'
        : /^noto-sans-khmer-khmer/.test(file)
          ? 'khmer'
          : ''
      if (name && file.endsWith('.woff2'))
        fonts.set(`/gate/${name}.woff2`, readFileSync(`${dist}/assets/${file}`))
    }
  } catch {
    return fonts
  }
  return fonts
}
