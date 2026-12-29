import type { Table } from './cards.ts'
import { face, nameOf, image } from './faces.ts'
import { type State, type Move } from './game.ts'
import { icon, traitIcon } from './icons.ts'
import { person, trait } from './print.ts'
import { tag } from './pieces.ts'
import type { Sequence } from './sequence.ts'

export const seal = icon('Bell')
export const premise =
  'The silver saints have vanished from the procession. While the watch hunts for them, your thieves have four bells to work the fair.'
export const opening = 'The saints are missing. Four bells until the gates close.'

export function finale(t: Table, s: State, won: boolean) {
  const paid = s.stage === 'statement' && s.statement.length > 0
  return {
    headline: won ? 'A clean getaway' : 'The gates swing shut',
    story: won
      ? 'The watch is still counting halos. Your crew slips out with the crowd.'
      : `The last lantern goes dark. Your crew leaves the fair ${t.target - s.payout} ${t.target - s.payout === 1 ? 'crown' : 'crowns'} short.`,
    detail: s.defaults.length + ' in jail · ' + s.retired.length + ' gone for good',
    faces: (paid ? s.statement.map((line) => line.ward) : [...s.defaults, ...s.retired]).slice(-3),
    paid,
  }
}

export function recap(_t: Table, before: State, s: State, _m: Move) {
  if (s.auditsPaid > before.auditsPaid) {
    const sum = s.statement.reduce((total, line) => total + line.payment, 0)
    return `Bell ${s.auditsPaid} · ${s.statement.length} paid · +${sum} crowns`
  }
  return ''
}

// At a bell the board already shows the *next* jobs. A newly hired
// understudy may have returned to the back room before this frame.
function newFaces(t: Table, before: State, m: Move) {
  if (m[0] !== 'secure' && m[0] !== 'cover' && m[0] !== 'bridge' && m[0] !== 'standby') return ''
  const [, worker, decoy] = m
  const work = m[0] === 'secure' ? face(t.deck[worker]!, 'sample', { role: 'Worker' }) : ''
  const cover = before.purse.includes(decoy) ? face(t.deck[decoy]!, 'sample', { role: 'Decoy' }) : ''
  return work + cover
}

export function sequence(t: Table, before: State, s: State, m: Move): Sequence | null {
  const paid = s.auditsPaid > before.auditsPaid
  const arriving = before.stage !== 'audit' && (s.stage === 'audit' || paid)
  if (!paid && !arriving) return null
  const bell = before.auditsPaid + 1,
    watch = t.audits[bell - 1]!
  const n = (id: number) => nameOf(t.deck[id]!)
  const cues: Sequence['cues'] = []
  const total = s.statement.reduce((sum, row) => sum + row.payment, 0)
  // A last-pick bounty is already in the purse before the bell starts.
  const start = s.payout - (paid ? total : 0)
  let html = `<div class="emblem">${seal}</div>${tag('The Fourth Bell · Bell ' + bell)}
    <h2>${arriving ? 'The watch arrives' : 'The crew collects'}</h2>
    <p class="watch-call">${traitIcon(watch)} ${trait(watch)} decoys sit out</p>`
  let time = arriving ? 510 : 250
  const subs = paid
    ? s.statement.filter((row) => s.bonds[row.ward] != null && s.bonds[row.ward] !== row.backer)
    : Object.keys(s.returning)
        .map(Number)
        .map((ward) => ({ ward, backer: s.bonds[ward]! }))
  if (subs.length && arriving) {
    html += `<p class="sub-call" data-beat="${cues.length}">${subs.map(({ ward, backer }) => n(backer) + ' stands in for ' + n(ward)).join(' · ')}</p>`
    cues.push({ at: time })
    time += 800
  }
  if (paid) {
    let running = start
    for (const { ward, backer, payment } of s.statement) {
      const bonus = payment - t.deck[ward]!.value
      const role = subs.some((sub) => sub.ward === ward) ? 'Understudy' : 'Decoy'
      html += `<div class="payment" data-beat="${cues.length}">
        <div class="duet">${image(person(t.deck[backer]!), 'Decoy')}${image(person(t.deck[ward]!), 'Worker')}</div>
        <div><strong>${n(ward)}</strong><small>${role} · ${n(backer)}</small></div>
        <b>+${payment}${bonus ? '<small>+' + bonus + ' bonus</small>' : ''}</b></div>`
      running += payment
      cues.push({ at: time, score: running })
      time += 650
    }
    html += `<div class="reveal-total" data-beat="${cues.length}">Bell ${bell} takings <b>${icon('Crown')} +${total}</b></div>`
  } else {
    const gaps = Object.entries(s.bonds)
      .filter(([, cover]) => cover === null)
      .map(([ward]) => n(Number(ward)))
    html += `<div class="reveal-total" data-beat="${cues.length}">Needs cover <strong>${gaps.join(', ')}</strong></div>`
  }
  cues.push({ at: time })
  return { html, pair: newFaces(t, before, m), start, cues, heading: 'Bell ' + bell + ' of 4' }
}
