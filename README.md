# Underwrite

Buy a card, then **pledge**, **reserve** or **settle**. A pledge pairs a ward with a backer. Moving that backer exposes its old ward. Every third purchase brings an audit.

When the next audit threatens a backer, reserve a free card for that ward. The substitute must survive the audit and either match a trait or be worth at least as much as the ward. Both the pledge and the substitute are locked. After payment, the original backer returns and the substitute is free.

Settlement pays face value now and retires the ward. Default loses the ward and its future payments until recovery. Reach the target by the fourth audit.

## Play

A new game draws from **192 verified shuffles**. Every card carries text. Choose a starting rank under **Deals**. The eight ranks raise the target on each shuffle. Retrying draws a different shuffle. During play, **Guide** demonstrates a separate example. Once a deal ends the guide can show its own solution. Undo stops at new information and the end of a live deal.

**New run** draws three different shuffles. Pick one of three extra abilities after each of the first two wins. The ability follows its serial number in subsequent deals alongside the usual print. Rank rises by two per stage, capped at 8. A loss ends the run.

**Practice** retains the original eight fixed puzzles, optional inscriptions and full undo. New ranked deals and runs use the fourth edition. Saves from the first three editions keep their cards, rules, rewards, targets and guides. A single deal, a run, a practice puzzle and a legacy run each have their own local save.

See [design and balance tests](DESIGN.md) for the rules, measurements and limitations.

## Running it

Node 22.18 or newer.

| Command | What it does |
| --- | --- |
| `npm ci` | Installs what the build needs |
| `npm run dev` | Serves the game while it is being worked on, without the offline parts |
| `npm test` | Replays the guides at all eight ranks and runs the rule, save and frame tests |
| `node scripts/benchmark.ts` | Compares play with and without reserving, and tests the effect of card text |
| `node scripts/benchmark.ts 5 192 10001` | Tests the same rules on 192 consecutive deals outside the catalogue |
| `npm run frame -- check` | Verifies the shared frame is unchanged |
| `npm run build` | Checks the types and builds into `dist/` |
| `npm run preview` | Serves that build, offline parts included |

Anything merged into `main` is tested, built and published at <https://hamorjoshua.github.io/UNDERWRITE/>.

## Maintenance

- `src/cards.ts` defines the abilities. `src/stock.ts` fixes the print run and shuffling algorithm. `src/deals.ts` supplies the original templates and studies.
- `src/planner.ts` makes decisions on visible information. `scripts/rank.ts` generates `src/catalogue.ts` offline. The first edition uses `src/previous.ts` and `src/original.ts`. The second and third catalogues live in `src/second.ts` and `src/third.ts`. The current generator fixes all targets in `scripts/calibrate.ts` before looking for a demonstration. Keep previous print runs and catalogue indices stable when extending the card pool so old saves replay correctly.
- `src/session.ts` deals cards, offers rewards and validates saves. `src/game.ts` lists and applies legal moves.
- `src/main.ts` handles play, guides, saves and menus. The table and card movement live in `src/view.ts`, `src/pieces.ts`, `src/style.css` and `src/motion.ts`.
- The [shared frame](src/frame/README.md) handles installation, updates, safe areas and offline assets. The game keeps its own saves under `underwrite:v1:` on the shared origin.

For an offline check, serve the production build, open it online and play one move. Wait for the worker to activate, go offline and reload. Verify the same position, then start a new deal while offline. On iPhone, check the installed app in portrait and landscape, including after reopening an update.
