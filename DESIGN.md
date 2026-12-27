# Underwrite design notes

## Pledges and exposure

The deal has sixteen cards. Four start in the purse, four in the market and eight in the source. Refill the market after each pick until the source empties. The fourth audit follows the twelfth pick.

A pledge joins a guarantor to a lower ward with a shared color or emblem. A card has one job at a time. Choose up to one new pair per pick. Before that, take at most one adjustment. Releasing a pledge puts its ward into default and frees the backer. Redeeming a default exchanges it for a free card of at least the same value.

Either side of a new pledge can be an existing guarantor. Deal with every exposed ward by giving it a free backer, taking another pledge’s backer or accepting default. Protect the newly formed pair and each repaired pair until this chain ends. Each such move settles a ward or removes it. A locked pair cannot be pulled apart again in that chain.

## Audits

Show two audit traits. After every third pick, start a fresh chain and set aside all matching guarantors. Matching free cards cannot serve as replacements during this audit. Resolve all exposures, then collect each surviving ward’s value and any bonuses. Return sidelined guarantors to the purse. Payouts accumulate even if a later pledge fails. Win at the target or lose after the fourth underpaid statement.

In Deal 01, the guided ninth pick takes Green Key 4 away from Blue Key 2 to back Green Key 3. Blue Leaf 5 can cover the 2, leaving Red Leaf 4 exposed. Use Violet Leaf 5, then cover Violet Leaf 4 with Violet Crown 5. The Blue audit takes Blue Leaf 5 out of service. Let the 2 default. The surviving wards pay 22.

## Inscriptions

**Stability** enables Parity, Patron and Coupon. Parity permits an equal number on a shared emblem. Patron permits a card exactly one lower without a shared trait. Coupon adds two if the same physical pair paid at the previous audit.

**Recovery** enables Reissue, Recourse and Salvage. Reissue doubles a ward repaired during the audit. Recourse allows redemption with a smaller matching card. Salvage retires its own free card to recover a default.

In a run, choose Coupon, Patron or Recourse after Deal 01. After Deal 02 you can also trade for Parity and Coupon. Try moving Coupon from Red Crown 7 to Blue Moon 1. You give up the chance to repeatedly collect on a high ward in exchange for more possible backers.

## What to test next

Watch pick nine in the first deal. Does the player anticipate what the next audit will undo? In the later deals, log the first time a guarantor is moved and the reason for moving it.

## Deal catalogue

Each guide is a replayable winning line. The search that supplied it knew the deck order. The guide scores are lower bounds on possible best scores. Human difficulty is unmeasured.

| Deal | Target | Blank guide |
| --- | ---: | ---: |
| 01 | 56 | 70 |
| 02 | 62 | 70 |
| 03 | 74 | 81 |
| 04 | 67 | 74 |
| 05 | 95 | 98 |
| 06 | 102 | 106 |
| 07 | 118 | 120 |
| 08 | 97 | 99 |

The test suite replays each deck blank and with every three-of-six selection. It also checks all nine paths through the reward choices, saved moves and 300 seeded games with inscriptions. Before changing a deck, update its guide and the score assertion together. Card IDs in the code start at zero. Printed serials start at 01.
