import { Chess } from 'chess.js'
import { SOUFIANE_BOOK, type SoufianeBookEntry } from './soufianeBook.generated'

const PIECE_VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 }

export function normalizeBookFen(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ')
}

function materialBalance(chess: Chess, side: 'w' | 'b'): number {
  let balance = 0
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell) continue
      const val = PIECE_VALUES[cell.type] ?? 0
      balance += cell.color === side ? val : -val
    }
  }
  return balance
}

/**
 * Pick a move from Soufiane's real-game repertoire for the current position.
 *
 * Uses weighted random selection based on how often Soufiane played each move
 * in this position across 1000+ Chess.com games (1000–1100 Elo), matched by
 * 4-field normalized FEN so transpositions hit the book.
 *
 * Applies a material safety filter: moves that immediately hang the queen
 * (net material loss > 3 points after opponent captures the queen) are rejected
 * unless the move delivers checkmate.
 */
export function pickSoufianeMove(
  fen: string,
  legalUciMoves: string[],
): string | null {
  const entries = SOUFIANE_BOOK[normalizeBookFen(fen)] ?? SOUFIANE_BOOK[fen]
  if (!entries?.length) return null

  const legal = entries.filter((e) => legalUciMoves.includes(e.move))
  if (!legal.length) return null

  const safe = legal.filter((e) => isMoveSafe(fen, e.move))
  if (safe.length) return weightedRandom(safe)

  return null
}

/**
 * Check if a move is materially safe: the opponent cannot immediately capture
 * our queen for a net material loss > 3 points relative to before the move.
 */
export function isMoveSafe(fen: string, uciMove: string): boolean {
  try {
    const chess = new Chess(fen)
    const myColor = chess.turn()
    const balanceBefore = materialBalance(chess, myColor)

    const from = uciMove.slice(0, 2)
    const to = uciMove.slice(2, 4)
    const promotion = uciMove.length > 4 ? uciMove[4] : undefined

    const move = chess.move({ from, to, promotion })
    if (!move) return false
    if (chess.isCheckmate()) return true

    const oppMoves = chess.moves({ verbose: true })
    for (const oppMove of oppMoves) {
      if (oppMove.captured !== 'q') continue

      const testChess = new Chess(chess.fen())
      const oppCapture = testChess.move({
        from: oppMove.from,
        to: oppMove.to,
        promotion: oppMove.promotion,
      })
      if (!oppCapture || oppCapture.captured !== 'q') continue

      const balanceAfter = materialBalance(testChess, myColor)
      // Reject if opponent capturing our queen causes a net loss > 3 points
      if (balanceAfter - balanceBefore < -3) return false
    }

    return true
  } catch {
    return true
  }
}

/** Weighted random pick from a list of book entries. */
function weightedRandom(entries: SoufianeBookEntry[]): string {
  const total = entries.reduce((sum, e) => sum + e.weight, 0)
  let roll = Math.random() * total
  for (const entry of entries) {
    roll -= entry.weight
    if (roll <= 0) return entry.move
  }
  return entries[entries.length - 1]!.move
}
