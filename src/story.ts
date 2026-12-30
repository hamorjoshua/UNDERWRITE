import { companies } from './companies.ts'
import type { Table } from './cards.ts'
import { face, nameOf, image } from './faces.ts'
import { type State, type Move } from './game.ts'
import { icon, traitIcon } from './icons.ts'
import { person, trait, description, title } from './print.ts'
import { tag } from './pieces.ts'
import type { Sequence } from './sequence.ts'

export const seal = icon('Bell')
export const premise =
  'The outfit owes its backer by the end of the line. There are four towns on the way, and somebody has sent a description ahead by wire.'
export const opening = 'Four towns to the end of the line. The wire is already ahead of you.'

export function finale(t: Table, s: State, won: boolean) {
  const paid = s.stage === 'statement' && s.statement.length > 0
  return {
    headline: won ? 'The nut is made' : 'End of the line',
    story: won
      ? 'The backer counts it twice and is surprised both times.'
      : `The outfit steps down $${t.target - s.payout} short. The backer is waiting on the platform.`,
    detail: s.defaults.length + ' pinched · ' + s.retired.length + ' gone for good',
    faces: (paid ? s.statement.map((line) => line.ward) : [...s.defaults, ...s.retired]).slice(-3),
    paid,
  }
}

export function recap(_t: Table, before: State, s: State, _m: Move) {
  if (s.auditsPaid > before.auditsPaid) {
    const sum = s.statement.reduce((total, line) => total + line.payment, 0)
    return `Town ${s.auditsPaid} · ${s.statement.length} paid · +$${sum}`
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
  let html = `<div class="emblem">${seal}</div>${tag(title + ' · Town ' + bell)}
    <h2>${arriving ? 'The wire got here first' : 'The outfit collects'}</h2>
    <p class="watch-call">${traitIcon(watch)} ${trait(watch)}</p><p class="wire-copy">${description(watch).wire}</p>`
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
      const role = subs.some((sub) => sub.ward === ward) ? 'Ringer' : 'Stall'
      html += `<div class="payment" data-beat="${cues.length}">
        <div class="duet">${image(person(t.deck[backer]!), 'Decoy')}${image(person(t.deck[ward]!), 'Worker')}</div>
        <div><strong>${n(ward)}</strong><small>${role} · ${n(backer)}</small><small>Mark · ${companies[t.deck[ward]!.color].mark}</small></div>
        <b>+$${payment}${bonus ? '<small>+$' + bonus + ' bonus</small>' : ''}</b></div>`
      running += payment
      cues.push({ at: time, score: running })
      time += 650
    }
    html += `<div class="reveal-total" data-beat="${cues.length}">Town ${bell} take <b>${icon('Crown')} +${total}</b></div>`
  } else {
    const gaps = Object.entries(s.bonds)
      .filter(([, cover]) => cover === null)
      .map(([ward]) => n(Number(ward)))
    html += `<div class="reveal-total" data-beat="${cues.length}">Needs cover <strong>${gaps.join(', ')}</strong></div>`
  }
  cues.push({ at: time })
  return { html, pair: newFaces(t, before, m), start, cues, heading: 'Town ' + bell + ' of 4' }
}
