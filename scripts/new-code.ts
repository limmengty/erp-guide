import { randomBytes, randomInt } from 'node:crypto'
import { writeFileSync } from 'node:fs'

// Without 0/O, 1/I/L: they look the same on paper.
const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const part = () => Array.from({ length: 4 }, () => letters[randomInt(letters.length)]).join('')

const text = `ACCESS_CODE=${part()}-${part()}-${part()}
SESSION_SECRET=${randomBytes(32).toString('base64url')}
`
try {
  // wx: an existing file is never overwritten.
  writeFileSync('.env', text, { flag: 'wx', mode: 0o600 })
  console.log('Made .env with a new access code. Open the file to see the code.')
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
  console.error('.env is already there. To change the code, edit ACCESS_CODE in it and start again.')
  process.exitCode = 1
}
