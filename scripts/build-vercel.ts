import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'

// Vercel hands out static files without asking, so the whole build goes inside one function.
const out = '.vercel/output'
const guide = `${out}/functions/guide.func`
const save = (path: string, value: object) => writeFileSync(path, JSON.stringify(value, null, 2))

rmSync(out, { recursive: true, force: true })
mkdirSync(`${guide}/server`, { recursive: true })
cpSync('dist', `${guide}/dist`, { recursive: true })
cpSync('server/page', `${guide}/server/page`, { recursive: true })
cpSync('src/assets/styles', `${guide}/src/assets/styles`, { recursive: true })
for (const name of readdirSync('server').filter((file) => file.endsWith('.ts') && file !== 'vite.ts')) {
  const code = stripTypeScriptTypes(readFileSync(`server/${name}`, 'utf8'))
  const linked = code.replace(/(from '\.\/[\w-]+)\.ts'/g, "$1.js'")
  writeFileSync(`${guide}/server/${name.replace(/ts$/, 'js')}`, linked)
}
save(`${guide}/package.json`, { type: 'module' })
save(`${guide}/.vc-config.json`, {
  runtime: 'nodejs22.x',
  handler: 'server/vercel.js',
  launcherType: 'Nodejs',
  shouldAddHelpers: false,
})
save(`${out}/config.json`, { version: 3, routes: [{ src: '/.*', dest: '/guide' }] })
// If Vercel ever ignored this output, it must find no open copy to publish.
if (process.env.VERCEL) rmSync('dist', { recursive: true })
