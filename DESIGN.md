# Underwrite design notes

## The book of guarantees

Four cards start in the purse, four in the market and eight in the hidden source. Acquire once per pick and refill while possible. The next two audit traits are public. The ledger pairs a backer on the left with its ward on the right. A dashed red line means the backer faces the next embargo.

Before committing a pick you may make one adjustment. Release sends a ward to default and frees its backer. Redemption returns a defaulted ward to the purse and defaults a free card worth at least as much. Recourse can relax that price and Salvage can retire a card instead. The same ward can be backed again after redemption.

Then commit the pick.

- To **pledge**, choose a free card or an existing backer as the ward. Take another eligible card as backer. It must be higher and share a color or emblem unless its ability allows more. Moving either member from another pledge exposes that old ward. Repair each gap or default. Each new pair locks until the chain ends.
- To **reserve**, name a covered ward whose backer bears the upcoming audit trait. Commit a higher free card that survives this audit. It may cross both traits. The original pledge and substitute lock immediately. At audit the reserve automatically takes over, triggers any repair ability, then returns to the purse with the ward after payment. The sidelined original backer also returns. There is no fee.
- To **settle**, retire a covered ward for its face value immediately and free its backer. No later payment or redemption is possible for that ward.

When no pledge, settlement or reserve is available, closing the pick earns zero. This fallback prevents a dead end when the available cards are mutually incompatible. A legal contract removes the option.

Audit after picks 3, 6, 9 and 12. Sidelined backers open a fresh repair chain. The embargo includes ordinary and emergency substitutes. A ward may bear the audit trait and still collect. Covered wards pay face value plus applicable bonuses. Return emergency pairs and sidelined cards to the purse. Win on reaching the target, including by settlement. Fall short after the fourth audit and lose.

The repair panel stays in view while the ledger scrolls. It shows the ward and its ability, base payments at risk, and all eligible replacements. Choosing another exposed serial switches focus. Moving a backer identifies the ward it will expose.

A 4 backed by an at-risk 8 with two audits remaining illustrates the choice. Settle for 4 now, risk the 8 and make a repair for a possible 8 in base payments, or release it and forgo those payments until redemption. The warning quotes base exposure, excluding conditional bonuses.

## Shuffles, ranks and runs

The live catalogue has 192 entries. Each shuffles one of eight original card sets and assigns printed abilities from a pool of ten abilities. A local bag draws without replacement. The catalogue is finite and its orders can recur in later cycles. The game saves the deal, starting rank, reward choices and move list. Reloading restores the same game. A fresh attempt draws another order. New saves record edition 2. Unversioned ranked saves resume under the first edition, including reward offers and guide decisions. The original practice puzzles remain separate.

In a three-deal run, each new stage adds two ranks up to rank 8. Offers depend on the draw and previous choice. A reward adds a scoring ability to a card serial for the rest of the run. The same recipient cannot receive both rewards, and no reward duplicates the recipient’s print. The reference line stays legal. A reward can bring victory forward.

## Difficulty and card text

The planner evaluates a contract after each candidate purchase. It compares payments under both public risks, including automatic reserve cover and the cost of exposing an existing ward. It can look one repair ahead. Its market projection ends at the last revealed card. The decision function receives a new public projection on each move. It has no deck seed, solution or threshold.

To reproduce the 192 shuffles, run `node scripts/rank.ts > candidate.ts` and compare with `src/catalogue.ts`. Fourteen trials of the earlier policy anchor the opening ranks. Eighteen trials of the new planner set the upper targets. Rank 8 takes the highest demonstrated peak. Require strictly increasing targets spanning at least 14 points. Reject the guide if it can still beat Rank 1 with all text stripped. The selected guide must finish without any forced zero-payment closures. The tests replay winning guides at all 1,536 combinations of shuffle and rank.

Run `node scripts/benchmark.ts` for five other decision seeds per shuffle. All 960 attempts contribute to each rank. **Before** uses the new planner on the previous rules, decks and targets. **Read** uses that planner on the revised game. **Unread** plans on blank cards and replays those decisions with the printed effects still in force. **Plain** also removes the effects from scoring. **Earlier planner** runs the earlier policy on the revised game, with support for the available moves.

