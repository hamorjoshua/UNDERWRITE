import assert from 'node:assert/strict'
import { test } from 'node:test'
import { badgeIcon, classicIcon, icon, traitIcon } from './icons.ts'
import { face } from './pieces.ts'
import { directory, talentLabels, type TalentMark } from './faces.ts'

test('story traits, classic marks and plain or framed talents use different illustrations', () => {
  const traits = ['Red', 'Blue', 'Green', 'Violet', 'Gold', 'Moon', 'Leaf', 'Crown', 'Star', 'Key'] as const
  const talents = Object.keys(talentLabels) as TalentMark[]
  const symbols = [
    ...traits.map(traitIcon),
    ...traits.map(classicIcon),
    ...talents.map(icon),
    ...talents.map(badgeIcon),
  ]
  const cells = symbols.map((art) => {
    assert.match(art, /aria-hidden="true"/)
    const match = art.match(/background-position:([\d.]+)% ([\d.]+)%/)
    assert.ok(match && Number(match[1]) <= 100 && Number(match[2]) <= 100)
    return match[0]
  })
  assert.equal(new Set(cells).size, symbols.length)
})

test('each biography includes both states of the disclosure control', () => {
  const entries = directory().split('<summary>').slice(1)
  assert.ok(entries.length > 0)
  for (const entry of entries) {
    const summary = entry.split('</summary>')[0]!
    assert.ok(summary.includes(icon('Expand')))
    assert.ok(summary.includes(icon('Collapse')))
  }
})

test('classic cards keep both printed traits and distinguish a run reward', () => {
  const card = { id: 0, color: 'Blue', emblem: 'Star', value: 5, power: null } as const
  const art = face(card)
  assert.ok(art.includes(classicIcon('Blue')))
  assert.ok(art.includes(classicIcon('Star')))
  assert.match(art, /Blue Star/)
  assert.ok(!art.includes(icon('Reward')))
  const earned = face({ ...card, power: 'Margin', extra: ['Coupon'] })
  assert.ok(earned.includes(icon('Reward')))
  assert.match(earned, /aria-label="Run reward"/)
})
