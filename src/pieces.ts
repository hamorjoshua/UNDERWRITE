import { type Card, type Trait } from './cards.ts'
import type { Move } from './game.ts'

export const two = (n: number) => String(n).padStart(2, '0')
export const serial = (c: Card) => '#' + two(c.id + 1)
export const label = (c: Card) => c.color + ' ' + c.emblem + ' ' + c.value
export const full = (c: Card) => label(c) + ' ' + serial(c)
const marks = {
  Moon: '<path d="M26 4A22 22 0 1 0 48 26 18 18 0 0 1 26 4Z"/><path d="m40 4 1.8 6.2L48 12l-6.2 1.8L40 20l-1.8-6.2L32 12l6.2-1.8Z"/>',
  Star: '<path d="m26 1 6.8 16.7 18 .9-14 11.7 4.6 17.8-15.4-10-15.4 10 4.6-17.8-14-11.7 18-.9Z"/><path fill="var(--ivory)" d="m26 13 2 12 11-4-10 7 5 11-8-9-8 9 5-11-10-7 11 4Z"/>',
  Leaf: '<path d="M5 42C-2 8 25 10 48 3 43 19 49 48 12 45L38 15 9 41 4 51 0 48Z"/><path stroke="var(--ivory)" stroke-width="1.7" fill="none" d="m14 22 1 14 17-2M25 15l-1 12 13-3"/>',
  Key: '<g fill="none" stroke="currentColor" stroke-width="5"><circle cx="16" cy="16" r="11"/><path d="m24 24 23 23M33 32l6-6m2 14 7-7"/></g><circle cx="16" cy="16" r="3"/>',
  Crown:
    '<path d="M2 13 15 23 26 6l11 17 13-10-5 25H7Zm6 28h36v5H8Z"/><path fill="var(--ivory)" d="m26 19 4 8-4 7-4-7Z"/><circle cx="3" cy="11" r="3"/><circle cx="49" cy="11" r="3"/><circle cx="26" cy="5" r="3"/>',
}
export function symbol(mark: Trait) {
  const shape = mark in marks ? marks[mark as keyof typeof marks] : '<path d="M26 3 45 26 26 49 7 26Z"/>'
  return '<svg viewBox="0 0 52 52" aria-hidden="true" fill="currentColor">' + shape + '</svg>'
}
export const tag = (v: string) => '<span class="eyebrow">' + v + '</span>'
export const hint = (text: string) => '<span class="minor">' + text + '</span>'
export const stamp = (name: Trait) => '<span class="stamp ' + name + '">' + symbol(name) + name + '</span>'
export const flex = (...items: string[]) => '<div class="row">' + items.join('') + '</div>'
export const section = (heading: string, body: string, sub = '') =>
  '<section class="panel">' + flex(tag(heading), hint(sub)) + body + '</section>'
export const intro = (title: string, subtitle: string) =>
  '<div class="question"><h2>' + title + '</h2><p>' + subtitle + '</p></div>'
export const btn = (
  content: string,
  action: string,
  key: string | number = '',
  cls = 'soft',
  disabled = false
) =>
  '<button type="button" data-action="' +
  action +
  '" data-key="' +
  key +
  '" class="' +
  cls +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  content +
  '</button>'

export function tiny(c: Card) {
  return (
    '<span class="tiny ' +
    c.color +
    '">' +
    symbol(c.emblem) +
    label(c) +
    '<small>' +
    serial(c) +
    '</small></span>' +
    (c.power ? '<span class="ability">' + c.power + '</span>' : '')
  )
}
export function face(c: Card) {
  return (
    '<span class="face ' +
    c.color +
    '"><span class="corner">' +
    c.value +
    '</span><span class="emblem">' +
    symbol(c.emblem) +
    '</span><strong>' +
    c.color +
    ' ' +
    c.emblem +
    '</strong><span class="ref">' +
    serial(c) +
    (c.power ? ' · ' + c.power : '') +
    '</span></span>'
  )
}

// Buttons always refer to legal move indices. Groups narrow the choices without
// committing a move. Back unwinds one choice, Undo rewinds one complete move.
export class Menu {
  moves: Move[]
  choices: Move[]
  constructor(moves: Move[], filter?: string) {
    this.moves = moves
    this.choices = filter ? filter.split('.').map((i) => moves[Number(i)]!) : moves
  }
  list(op: Move[0]) {
    return this.choices.filter((m) => m[0] === op)
  }
  move(m: Move, caption: string, cls = 'choice') {
    return btn(caption, 'move', this.moves.indexOf(m), cls)
  }
  group(items: Move[], caption: string, cls = 'soft') {
    if (!items.length) return ''
    return btn(caption, 'group', items.map((m) => this.moves.indexOf(m)).join('.'), cls)
  }
  // Skip redundant levels when only one value of a field is possible.
  branch<T>(items: Move[], title: string, field: (m: Move) => T, display: (value: T, m: Move) => string) {
    const groups = new Map<T, Move[]>()
    for (const m of items) {
      const key = field(m)
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key)!.push(m)
    }
    if (groups.size < 2) return ''
    return (
      tag(title) +
      '<div class="choices">' +
      Array.from(groups, ([key, items]) => this.group(items, display(key, items[0]!), 'choice')).join('') +
      '</div>'
    )
  }
}
