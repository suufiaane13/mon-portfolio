import { describe, expect, it } from 'vitest'
import { OPENING_BOOK, openingNameForHistory } from './openingBook'

describe('openingBook', () => {
  it('returns null before any move is played', () => {
    expect(openingNameForHistory(OPENING_BOOK, [])).toBeNull()
  })

  it('matches exact opening lines rather than defaulting to first sibling entry', () => {
    expect(openingNameForHistory(OPENING_BOOK, ['e2e4'])).toBe('King’s Pawn')
    expect(openingNameForHistory(OPENING_BOOK, ['e2e4', 'c7c5'])).toBe('Sicilian')
    expect(
      openingNameForHistory(OPENING_BOOK, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4']),
    ).toBe('Italian')
    expect(
      openingNameForHistory(OPENING_BOOK, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5']),
    ).toBe('Ruy Lopez')
    expect(
      openingNameForHistory(OPENING_BOOK, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4']),
    ).toBe('Scotch')
  })
})
