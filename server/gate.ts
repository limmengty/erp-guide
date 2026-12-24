import type { IncomingMessage, ServerResponse } from 'node:http'
import type { GateConfig } from './config.ts'
import { addressOf, createLimits } from './limits.ts'
import { createPage, readFonts, type Message } from './page.ts'
import { createSessions } from './session.ts'

const MAX_BODY = 1024
const GUIDE_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  // Reka UI and the drawing set styles in the page.
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "form-action 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join('; ')

interface Options {
  dist: string
  /** The dev server adds its own inline code, so it runs without the policy. */
  policy?: boolean
  now?: () => number
  log?: (line: string) => void
}

const readBody = async (req: IncomingMessage) => {
  const parts: Buffer[] = []
  let size = 0
  for await (const part of req as AsyncIterable<Buffer>) {
    size += part.length
    if (size > MAX_BODY) return
    parts.push(part)
  }
  return Buffer.concat(parts).toString('utf8')
}

const fromOwnPage = ({ headers }: IncomingMessage) => {
  if (headers['sec-fetch-site']) return headers['sec-fetch-site'] === 'same-origin'
  if (!headers.origin) return true
  return URL.canParse(headers.origin) && new URL(headers.origin).host === headers.host
}

export const createGate = (config: GateConfig, options: Options) => {
  const { dist, policy = true, now = Date.now, log = console.warn } = options
  const sessions = createSessions(config, now)
  const limits = createLimits(now)
  const page = createPage()
  const fonts = readFonts(dist)

  const send = (res: ServerResponse, status: number, body: string | Buffer = '', type = 'text/plain') => {
    res.statusCode = status
    if (!res.hasHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-store')
    if (body) res.setHeader('Content-Type', type.startsWith('text/') ? `${type}; charset=utf-8` : type)
    res.end(res.req.method === 'HEAD' ? undefined : body)
  }
  const showPage = (res: ServerResponse, status: number, message?: Message, n?: number) => {
    res.setHeader('Content-Security-Policy', page.policy)
    send(res, status, page.render(message, n), 'text/html')
  }

  const openGuide = async (req: IncomingMessage, res: ServerResponse) => {
    // The page asks for JSON. Without JavaScript the browser sends the form itself.
    const wantsJson = req.headers.accept === 'application/json'
    const refuse = (status: number, message: Message, n = 0) =>
      wantsJson
        ? send(res, status, JSON.stringify({ message, n }), 'application/json')
        : showPage(res, status, message, n)

    if (!fromOwnPage(req)) return send(res, 403, 'Not allowed')
    const address = addressOf(req, config.ipHeader)
    const tooSoon = () => {
      const seconds = limits.wait(address)
      if (seconds) {
        res.setHeader('Retry-After', seconds)
        refuse(429, 'wait', seconds)
      }
      return seconds > 0
    }
    if (tooSoon()) return
    const body = await readBody(req)
    if (body === undefined) {
      res.setHeader('Connection', 'close')
      return send(res, 413, 'Too long')
    }
    // Other tries may have ended while this body was on its way.
    if (tooSoon()) return
    const code = new URLSearchParams(body).get('code') ?? ''
    if (!code.trim()) return refuse(400, 'empty')
    if (!sessions.isRight(code)) {
      const left = limits.wrong(address)
      log(`${new Date(now()).toISOString()} gate: wrong code from ${address}, tries left ${left}`)
      if (!left) return void tooSoon()
      return refuse(401, 'wrong', left)
    }
    limits.right(address)
    res.setHeader('Set-Cookie', sessions.open())
    if (wantsJson) return send(res, 204)
    res.setHeader('Location', '/')
    send(res, 303)
  }

  const handle = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    // Not no-referrer: with that, a form sends no origin and could not be checked.
    res.setHeader('Referrer-Policy', 'same-origin')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('X-Robots-Tag', 'noindex, nofollow')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    if (config.secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000')

    const target = `http://guide${req.url ?? '/'}`
    if (!URL.canParse(target)) return send(res, 400, 'Bad address')
    const path = new URL(target).pathname
    const reads = req.method === 'GET' || req.method === 'HEAD'

    if (path === '/gate/open' && req.method === 'POST') return openGuide(req, res)
    if (path === '/gate/lock' && req.method === 'POST') {
      if (!fromOwnPage(req)) return send(res, 403, 'Not allowed')
      res.setHeader('Set-Cookie', sessions.lock(req))
      res.setHeader('Clear-Site-Data', '"cache"')
      return send(res, 204)
    }
    if (!reads) return send(res, 405, 'Not allowed')
    if (path === '/gate/session') return send(res, sessions.isOpen(req) ? 204 : 401)
    if (path === '/robots.txt') return send(res, 200, 'User-agent: *\nDisallow: /\n')
    const font = fonts.get(path)
    if (font) {
      res.setHeader('Cache-Control', 'public, max-age=86400')
      return send(res, 200, font, 'font/woff2')
    }
    if (path.startsWith('/gate/')) {
      // The page is still in the address bar after a try without JavaScript.
      res.setHeader('Location', '/')
      return send(res, 303)
    }
    if (path === '/favicon.svg') return next()
    if (!sessions.isOpen(req)) {
      if (req.headers.accept?.includes('text/html')) return showPage(res, 401)
      return send(res, 401, 'Access code needed')
    }
    if (policy) res.setHeader('Content-Security-Policy', GUIDE_POLICY)
    next()
  }

  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    handle(req, res, next).catch(() => {
      if (res.headersSent) res.destroy()
      else send(res, 500, 'Something went wrong')
    })
  }
}
