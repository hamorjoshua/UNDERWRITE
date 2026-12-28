import { inscription, type Card, type Trait } from './cards.ts'
import { classicIcon as symbol, icon } from './icons.ts'
import type { Move } from './game.ts'

export const two = (n: number) => String(n).padStart(2, '0')
export const serial = (c: Card) => '#' + two(c.id + 1)
export const label = (c: Card) => c.color + ' ' + c.emblem + ' ' + c.value
export const full = (c: Card) => label(c) + ' ' + serial(c)
export const tag = (v: string) => '<span class="eyebrow">' + v + '</span>'
export const hint = (text: string) => '<span class="minor">' + text + '</span>'
export const stamp = (name: Trait) => '<span class="stamp ' + name + '">' + symbol(name) + name + '</span>'
export const btn = (
  content: string,
  action: string,
  key: string | number = '',
  cls = 'soft',
  disabled = false,
  pressed?: boolean
) =>
  '<button type="button" data-action="' +
  action +
  '" data-key="' +
  key +
  '" class="' +
  cls +
  '" ' +
  (pressed === undefined ? '' : `aria-pressed="${pressed}" `) +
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
    symbol(c.color) +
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
    (c.extra?.length ? ' <span role="img" aria-label="Run reward">' + icon('Reward') + '</span>' : '') +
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
