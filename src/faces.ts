import type { Card, Color, Table } from './cards.ts'
import { cast, firstCast, person, print, printing, trait, description } from './print.ts'
import { companies, signature } from './companies.ts'
import { badgeIcon, icon, traitIcon } from './icons.ts'
import { btn, tag, hint } from './pieces.ts'

type Member = (typeof cast)[number]
export const nameOf = (c: Card) => person(c).name
export const talentLabels = {
  Ready: 'Action ready',
  Passive: 'Passive effect',
  Bonus: 'Scoring bonus',
  Timed: 'Waiting for trigger',
  Spent: 'Action spent',
}
export type TalentMark = keyof typeof talentLabels
export const legend = () =>
  '<div class="talent-key">' +
  (Object.keys(talentLabels) as TalentMark[]).map((mark) => icon(mark) + talentLabels[mark]).join('') +
  '</div>'
export function wording(c: Card, marks?: TalentMark[]) {
  const trick = signature(c)
  const rules = printing(trick ? 'bell-2' : 'bell-1')
  return [c.power!, ...(c.extra ?? [])]
    .map((p, i) => {
      const mark = marks?.[i]
      const labelText =
        mark === 'Spent' && trick && p === 'Reissue'
          ? 'Escape used · Wire bonus active'
          : mark && talentLabels[mark]
      const status = mark ? icon(mark) + ' ' + labelText + ' · ' : ''
      const { name, text, when } = rules[p]
      const label = tag(status + (i ? 'Gaff · ' : '') + when)
      const personal = trick && !i ? '<strong class="trick">' + trick.text + '</strong>' : ''
      return '<span class="talent">' + label + '<b>' + name + '</b> · ' + text + personal + '</span>'
    })
    .join('')
}

export type Role = 'Decoy' | 'Worker'

export function roleLine(m: Member, role: Role) {
  const line = role === 'Decoy' ? m.stall : m.hook
  return line.charAt(0).toUpperCase() + line.slice(1)
}

// The grand saloon shows the stall side of each card. Both sheets use the
// same coordinates, including for grifters from the first print.
export function image(m: Member, role?: Role) {
  const [sheet, x, y, n] = m.portrait as [number, number, number, number]
  return (
    '<span aria-hidden="true" class="portrait" style="background-image:url(./art/' +
    (role === 'Worker' ? 'worker-' : '') +
    sheet +
    '.webp);background-size:300% ' +
    n * 100 +
    '%;background-position:' +
    x * 50 +
    '% ' +
    (100 * y) / (n - 1) +
    '%"></span>'
  )
}
function traits(c: Card) {
  return (
    `<span class="home">${traitIcon(c.color)}${trait(c.color)}</span> ` +
    `<span class="duty">${traitIcon(c.emblem)}${trait(c.emblem)}</span>`
  )
}
function insignia(marks: TalentMark[]) {
  const symbols = marks.map((mark, i) => {
    const label = (i ? 'Gaff · ' : '') + talentLabels[mark]
    return `<span class="${mark}" role="img" aria-label="${label}" title="${label}">${badgeIcon(mark)}</span>`
  })
  return '<span class="insignia">' + symbols.join('') + '</span>'
}
export function face(
  c: Card,
  style: string,
  { role, marks = [], track = true }: { role?: Role; marks?: TalentMark[]; track?: boolean } = {}
) {
  const m = person(c)
  return (
    '<span class="portrait-card ' +
    style +
    ' ' +
    c.color +
    '" ' +
    (track ? 'data-piece="c' + c.id + '"' : '') +
    (role ? ' data-role="' + role + '"' : '') +
    '>' +
    '<span class="picture">' +
    image(m, role) +
    '<b class="denom">' +
    c.value +
    '</b>' +
    (marks.length ? insignia(marks) : '') +
    (c.extra?.length ? `<span class="badge" role="img" aria-label="Circuit reward">${icon('Reward')}</span>` : '') +
    '</span>' +
    '<span class="caption">' +
    (role ? '<span class="job">' + (role === 'Worker' ? 'Hook' : 'Stall') + '</span>' : '') +
    '<b>' +
    m.name +
    '</b><span class="marks">' +
    traits(c) +
    '</span>' +
    '<span class="power">' +
    print[c.power!].name +
    '</span>' +
    (role && !track && style === 'sample' ? `<span class="role-line">${roleLine(m, role)}</span>` : '') +
    '</span></span>'
  )
}
// Inspection flips only the example in the drawer's viewer or biography.
// The table always reflects the job assigned by the game.
export function sample(c: Card, role: Role = 'Decoy') {
  const m = person(c)
  const sides = (['Decoy', 'Worker'] as const)
    .map((side) => face(c, 'sample', { role: side, track: false }))
    .join('')
  return btn(
    `<span class="live">${m.name}. Stall. ${roleLine(m, 'Decoy')} Hook. ${roleLine(m, 'Worker')}</span>` +
      '<span class="sides" aria-hidden="true">' + sides + '</span>' +
      '<span class="flip-label">Flip to <span class="to-worker">Hook</span><span class="to-decoy">Stall</span></span>',
    'flip',
    '',
    'flip-card',
    false,
    role === 'Worker'
  )
}

export const detail = (c: Card, role?: Role, inspect = false) =>
  '<div class="identity">' +
  (inspect
    ? btn(
        image(person(c), role) + '<span>View<span class="live"> ' + nameOf(c) + ' card</span></span>',
        'view-card',
        c.id,
        'view-card'
      )
    : image(person(c), role)) +
  '<div><strong>' +
  nameOf(c) +
  '</strong> · Nerve ' +
  c.value +
  hint(
    '<span class="marks ' +
      c.color +
      '">' +
      traits(c) +
      '</span>'
  ) +
  '</div></div>'

function biography(m: Member) {
  const c = { ...m, id: 0, printKey: m.key }
  return (
    '<details><summary>' +
    detail(c) +
    icon('Expand') +
    icon('Collapse') +
    '</summary><div class="bio">' +
    tag(m.key + ' · ' + m.subject + ' · ' + description(m.color).one) +
    sample(c) +
    wording(c) +
    '</div></details>'
  )
}

export function directory(set?: Table['set']) {
  const entries =
    set === 'bell-1'
      ? firstCast.map(biography).join('')
      : (Object.keys(companies) as Color[])
          .map((coat) => {
            const { name, style } = companies[coat]
            return (
              '<h3>' +
              name +
              '</h3>' +
              hint(style) +
              cast
                .filter((c) => c.color === coat)
                .map(biography)
                .join('')
            )
          })
          .join('')
  return '<div class="cast-list">' + entries + '</div>'
}
