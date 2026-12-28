# Underwrite

Pick a market card, then tap a ward and a highlighted backer. A higher card with the same color or emblem normally qualifies. The backer is now tied up. Moving it exposes the old ward, and every third pick bars backers with a specified trait.

Tap an existing ward to compare its settlement price with the payments lost to default. You can also commit a free card as a reserve. Follow the arrows in the book of guarantees and collect the target by the fourth audit.

## Play

A new game draws from **192 verified shuffles**. Every card carries text. Choose a starting rank under **Deals**. The eight ranks raise the target on each shuffle. Retrying draws a different shuffle. During play, **Guide** demonstrates a separate example. Once a deal ends the guide can show its own solution. Undo stops at new information and the end of a live deal.

**New run** draws three different shuffles. Pick one of three extra abilities after each of the first two wins. The ability follows its serial number in subsequent deals alongside the usual print. Rank rises by two per stage, capped at 8. A loss ends the run.

**Practice** retains the original eight fixed puzzles, optional inscriptions and full undo. Previous saves remain available under Deals. A single deal, a run, a practice puzzle and a legacy run each have their own local save.

See [design and balance tests](DESIGN.md) for the rules, measurements and limitations.

## Running it

Node 22.18 or newer.

| Command | What it does |
| --- | --- |
| `npm ci` | Installs what the build needs |
| `npm run dev` | Serves the game while it is being worked on, without the offline parts |
| `npm test` | Replays the guides at all eight ranks and runs the rule, save and frame tests |
| `node scripts/benchmark.ts` | Compares three ways of playing the same shuffles |
| `npm run frame -- check` | Verifies the shared frame is unchanged |
| `npm run build` | Checks the types and builds into `dist/` |
| `npm run preview` | Serves that build, offline parts included |

Anything merged into `main` is tested, built and published at <https://hamorjoshua.github.io/UNDERWRITE/>.

## Maintenance

- `src/cards.ts` defines the abilities. `src/stock.ts` fixes the print run and shuffling algorithm. `src/deals.ts` supplies the original templates and studies.
- `src/planner.ts` makes decisions on visible information. `scripts/rank.ts` generates `src/catalogue.ts` offline. Keep previous print runs and catalogue indices stable when extending the card pool so old saves replay correctly.
- `src/session.ts` deals cards, offers rewards and validates saves. `src/game.ts` lists and applies legal moves.
- `src/main.ts` handles play, guides, saves and menus. The table and card movement live in `src/view.ts`, `src/pieces.ts`, `src/style.css` and `src/motion.ts`.
- The [shared frame](src/frame/README.md) handles installation, updates, safe areas and offline assets. The game keeps its own saves under `underwrite:v1:` on the shared origin.

For an offline check, serve the production build, open it online and play one move. Wait for the worker to activate, go offline and reload. Verify the same position, then start a new deal while offline. On iPhone, check the installed app in portrait and landscape, including after reopening an update.
