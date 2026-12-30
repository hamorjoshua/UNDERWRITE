import type { Card, Clause, Color, Power } from './cards.ts'

export const companies: Record<Color, { name: string; style: string; mark: string }> = {
  Red: {
    name: 'The Lift',
    mark: 'first-class passenger',
    style: 'The pickpockets work the promenade. Look for a stall with just 1 more nerve to earn a Close shave bonus.',
  },
  Blue: {
    name: 'The Deal',
    mark: 'gambler',
    style: 'Cardsharps like a familiar table. Keep a play together for a Hot streak, or keep a partner free to burst in.',
  },
  Green: {
    name: 'The Pen',
    mark: 'shipping agent',
    style: 'The forgers can turn a bill of lading into a fortune. Their false papers and pardons keep partners out of trouble.',
  },
  Gold: {
    name: 'The Box',
    mark: 'cabin passenger',
    style: 'Between the purser’s safe and the staterooms, the cracksmen have plenty to do. Their clergy can stall for anyone in the racket.',
  },
  Violet: {
    name: 'The Switch',
    mark: 'collector',
    style: 'The switch artists leave you with a convincing copy. Officers slip the cuffs once. The others can work behind a rival of equal nerve.',
  },
}

// A signature belongs to one print, never to a gaff. Keep its exact rule
// alongside the words the player sees. Position and arrival order play no part.
type Role = { value: number; power: Power; signature: Clause }
function role(value: number, power: Power, signature: Clause): Role {
  return { value, power, signature }
}
export const roles: Record<string, Role> = {
  C01: role(4, 'Margin', {
    text: 'Nella can work behind any stall with nerve 5, even without a match.',
    accepts: ({ backer }) => backer.value === 5,
  }),
  C02: role(5, 'Parity', {
    text: 'Orso can also stall for officers with nerve up to 5.',
    covers: ({ ward }) => ward.emblem === 'Star' && ward.value <= 5,
  }),
  C03: role(2, 'Margin', {
    text: 'Penny takes $3 extra with a doctor as her stall.',
    pays: ({ backer }) => (backer.emblem === 'Leaf' ? 3 : 0),
  }),
  C07: role(6, 'Margin', {
    text: 'The Widow can work behind any noble from the Lift, even one with less nerve.',
    accepts: ({ backer }) => backer.color === 'Red' && backer.emblem === 'Moon',
  }),
  C17: role(3, 'Patron', {
    text: 'As hook, Aunt Cherry takes $4 extra with a banker as her stall.',
    pays: ({ backer }) => (backer.emblem === 'Key' ? 4 : 0),
  }),
  C18: role(8, 'Patron', {
    text: 'Silas can also stall for any cleric, even another 8.',
    covers: ({ ward }) => ward.emblem === 'Crown',
  }),
  C25: role(3, 'Parity', {
    text: 'Sable can also stall for bankers with nerve up to 5.',
    covers: ({ ward }) => ward.emblem === 'Key' && ward.value <= 5,
  }),
  C32: role(7, 'Parity', {
    text: 'The Whistler can also stall for any hook from the Pen.',
    covers: ({ ward }) => ward.color === 'Green',
  }),

  C04: role(5, 'Shelter', {
    text: 'Kit adds $3 to the take when stalling for a hook with nerve 4.',
    backs: ({ ward }) => (ward.value === 4 ? 3 : 0),
  }),
  C05: role(4, 'Coupon', {
    text: 'Inés takes $2 extra with an officer as her stall, even at the first landing.',
    pays: ({ backer }) => (backer.emblem === 'Star' ? 2 : 0),
  }),
  C14: role(6, 'Coupon', {
    text: 'Any stall with nerve 7 can cover Isola and adds $2 to her take.',
    accepts: ({ backer }) => backer.value === 7,
    pays: ({ backer }) => (backer.value === 7 ? 2 : 0),
  }),
  C19: role(2, 'Coupon', {
    text: 'Mina takes $5 extra with a stall from the Deal, even at the first landing.',
    pays: ({ backer }) => (backer.color === 'Blue' ? 5 : 0),
  }),
  C20: role(7, 'Shelter', {
    text: 'Jo adds $2 to the take when stalling for another officer.',
    backs: ({ ward }) => (ward.emblem === 'Star' ? 2 : 0),
  }),
  C28: role(9, 'Shelter', {
    text: 'Madam Pearl adds $3 to the take when stalling for a hook from another racket.',
    backs: ({ ward }) => (ward.color !== 'Blue' ? 3 : 0),
  }),

  C10: role(3, 'Salvage', {
    text: 'Old Nettles takes $4 extra with a stall of nerve 5 or less.',
    pays: ({ backer }) => (backer.value <= 5 ? 4 : 0),
  }),
  C13: role(1, 'Salvage', {
    text: 'Lark takes $5 extra with a stall from the Pen.',
    pays: ({ backer }) => (backer.color === 'Green' ? 5 : 0),
  }),
  C15: role(5, 'Recourse', {
    text: 'Sister Rue takes $3 extra with a cleric as her stall.',
    pays: ({ backer }) => (backer.emblem === 'Crown' ? 3 : 0),
  }),
  C21: role(5, 'Salvage', {
    text: 'Belladonna adds $3 to the take when stalling for another doctor.',
    backs: ({ ward }) => (ward.emblem === 'Leaf' ? 3 : 0),
  }),
  C26: role(3, 'Recourse', {
    text: 'Rose takes $3 extra with a stall from another racket.',
    pays: ({ backer }) => (backer.color !== 'Green' ? 3 : 0),
  }),
  C31: role(7, 'Recourse', {
    text: 'Dame Sorrel takes $2 extra with a stall of nerve 4 or less.',
    pays: ({ backer }) => (backer.value <= 4 ? 2 : 0),
  }),

  C06: role(6, 'Guild', {
    text: 'Father Brass can also stall for any noble, even one with more nerve.',
    covers: ({ ward }) => ward.emblem === 'Moon',
  }),
  C08: role(5, 'Patron', {
    text: 'As hook, Milo takes $3 extra with a stall of nerve 7 or more.',
    pays: ({ backer }) => (backer.value >= 7 ? 3 : 0),
  }),
  C12: role(8, 'Guild', {
    text: 'Bishop Rook adds $2 to the take when stalling for a hook from the Box.',
    backs: ({ ward }) => (ward.color === 'Gold' ? 2 : 0),
  }),
  C22: role(9, 'Patron', {
    text: 'Mr. Gilt adds $3 to the take when stalling for another banker.',
    backs: ({ ward }) => (ward.emblem === 'Key' ? 3 : 0),
  }),
  C24: role(4, 'Guild', {
    text: 'Marcel can also stall for clergy of any nerve.',
    covers: ({ ward }) => ward.emblem === 'Crown',
  }),
  C29: role(3, 'Patron', {
    text: 'As hook, Saint Nobody takes $3 extra with a stall from the Box.',
    pays: ({ backer }) => (backer.color === 'Gold' ? 3 : 0),
  }),

  C09: role(3, 'Reissue', {
    text: 'Dove takes $4 extra with a stall from the Switch.',
    pays: ({ backer }) => (backer.color === 'Violet' ? 4 : 0),
  }),
  C11: role(6, 'Accord', {
    text: 'Lucan takes $3 extra behind a stall of equal nerve.',
    pays: ({ backer }) => (backer.value === 6 ? 3 : 0),
  }),
  C16: role(7, 'Reissue', {
    text: 'Vesper can work behind any officer with nerve 5 or more.',
    accepts: ({ backer }) => backer.emblem === 'Star' && backer.value >= 5,
  }),
  C23: role(5, 'Reissue', {
    text: 'Zora takes $3 extra with a stall of nerve 6 or 7.',
    pays: ({ backer }) => (backer.value === 6 || backer.value === 7 ? 3 : 0),
  }),
  C27: role(4, 'Accord', {
    text: 'Colm takes $3 extra behind a stall of nerve 4 or 5.',
    pays: ({ backer }) => (backer.value === 4 || backer.value === 5 ? 3 : 0),
  }),
  C30: role(2, 'Accord', {
    text: 'Violet Jack takes $4 extra with a doctor as his stall.',
    pays: ({ backer }) => (backer.emblem === 'Leaf' ? 4 : 0),
  }),
}

