import { beforeEach, describe, expect, it } from 'vitest'
import {
  checkClientRateLimit,
  formatRetryMinutes,
  recordClientRateLimitAttempt,
} from './clientRateLimit'

describe('clientRateLimit', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value)
        },
        removeItem: (key: string) => {
          store.delete(key)
        },
        clear: () => {
          store.clear()
        },
      },
    })
  })

  it('allows attempts up to maxAttempts and blocks the next one', () => {
    const key = 'test-auth'
    expect(checkClientRateLimit(key, 2, 60_000)).toEqual({ allowed: true, remaining: 2 })

    expect(recordClientRateLimitAttempt(key, 2, 60_000)).toEqual({ allowed: true, remaining: 1 })
    expect(recordClientRateLimitAttempt(key, 2, 60_000)).toEqual({ allowed: true, remaining: 0 })

    const blocked = checkClientRateLimit(key, 2, 60_000)
    expect(blocked.allowed).toBe(false)
    if (!blocked.allowed) {
      expect(blocked.remaining).toBe(0)
      expect(blocked.retryAfterMs).toBeGreaterThan(0)
    }
  })

  it('formats retry minutes with a minimum of 1 minute', () => {
    expect(formatRetryMinutes(0)).toBe(1)
    expect(formatRetryMinutes(5_000)).toBe(1)
    expect(formatRetryMinutes(121_000)).toBe(3)
  })
})
