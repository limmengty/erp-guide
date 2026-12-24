import { loadEnv, type Plugin } from 'vite'
import { readConfig } from './config.ts'
import { createGate } from './gate.ts'

/** The same gate in `pnpm dev` and `pnpm preview`. The code never becomes part of the build. */
export const accessGate = (): Plugin => {
  const configFor = (mode: string, root: string) => ({
    ...readConfig(loadEnv(mode, root, ['ACCESS_', 'SESSION_'])),
    secure: false,
  })
  return {
    name: 'access-gate',
    apply: () => !process.env.VITEST,
    configureServer({ config, middlewares }) {
      const env = loadEnv(config.mode, config.root, ['ACCESS_'])
      if (!env.ACCESS_CODE) {
        if (config.server.host) throw new Error('Set ACCESS_CODE before you open dev to the network.')
        config.logger.warn('No ACCESS_CODE: the guide is open, on this computer only. Run: pnpm new-code')
        return
      }
      const dist = `${config.root}/${config.build.outDir}`
      middlewares.use(createGate(configFor(config.mode, config.root), { dist, policy: false }))
    },
    configurePreviewServer({ config, middlewares }) {
      const dist = `${config.root}/${config.build.outDir}`
      middlewares.use(createGate(configFor(config.mode, config.root), { dist }))
    },
  }
}
