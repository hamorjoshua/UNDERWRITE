# Underwrite

You have twelve picks and four audits. Take a market card, select a ward, then choose a higher card of the same color or emblem to guarantee it. Wards earn their values at each audit they survive.

In the opening deal, acquire **Gold Moon 9**. Choose **Red Moon 6** as the ward and the 9 as its guarantor. Red guarantors will be sidelined at the first audit. Your Red 6 can still collect.

## Play

**Deals** offers eight fixed deals. Play blank or select three of six inscriptions. Each preset is a starting point. **Guide** replays a winning line from the opening while your position stays saved. **Undo** reverses the last decision, including its automatic consequences. The log records each move and the score it left behind.

**New run** plays Deals 01–03 in sequence. Start blank, earn a single inscription, then keep it on the same serial, move it or trade it for a pair. The next opening is previewed before the reward choice. Retry a lost deal with your rewards intact. Single play and runs have separate local saves.

See [Design and rules](DESIGN.md) for turn order, examples and the test catalogue.

## Running it

Node 22.18 or newer.

| Command | What it does |
| --- | --- |
| `npm ci` | Installs what the build needs |
| `npm run dev` | Serves the game while it is being worked on, without the offline parts |
| `npm test` | Runs the tests |
| `npm run build` | Checks the types and builds into `dist/` |
| `npm run preview` | Serves that build, offline parts included |

Anything merged into `main` is tested, built and published at <https://hamorjoshua.github.io/UNDERWRITE/>.

## Maintenance

- The card definitions and reward offers live in `src/cards.ts`. Each ordered deck, target and guide lives in `src/deals.ts`.
- `src/game.ts` enumerates legal moves and applies one move to a copy of the state. `src/session.ts` constructs a deal and validates saved move sequences.
- `src/main.ts` runs the app, saves decisions and handles the guide and menus. `src/view.ts`, `src/pieces.ts` and `src/style.css` draw the table.
- The [shared frame](src/frame/README.md) handles installation, updates, safe areas and offline assets. The game keeps its own saves under `underwrite:v1:` on the shared origin.

For an offline check, serve the production build, open it online and play one move. Wait for the worker to activate, go offline and reload. Undo should restore the opening. On iPhone, check the installed app in portrait and landscape, including after reopening an update.
