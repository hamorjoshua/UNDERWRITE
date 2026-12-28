import type { Trait } from './cards.ts'

// marks.webp is a 10 × 5 grid. Each row has room for two sets of five.
// The same emblems describe different things in the story and in practice.
const traits: Record<Trait, number> = {
  Red: 0, Blue: 1, Green: 2, Violet: 3, Gold: 4,
  Moon: 5, Leaf: 6, Crown: 7, Star: 8, Key: 9,
}
const talents = { Ready: 10, Passive: 11, Bonus: 12, Timed: 13, Spent: 14 }
const icons = {
  ...talents,
  Deals: 20, Undo: 21, Log: 22, Tips: 23, Rules: 24,
  Crown: 35, Bell: 36,
  Reward: 40, Expand: 41, Collapse: 42, Selected: 43, Next: 44,
  Exposed: 45, Payment: 46,
}

function sprite(cell: number, name: string) {
  const x = ((cell % 10) * 100) / 9
  const y = Math.floor(cell / 10) * 25
  return `<span class="sigil" data-mark="${name}" aria-hidden="true" style="background-position:${x}% ${y}%"></span>`
}

export const icon = (name: keyof typeof icons) => sprite(icons[name], name)
export const badgeIcon = (name: keyof typeof talents) => sprite(talents[name] + 5, name + 'Badge')
export const traitIcon = (trait: Trait) => sprite(traits[trait], trait)
export const classicIcon = (trait: Trait) => {
  const column = traits[trait]
  return sprite(column < 5 ? 30 + column : 20 + column, 'Classic' + trait)
}