// Changes to the shared rules apply only to this print, including its gaffs.
export const shared: Partial<Record<Power, Clause & { when: string }>> = {
  Parity: {
    when: 'As stall',
    text: 'Cover any hook of equal nerve, or a hook in your own pose with up to 2 more.',
    covers: ({ ward, backer }) =>
      ward.value === backer.value || (ward.emblem === backer.emblem && ward.value <= backer.value + 2),
  },
  Patron: {
    when: 'As stall',
    text: 'Cover any hook with 1 or 2 less nerve, even if you share nothing.',
    covers: ({ ward, backer }) => backer.value > ward.value && backer.value <= ward.value + 2,
  },
  Guild: {
    when: 'As stall',
    text: 'Cover anyone in your racket, whatever their nerve.',
    covers: ({ ward, backer }) => backer.color === ward.color,
  },
  Reissue: {
    when: 'At a landing or pinched',
    text: 'Take $2 extra as a hook if you fit the wire. Once a trip, use your fix to walk free.',
    reissue: true,
    pays: ({ ward, risk }) => (ward.color === risk || ward.emblem === risk ? 2 : 0),
  },
  Recourse: {
    when: 'As hook or pinched',
    text: 'Anyone who shares your racket or pose can stall for you or take the fall for you, even with less nerve.',
    redeemMatch: true,
    accepts: ({ ward, backer }) => ward.color === backer.color || ward.emblem === backer.emblem,
  },
  Shelter: {
    when: 'At a landing',
    text: 'Add $4 when you step in as a ringer or replacement. From the cabin you can cover any hook with less nerve for one landing. Then both return free.',
    emergency: true,
    backs: ({ repaired }) => (repaired ? 4 : 0),
  },
}

export function signature(card: Card) {
  return card.printKey ? roles[card.printKey]?.signature : undefined
}
