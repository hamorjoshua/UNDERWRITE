import { initial, legal, play, score, type Move } from '../src/game.ts'
import type { Table } from '../src/cards.ts'

export function sample(t: Table, path: Move[], limit: number, ops: Record<string, number> = {}) {
  let s = initial(t),
    peak = 0
  const count = (k: string) => (ops[k] = (ops[k] ?? 0) + 1)
  const pending = new Map<number, { original: number; sub: number }>()
  const restored = new Map<number, number>()
  let used = false
  for (const m of path) {
    if (score(t, s) >= limit) break
    count(m[0])
    if (['secure', 'standby', 'settle', 'hold'].includes(m[0]) && legal(t, s).some((x) => x[0] === 'standby'))
      count('opportunities')
    if (m[0] === 'standby') {
      if (!used) count('dealsWithReserve')
      used = true
      if (s.auditsPaid === 3) count('finalAudit')
      if (t.deck[m[2]]!.value <= t.deck[m[1]]!.value) count('equalOrLower')
      pending.set(m[1], { original: s.bonds[m[1]]!, sub: m[2] })
    }
    if (m[0] === 'secure' || m[0] === 'cover') {
      const w = t.deck[m[1]]!,
        b = t.deck[m[2]]!
      if (b.value <= w.value || (b.color !== w.color && b.emblem !== w.emblem)) count('specialCover')
    }
    s = play(t, s, m)
    for (const [ward, backer] of restored) {
      if (s.bonds[ward] !== backer) {
        restored.delete(ward)
        continue
      }
      if (s.stage === 'statement') {
        if (s.statement.some((row) => row.ward === ward && row.backer === backer)) count('paidAgain')
        restored.delete(ward)
      }
    }
    if (s.stage === 'statement') {
      for (const [ward, { original, sub }] of pending) {
        if (!s.statement.some((row) => row.ward === ward && row.backer === sub))
          throw Error('Reserve did not cover its ward')
        if (s.bonds[ward] !== original || !s.purse.includes(sub))
          throw Error('Reserve did not restore the original pair')
        count('activated')
        restored.set(ward, original)
      }
      pending.clear()
    }
    if (s.premium) throw Error('Unexpected fee')

    peak = Math.max(peak, score(t, s))
  }
  return peak
}
export function stripped(t: Table): Table {
  return { ...t, deck: t.deck.map((c) => ({ ...c, printKey: undefined, power: null, extra: [] })) }
}
export function qualifies(t: Table, path: Move[], low: number) {
  const blank = stripped(t)
  let s = initial(blank)
  for (const m of path) {
    if (!legal(blank, s).some((x) => x.join() === m.join())) break
    s = play(blank, s, m)

    if (score(blank, s) >= low) return false
  }
  return true
}
