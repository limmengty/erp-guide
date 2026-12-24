import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname, join, relative, sep } from 'node:path'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

interface BuiltFile {
  type: string
  tag: string
  plain: Buffer
  br?: Buffer
  gzip?: Buffer
}

/** Reads the build once. Only a path on this list is served, so no address can reach another file. */
export const createFiles = (dist: string) => {
  const names = readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && types[extname(entry.name)])
    .map((entry) => join(entry.parentPath, entry.name))
  const files = new Map<string, BuiltFile>(
    names.map((name) => {
      const plain = readFileSync(name)
      const packed = extname(name) !== '.woff2'
      const quality = { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }
      return [
        `/${relative(dist, name).split(sep).join('/')}`,
        {
          type: types[extname(name)]!,
          tag: `"${createHash('sha256').update(plain).digest('base64url').slice(0, 22)}"`,
          plain,
          br: packed ? brotliCompressSync(plain, quality) : undefined,
          gzip: packed ? gzipSync(plain) : undefined,
        },
      ] as const
    }),
  )
  if (!files.has('/index.html')) throw new Error('The build is missing. Run: pnpm build')

  return (req: IncomingMessage, res: ServerResponse) => {
    const path = new URL(`http://guide${req.url}`).pathname
    const file = files.get(path === '/' ? '/index.html' : path)
    if (!file) {
      res.writeHead(404, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' }).end('Not found')
      return
    }
    // Private: a shared cache such as Cloudflare would hand the file out without the code.
    const kept = path.startsWith('/assets/') ? 'private, max-age=31536000, immutable' : 'private, no-cache'
    res.setHeader('Cache-Control', kept)
    res.setHeader('ETag', file.tag)
    res.setHeader('Vary', 'Accept-Encoding, Cookie')
    if (req.headers['if-none-match'] === file.tag) {
      res.writeHead(304).end()
      return
    }
    const accepts = String(req.headers['accept-encoding'] ?? '')
    const way = (['br', 'gzip'] as const).find((name) => file[name] && accepts.includes(name))
    const body = way ? file[way]! : file.plain
    if (way) res.setHeader('Content-Encoding', way)
    res.writeHead(200, { 'Content-Type': file.type, 'Content-Length': body.length })
    res.end(req.method === 'HEAD' ? undefined : body)
  }
}
