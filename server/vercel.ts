import type { IncomingMessage, ServerResponse } from 'node:http'
import { fileURLToPath } from 'node:url'
import { readConfig } from './config.ts'
import { createFiles } from './files.ts'
import { createGate } from './gate.ts'

const dist = fileURLToPath(new URL('../dist', import.meta.url))

const create = () => {
  // Vercel sets this header itself, so a visitor cannot choose the address.
  const config = readConfig({ ...process.env, CLIENT_IP_HEADER: 'x-real-ip', ALLOW_HTTP: 'false' })
  const gate = createGate(config, { dist })
  const files = createFiles(dist)
  return (req: IncomingMessage, res: ServerResponse) => gate(req, res, () => files(req, res))
}

const closed = (error: unknown) => {
  console.error((error as Error).message)
  return (_req: IncomingMessage, res: ServerResponse) => {
    res.writeHead(503, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' })
    res.end('The guide is not set up yet.')
  }
}

let handler: ReturnType<typeof create>
try {
  handler = create()
} catch (error) {
  handler = closed(error)
}
export default (req: IncomingMessage, res: ServerResponse) => handler(req, res)
