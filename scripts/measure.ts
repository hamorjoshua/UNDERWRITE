import { initial, legal, play, score, type Move } from '../src/game.ts'
import type { Table } from '../src/cards.ts'

export function sample(t: Table, path: Move[], limit: number, ops: Record<string, number> = {}) {
  let s = initial(t),
    peak = 0
  const count = (k: string) => (ops[k] = (ops[k] ?? 0) + 1)
  for (const m of path) {
    if (score(t, s) >= limit) break
    count(m[0])
    if (m[0] === 'secure' || m[0] === 'cover') {
      const w = t.deck[m[1]]!,
        b = t.deck[m[2]]!
      if (b.value <= w.value || (b.color !== w.color && b.emblem !== w.emblem)) count('specialCover')
    }
    const assigned = m[0] === 'standby' ? { ...s.insurance, [m[1]]: m[2] } : s.insurance
    s = play(t, s, m)
    for (const [key, sub] of Object.entries(assigned)) {
      const ward = Number(key)
      if (s.insurance[ward] !== undefined) continue
      if (!(
        (s.bonds[ward] === sub && s.emergency.includes(ward)) ||
        (s.stage === 'statement' && s.statement.some((p) => p.ward === ward && p.backer === sub))
      ))
        throw Error('Lost reserve')
      count('activated')
    }
    if (s.premium) throw Error('Unexpected fee')

    peak = Math.max(peak, score(t, s))
  }
  return peak
}
export function stripped(t: Table): Table {
  return { ...t, deck: t.deck.map((c) => ({ ...c, power: null, extra: [] })) }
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
