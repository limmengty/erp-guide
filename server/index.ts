import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { readConfig } from './config.ts'
import { createFiles } from './files.ts'
import { createGate } from './gate.ts'

const dist = fileURLToPath(new URL('../dist', import.meta.url))
const host = process.env.HOST || '127.0.0.1'
const port = Number(process.env.PORT || 4173)

try {
  const gate = createGate(readConfig(process.env), { dist })
  const files = createFiles(dist)
  const server = createServer((req, res) => gate(req, res, () => files(req, res)))
  server.requestTimeout = 15_000
  server.listen(port, host, () => console.log(`ERP Guide: http://${host}:${port}`))
  for (const signal of ['SIGINT', 'SIGTERM'] as const)
    process.on(signal, () => {
      server.close(() => process.exit(0))
      server.closeIdleConnections()
    })
} catch (error) {
  console.error((error as Error).message)
  process.exit(1)
}
