// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, request, type IncomingHttpHeaders, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { readConfig } from '../../server/config.ts'
import { createFiles } from '../../server/files.ts'
import { createGate } from '../../server/gate.ts'
import { ALL_TRIES_PER_HOUR, FREE_TRIES } from '../../server/limits.ts'

const env = { ACCESS_CODE: 'TEST-CODE-ONLY', SESSION_SECRET: 'x'.repeat(40) }
const SECRET_TEXT = 'only for people with the code'
let dist = ''
let time = Date.now()
const logs: string[] = []
const servers: Server[] = []

beforeAll(() => {
  dist = mkdtempSync(join(tmpdir(), 'guide-'))
  mkdirSync(join(dist, 'assets'))
  writeFileSync(join(dist, 'index.html'), `<p>${SECRET_TEXT}</p>`)
  writeFileSync(join(dist, 'assets', 'cases.js'), `'${SECRET_TEXT}'`)
  writeFileSync(join(dist, 'favicon.svg'), '<svg/>')
})
afterAll(() => rmSync(dist, { recursive: true }))
afterEach(() => {
  for (const server of servers.splice(0)) server.close()
  logs.length = 0
})

interface Reply {
  status: number
  headers: IncomingHttpHeaders
  text: string
  cookie: string
}
type Call = (
  path: string,
  options?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<Reply>

const start = async (more: Record<string, string> = {}): Promise<Call> => {
  const gate = createGate(readConfig({ ...env, ...more }), {
    dist,
    now: () => time,
    log: (line) => logs.push(line),
  })
  const files = createFiles(dist)
  const server = createServer((req, res) => gate(req, res, () => files(req, res)))
  servers.push(server)
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const { port } = server.address() as AddressInfo
  // Not fetch: it cleans the path and hides cookies.
  return (path, { method = 'GET', headers = {}, body } = {}) =>
    new Promise((resolve, reject) => {
      const call = request({ port, host: '127.0.0.1', path, method, headers, agent: false }, (res) => {
        let text = ''
        res.on('data', (part) => (text += part))
        res.on('end', () => {
          const cookie = res.headers['set-cookie']?.[0]?.split(';')[0] ?? ''
          resolve({ status: res.statusCode!, headers: res.headers, text, cookie })
        })
      })
      call.on('error', reject)
      call.end(body)
    })
}
const tryCode = (call: Call, code: string, headers: Record<string, string> = {}) =>
  call('/gate/open', {
    method: 'POST',
    headers: { Accept: 'application/json', ...headers },
    body: new URLSearchParams({ code }).toString(),
  })

describe('without the code', () => {
  it('shows the access page and nothing of the guide', async () => {
    const call = await start()
    for (const path of ['/', '/index.html', '/anything']) {
      const reply = await call(path, { headers: { Accept: 'text/html' } })
      expect(reply.status).toBe(401)
      expect(reply.text).toContain('Enter the access code')
      expect(reply.text).not.toContain(SECRET_TEXT)
      expect(reply.headers['cache-control']).toBe('no-store')
    }
  })
  it('refuses every file, also with path tricks', async () => {
    const call = await start()
    const paths = ['/assets/cases.js', '//assets/cases.js', '/gate/../assets/cases.js', '/%61ssets/cases.js']
    for (const path of [...paths, '/favicon.svg/../index.html', '/gate/session/../../index.html', '/.env'])
      for (const method of ['GET', 'HEAD', 'POST']) {
        const reply = await call(path, { method })
        expect(reply.status, `${method} ${path}`).toBeGreaterThanOrEqual(400)
        expect(reply.text).not.toContain(SECRET_TEXT)
      }
  })
  it('never sends the code or the secret', async () => {
    const call = await start()
    const { text } = await call('/', { headers: { Accept: 'text/html' } })
    expect(text).not.toMatch(/TEST-?CODE-?ONLY/i)
    expect(text).not.toContain(env.SESSION_SECRET)
  })
})

describe('with the code', () => {
  it('opens for the right code, written in any way', async () => {
    const call = await start()
    for (const code of ['TEST-CODE-ONLY', 'testcodeonly', ' test code only ']) {
      const { status, cookie } = await tryCode(call, code)
      expect(status).toBe(204)
      const page = await call('/', { headers: { Cookie: cookie } })
      expect(page.text).toContain(SECRET_TEXT)
      expect(page.headers['content-security-policy']).toContain("script-src 'self'")
      const file = await call('/assets/cases.js', { headers: { Cookie: cookie } })
      expect(file.headers['cache-control']).toMatch(/^private/)
    }
  })
  it('reaches only the files of the build', async () => {
    const call = await start()
    const headers = { Cookie: (await tryCode(call, env.ACCESS_CODE)).cookie }
    for (const path of ['/../package.json', '/..%2fpackage.json', '/assets/../../.env', '/.env'])
      expect((await call(path, { headers })).status, path).toBe(404)
  })
  it('sets a cookie that scripts and other sites cannot use', async () => {
    const reply = await tryCode(await start(), env.ACCESS_CODE)
    const cookie = reply.headers['set-cookie']![0]
    expect(cookie).toMatch(/^__Host-guide=/)
    for (const rule of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) expect(cookie).toContain(rule)
  })
  it('works without JavaScript', async () => {
    const call = await start()
    const form = (code: string) =>
      call('/gate/open', { method: 'POST', headers: { Accept: 'text/html' }, body: `code=${code}` })
    expect((await form('wrong-code')).text).toContain('Tries left: 4')
    const right = await form(env.ACCESS_CODE)
    expect([right.status, right.headers.location]).toEqual([303, '/'])
  })
})

describe('a session', () => {
  const session = async (call: Call, cookie: string) =>
    (await call('/gate/session', { headers: { Cookie: cookie } })).status

  it('ends after its time', async () => {
    const call = await start({ SESSION_HOURS: '1' })
    const { cookie } = await tryCode(call, env.ACCESS_CODE)
    time += 59 * 60_000
    expect(await session(call, cookie)).toBe(204)
    time += 2 * 60_000
    expect(await session(call, cookie)).toBe(401)
  })
  it('cannot be changed or made up', async () => {
    const call = await start()
    const { cookie } = await tryCode(call, env.ACCESS_CODE)
    const [ends, id, mark] = cookie.replace('__Host-guide=', '').split('.')
    const forged = [`${Number(ends) + 1e9}.${id}.${mark}`, `${ends}.${id}.`, `${ends}.${id}.AAAA`, 'x', '..']
    for (const value of [...forged, `${ends}.${id}.${mark}.more`])
      expect(await session(call, `__Host-guide=${value}`), value).toBe(401)
  })
  it('ends when the code or the secret changes', async () => {
    const { cookie } = await tryCode(await start(), env.ACCESS_CODE)
    expect(await session(await start(), cookie)).toBe(204)
    expect(await session(await start({ ACCESS_CODE: 'ANOTHER-CODE' }), cookie)).toBe(401)
    expect(await session(await start({ SESSION_SECRET: 'y'.repeat(40) }), cookie)).toBe(401)
  })
  it('ends for good when the guide is locked', async () => {
    const call = await start()
    const { cookie } = await tryCode(call, env.ACCESS_CODE)
    const reply = await call('/gate/lock', { method: 'POST', headers: { Cookie: cookie } })
    expect(reply.headers['set-cookie']![0]).toContain('Max-Age=0')
    expect(await session(call, cookie)).toBe(401)
  })
})

describe('guessing', () => {
  it('has to wait after 5 wrong codes, also with the right code', async () => {
    const call = await start()
    for (let left = FREE_TRIES - 1; left > 0; left--)
      expect(JSON.parse((await tryCode(call, 'wrong')).text)).toEqual({ message: 'wrong', n: left })
    const last = await tryCode(call, 'wrong')
    expect([last.status, last.headers['retry-after']]).toEqual([429, '60'])
    expect((await tryCode(call, env.ACCESS_CODE)).status).toBe(429)
    time += 61_000
    expect((await tryCode(call, 'wrong')).headers['retry-after']).toBe('120')
    time += 121_000
    expect((await tryCode(call, env.ACCESS_CODE)).status).toBe(204)
    expect(logs).toHaveLength(6)
    expect(logs.join()).not.toMatch(/TEST-CODE/i)
  })
  it('cannot get more tries by sending many codes together', async () => {
    const call = await start()
    const replies = await Promise.all(Array.from({ length: 30 }, () => tryCode(call, 'wrong')))
    expect(replies.filter((reply) => reply.status === 401)).toHaveLength(FREE_TRIES - 1)
    expect(logs).toHaveLength(FREE_TRIES)
  })
  it('believes an address header only when it is set up', async () => {
    const guess = async (call: Call, address: string) =>
      (await tryCode(call, 'wrong', { 'cf-connecting-ip': address })).status
    const direct = await start()
    for (let i = 1; i < FREE_TRIES; i++) await guess(direct, `203.0.113.${i}`)
    expect(await guess(direct, '203.0.113.99')).toBe(429)

    const proxied = await start({ CLIENT_IP_HEADER: 'CF-Connecting-IP' })
    for (let i = 1; i < FREE_TRIES; i++) await guess(proxied, `2001:db8::${i}`)
    expect(await guess(proxied, '2001:db8:0:0:5::1')).toBe(429)
    expect(await guess(proxied, '203.0.113.1')).toBe(401)
  })
  it('stops everybody when very many addresses guess', async () => {
    const call = await start({ CLIENT_IP_HEADER: 'x-real-ip' })
    const from = (i: number) => ({ 'x-real-ip': `10.0.${i >> 8}.${i & 255}` })
    for (let i = 0; i < ALL_TRIES_PER_HOUR; i++) await tryCode(call, 'wrong', from(i))
    expect((await tryCode(call, 'wrong', from(999))).status).toBe(429)
    time += 61 * 60_000
    expect((await tryCode(call, env.ACCESS_CODE, from(999))).status).toBe(204)
  })
  it('refuses other sites and long texts', async () => {
    const call = await start()
    const strangers: Record<string, string>[] = [
      { 'Sec-Fetch-Site': 'cross-site' },
      { Origin: 'https://other.example' },
      { Origin: 'null' },
    ]
    for (const headers of strangers) expect((await tryCode(call, env.ACCESS_CODE, headers)).status).toBe(403)
    expect((await tryCode(call, 'x'.repeat(5000))).status).toBe(413)
  })
})

describe('settings', () => {
  it.each([
    [{}, 'ACCESS_CODE'],
    [{ ...env, ACCESS_CODE: 'short' }, 'ACCESS_CODE'],
    [{ ...env, ACCESS_CODE: '- - - - - -' }, 'ACCESS_CODE'],
    [{ ...env, SESSION_SECRET: '' }, 'SESSION_SECRET'],
    [{ ...env, SESSION_HOURS: 'soon' }, 'SESSION_HOURS'],
  ])('does not start when one is missing or wrong', (bad, name) => {
    expect(() => readConfig(bad)).toThrow(name)
  })
})
