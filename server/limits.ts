import type { IncomingMessage } from 'node:http'
import { isIP } from 'node:net'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
export const FREE_TRIES = 5
/** High on purpose: a stranger with many addresses must not lock everybody out easily. */
export const ALL_TRIES_PER_HOUR = 300
const MAX_ADDRESSES = 10_000

interface Tries {
  count: number
  last: number
  until: number
}

/** After 5 wrong codes an address waits 1 minute, then 2, 4, up to 1 hour. */
export const createLimits = (now: () => number) => {
  const tries = new Map<string, Tries>()
  let all = { count: 0, ends: 0 }

  return {
    /** Seconds to wait before the next try, 0 when free. */
    wait: (address: string) => {
      const own = tries.get(address)?.until ?? 0
      const shared = all.count >= ALL_TRIES_PER_HOUR ? all.ends : 0
      return Math.max(0, Math.ceil((Math.max(own, shared) - now()) / 1000))
    },
    /** Counts a wrong code and returns the tries left before a wait. */
    wrong: (address: string) => {
      const old = tries.get(address)
      const count = old && now() - old.last < 2 * HOUR ? old.count + 1 : 1
      const over = count - FREE_TRIES
      const until = over >= 0 ? now() + Math.min(HOUR, MINUTE * 2 ** over) : 0
      tries.delete(address)
      tries.set(address, { count, last: now(), until })
      if (tries.size > MAX_ADDRESSES) tries.delete(tries.keys().next().value!)
      all = all.ends > now() ? { ...all, count: all.count + 1 } : { count: 1, ends: now() + HOUR }
      return Math.max(0, -over)
    },
    right: (address: string) => void tries.delete(address),
  }
}

/** One home has a whole /64 of IPv6 addresses, so it counts as one. */
const group = (address: string) => {
  const ip = address.replace(/^::ffff:(?=\d+\.)/i, '')
  if (isIP(ip) !== 6) return ip
  const [head = '', tail] = ip.split('%')[0]!.split('::')
  const first = head ? head.split(':') : []
  const last = tail ? tail.split(':') : []
  const zeros = tail === undefined ? 0 : 8 - first.length - last.length
  const parts = [...first, ...Array<string>(Math.max(0, zeros)).fill('0'), ...last]
  return (
    parts
      .slice(0, 4)
      .map((part) => parseInt(part, 16).toString(16))
      .join(':') + '::/64'
  )
}

export const addressOf = (req: IncomingMessage, header?: string) => {
  const sent = header && req.headers[header]
  const address = typeof sent === 'string' && isIP(sent.trim()) ? sent.trim() : req.socket.remoteAddress
  return group(address ?? 'unknown')
}
