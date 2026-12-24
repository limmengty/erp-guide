import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import { cleanCode, type GateConfig } from './config.ts'

export const createSessions = (config: GateConfig, now: () => number) => {
  // The code is part of the key: a new code closes every open session.
  const key = createHmac('sha256', config.secret).update(`session:${config.code}`).digest()
  const sign = (text: string) => createHmac('sha256', key).update(text).digest()
  const name = config.secure ? '__Host-guide' : 'guide'
  const rules = `Path=/; HttpOnly; SameSite=Lax${config.secure ? '; Secure' : ''}`
  const locked = new Map<string, number>()

  const read = (req: IncomingMessage) => {
    const pair = (req.headers.cookie ?? '').split(';').find((part) => part.trim().startsWith(`${name}=`))
    const [ends, id, mark, more] =
      pair
        ?.trim()
        .slice(name.length + 1)
        .split('.') ?? []
    if (!ends || !id || !mark || more !== undefined) return
    const given = Buffer.from(mark, 'base64url')
    const right = sign(`${ends}.${id}`)
    if (given.length !== right.length || !timingSafeEqual(given, right)) return
    if (Number(ends) <= now() || locked.has(id)) return
    return { id, ends: Number(ends) }
  }

  return {
    isRight: (code: string) => timingSafeEqual(sign(cleanCode(code)), sign(config.code)),
    isOpen: (req: IncomingMessage) => !!read(req),
    open: () => {
      const seconds = Math.round(config.hours * 3600)
      const text = `${now() + seconds * 1000}.${randomBytes(16).toString('base64url')}`
      return `${name}=${text}.${sign(text).toString('base64url')}; Max-Age=${seconds}; ${rules}`
    },
    /** A copy of the cookie must stop working too, so its id is remembered until it ends. */
    lock: (req: IncomingMessage) => {
      const session = read(req)
      for (const [id, ends] of locked) if (ends <= now()) locked.delete(id)
      if (session) locked.set(session.id, session.ends)
      return `${name}=; Max-Age=0; ${rules}`
    },
  }
}
