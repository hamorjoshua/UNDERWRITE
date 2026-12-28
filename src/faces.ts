import type { Card, Color, Table } from './cards.ts'
import { cast, firstCast, person, print, printing, trait } from './print.ts'
import { companies, signature } from './companies.ts'
import { badgeIcon, icon, traitIcon } from './icons.ts'
import { tag, hint } from './pieces.ts'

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
          ? 'Escape used · Bell bonus active'
          : mark && talentLabels[mark]
      const status = mark ? icon(mark) + ' ' + labelText + ' · ' : ''
      const { name, text, when } = rules[p]
      const label = tag(status + (i ? 'Ribbon · ' : '') + when)
      const personal = trick && !i ? '<strong class="trick">' + trick.text + '</strong>' : ''
      return '<span class="talent">' + label + '<b>' + name + '</b> · ' + text + personal + '</span>'
    })
    .join('')
}

export function image(m: Member) {
  const [sheet, x, y, n] = m.portrait as [number, number, number, number]
  return (
    '<span aria-hidden="true" class="portrait" style="background-image:url(./art/' +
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
    const label = (i ? 'Ribbon · ' : '') + talentLabels[mark]
    return `<span class="${mark}" role="img" aria-label="${label}" title="${label}">${badgeIcon(mark)}</span>`
  })
  return '<span class="insignia">' + symbols.join('') + '</span>'
}
export function face(c: Card, style = 'tile', marks: TalentMark[] = [], track = true) {
  const m = person(c)
  return (
    '<span class="portrait-card ' +
    style +
    ' ' +
    c.color +
    '" ' +
    (track ? 'data-piece="c' + c.id + '"' : '') +
    '>' +
    '<span class="picture">' +
    image(m) +
    '<b class="denom">' +
    c.value +
    '</b>' +
    (marks.length ? insignia(marks) : '') +
    (c.extra?.length ? `<span class="badge" role="img" aria-label="Run reward">${icon('Reward')}</span>` : '') +
    '</span>' +
    '<span class="caption"><b>' +
    m.name +
    '</b><span class="marks">' +
    traits(c) +
    '</span>' +
    '<span class="power">' +
    print[c.power!].name +
    '</span></span></span>'
  )
}
export const detail = (c: Card) =>
  '<div class="identity">' +
  image(person(c)) +
  '<div><strong>' +
  nameOf(c) +
  '</strong> · ' +
  c.value +
  hint(
    '<span class="marks ' +
      c.color +
      '">' +
      traits(c) +
      (signature(c) ? '<span>' + companies[c.color].name + '</span>' : '') +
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
    tag(m.key + ' · ' + m.subject) +
    wording(c) +
    '<p><i>' +
    m.story +
    '</i></p>' +
    (m.design ? hint(m.design) : '') +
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
              ' · ' +
              coat +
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
