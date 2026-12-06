import { describe, expect, it } from 'vitest'
import { isMoveSafe, normalizeBookFen } from './soufianeBook'

describe('soufianeBook', () => {
  it('normalizes 6-field FEN to 4-field transposition key', () => {
    expect(
      normalizeBookFen('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1'),
    ).toBe('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3')
  })

  it('rejects hanging the queen even when ahead in material', () => {
    // White is up a full rook, yet moving Qd1->d5 hangs the queen to a black pawn on e6
    const fen = '4k3/8/4p3/8/8/8/8/R2QK3 w - - 0 1'
    expect(isMoveSafe(fen, 'd1d5')).toBe(false)
    // Safe quiet move should be allowed
    expect(isMoveSafe(fen, 'd1d2')).toBe(true)
  })
})
