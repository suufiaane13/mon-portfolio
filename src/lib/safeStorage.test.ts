import { describe, expect, it } from 'vitest'
import { safeLocalGet, safeLocalSet, safeSessionGet, safeSessionSet } from './safeStorage'

describe('safeStorage', () => {
  it('never throws when storage access raises SecurityError', () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }

    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        localStorage: throwingStorage,
        sessionStorage: throwingStorage,
      },
    })

    expect(safeLocalGet('k')).toBeNull()
    expect(safeLocalSet('k', 'v')).toBe(false)
    expect(safeSessionGet('k')).toBeNull()
    expect(safeSessionSet('k', 'v')).toBe(false)
  })
})
