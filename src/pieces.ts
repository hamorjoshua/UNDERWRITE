import { inscription, type Card, type Trait } from './cards.ts'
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

export const choose = (key: string, caption: string, cls = 'soft') => btn(caption, 'select', key, cls)
export const commit = (moves: Move[], m: Move, caption: string, cls = 'primary') => {
  const i = moves.indexOf(m)
  if (i < 0) throw Error('Move missing from this position')
  return btn(caption, 'move', i, cls)
}
export const zone = (label: string, contents: string, extra = '') =>
  '<section class="zone"><div class="heading">' + tag(label) + extra + '</div>' + contents + '</section>'
export const row = (...contents: string[]) => '<div class="row">' + contents.join('') + '</div>'
export function wording(c: Card) {
  return [c.power, ...(c.extra ?? [])]
    .flatMap((p) => (p ? ['<b>' + p + '</b> · ' + inscription(c, p)] : []))
    .join('<br>')
}
export function face(c: Card, expanded = false, track = true) {
  return (
    '<span ' +
    (track ? 'data-piece="c' + c.id + '" ' : '') +
    'class="face ' +
    c.color +
    (expanded ? ' large' : '') +
    '">' +
    '<span class="corners"><b>' +
    c.value +
    '</b><span>' +
    serial(c) +
    '</span></span>' +
    '<span class="seal">' +
    symbol(c.emblem) +
    '</span>' +
    '<span class="card-name">' +
    c.color +
    ' ' +
    c.emblem +
    '</span><span class="print">' +
    (c.power ?? 'Plain') +
    (c.extra ? ' +' : '') +
    '</span>' +
    (expanded && c.power
      ? '<span class="effect">' +
        [c.power, ...(c.extra ?? [])].map((p) => inscription(c, p)).join(' ') +
        '</span>'
      : '') +
    '</span>'
  )
}
export type Scene = { body: string; dock?: string; sheet?: { title: string; content: string } }
