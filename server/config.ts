export interface GateConfig {
  code: string
  secret: string
  hours: number
  /** False only for http on this computer or a trusted network. */
  secure: boolean
  /** Header in which the proxy puts the visitor's address, for example cf-connecting-ip. */
  ipHeader?: string
}

type Env = Record<string, string | undefined>

/** People type the code by hand, so case, spaces and dashes do not matter. */
export const cleanCode = (code: string) => code.normalize('NFKC').replace(/[\s-]/g, '').toUpperCase()

/** Throws when something is missing: without a code the guide must not start. */
export const readConfig = (env: Env): GateConfig => {
  const code = cleanCode(env.ACCESS_CODE ?? '')
  const secret = env.SESSION_SECRET ?? ''
  const hours = Number(env.SESSION_HOURS || 12)
  if (code.length < 8) throw new Error('ACCESS_CODE needs 8 characters or more. Run: pnpm new-code')
  if (secret.length < 32) throw new Error('SESSION_SECRET needs 32 characters or more. Run: pnpm new-code')
  if (!(hours > 0 && hours <= 720)) throw new Error('SESSION_HOURS must be from 1 to 720.')
  return {
    code,
    secret,
    hours,
    secure: env.ALLOW_HTTP !== 'true',
    ipHeader: env.CLIENT_IP_HEADER?.toLowerCase() || undefined,
  }
}