| Rank | Before | Read | Unread | Plain | Earlier planner |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 98.4% | 98.3% | 79.9% | 30.6% | 86.5% |
| 2 | 96.8% | 96.3% | 63.3% | 16.6% | 74.1% |
| 3 | 93.2% | 92.7% | 48.8% | 8.6% | 62.2% |
| 4 | 89.7% | 87.9% | 27.0% | 1.4% | 36.7% |
| 5 | 85.1% | 77.7% | 18.2% | 0.4% | 23.2% |
| 6 | 78.2% | 50.3% | 8.2% | 0.1% | 12.1% |
| 7 | 71.7% | 21.9% | 2.6% | 0.0% | 5.5% |
| 8 | 61.0% | 8.0% | 0.7% | 0.0% | 1.9% |

A second check removes random variation in the planner’s scores. It won 138 of 192 previous Rank 8 deals and 19 of 192 revised deals.

## What happened in play

The previous guides reserved 570 cards and collected 516 idle fees. The new guides used 2,304 picks for **1,803 pledges, 321 settlements and 180 reserves**. All 180 substitutes stepped in for their named wards. No fees were paid.

Across the 960 separate Rank 8 attempts, 11,520 picks led to 9,215 pledges, 1,680 settlements and 625 reserves. All 625 substitutes took over. The measurement checks the replacement against the live bond or the statement, independently of counting the move. No forced closure occurred in these attempts. An early win by settlement can still end a deal before the next audit.

The guide selector sees the final scores. The additional trials include wins and losses, use different decision seeds and share the same catalogue and planner family. These are repeated trials on selected decks. They cannot establish human difficulty, predict another bot’s win rate or prove that every winning route needs an ability. Run rewards can lower difficulty.

## Extending the cards

Add a named entry with rules text and a typed effect to the book in `src/cards.ts`. The registry supplies the power names and descriptions. Use a coverage predicate, a payment function or a redemption permission. A payment function sees both cards, the audit trait and whether the pair was repaired or repeated. Combining these effects needs no change to the move engine. A genuinely new type of move still needs legality, resolution and controls. Include new cards in a new print run and version its catalogue before shipping it. Keep old seeds and print runs readable for saves.

## Appendix · Original practice rules

The rest of this document describes the eight fixed studies and the original saved run only. The old printed targets and blank guides belong to that mode.

### Pledges and exposure

The deal has sixteen cards. Four start in the purse, four in the market and eight in the source. Refill the market after each pick until the source empties. The fourth audit follows the twelfth pick.

A pledge joins a guarantor to a lower ward with a shared color or emblem. A card has one job at a time. Choose up to one new pair per pick. Before that, take at most one adjustment. Releasing a pledge puts its ward into default and frees the backer. Redeeming a default exchanges it for a free card of at least the same value.

Either side of a new pledge can be an existing guarantor. Deal with every exposed ward by giving it a free backer, taking another pledge’s backer or accepting default. Protect the newly formed pair and each repaired pair until this chain ends. Each such move settles a ward or removes it. A locked pair cannot be pulled apart again in that chain.

### Audits

Show two audit traits. After every third pick, start a fresh chain and set aside all matching guarantors. Matching free cards cannot serve as replacements during this audit. Resolve all exposures, then collect each surviving ward’s value and any bonuses. Return sidelined guarantors to the purse. Payouts accumulate even if a later pledge fails. Win at the target or lose after the fourth underpaid statement.

In Deal 01, the guided ninth pick takes Green Key 4 away from Blue Key 2 to back Green Key 3. Blue Leaf 5 can cover the 2, leaving Red Leaf 4 exposed. Use Violet Leaf 5, then cover Violet Leaf 4 with Violet Crown 5. The Blue audit takes Blue Leaf 5 out of service. Let the 2 default. The surviving wards pay 22.

### Inscriptions

**Stability** enables Parity, Patron and Coupon. Parity permits an equal number on a shared emblem. Patron permits a card exactly one lower without a shared trait. Coupon adds two if the same physical pair paid at the previous audit.

**Recovery** enables Reissue, Recourse and Salvage. Reissue doubles a ward repaired during the audit. Recourse allows redemption with a smaller matching card. Salvage retires its own free card to recover a default.

In a run, choose Coupon, Patron or Recourse after Deal 01. After Deal 02 you can also trade for Parity and Coupon. Try moving Coupon from Red Crown 7 to Blue Moon 1. You give up the chance to repeatedly collect on a high ward in exchange for more possible backers.

### What to test next

Watch pick nine in the first deal. Does the player anticipate what the next audit will undo? In the later deals, log the first time a guarantor is moved and the reason for moving it.

### Deal catalogue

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
