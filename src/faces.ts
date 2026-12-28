import type { Card, Power } from './cards.ts'
import { cast, person, print, trait } from './print.ts'
import { icon, traitIcon } from './icons.ts'
import { tag, hint } from './pieces.ts'

type Member = (typeof cast)[number]
export const nameOf = (c: Card) => person(c).name
export const ability = (p: Power) => '<b>' + print[p].name + '</b> · ' + print[p].text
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
export const wording = (c: Card, marks?: TalentMark[]) =>
  [c.power!, ...(c.extra ?? [])]
    .map((p, i) => {
      const mark = marks?.[i]
      const status = mark ? icon(mark) + ' ' + talentLabels[mark] + ' · ' : ''
      return '<span class="talent">' + tag(status + (i ? 'Ribbon · ' : '') + print[p].when) + ability(p) + '</span>'
    })
    .join('')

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
    return `<span class="${mark}" role="img" aria-label="${label}" title="${label}">${icon(mark)}</span>`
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
    '</span>' +
    '<span class="caption"><b>' +
    m.name +
    '</b><span class="marks">' +
    traits(c) +
    '</span>' +
    '<span class="power">' +
    print[c.power!].name +
    '</span></span>' +
    (c.extra?.length ? '<span class="badge" aria-label="Run reward">+</span>' : '') +
    '</span>'
  )
}
export const detail = (c: Card) =>
  '<div class="identity">' +
  image(person(c)) +
  '<div><strong>' +
  nameOf(c) +
  '</strong> · ' +
  c.value +
  hint('<span class="marks ' + c.color + '">' + traits(c) + '</span>') +
  '</div></div>'

export function directory() {
  return (
    '<div class="cast-list">' +
    cast
      .map((m) => {
        const c = { ...m, id: 0, printKey: m.key }
        const role = m.subject
        return (
          '<details><summary>' +
          detail(c) +
          '</summary><div class="bio">' +
          tag(m.key + ' · ' + role) +
          wording(c) +
          '<p><i>' +
          m.story +
          '</i></p>' +
          hint(m.design) +
          '</div></details>'
        )
      })
      .join('') +
    '</div>'
  )
}
