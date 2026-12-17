# rsr-league

An unofficial fan website for the Tbilisi "რა? სად? როდის?" (What? Where? When?) league: results, standings and the schedule of the Tbilisi Open Championship, made to be read on a phone right after a tour.

**Live:** https://giorusishvili.github.io/rsr-league/

The championship is organised by the Georgian Intellect Club "რა? სად? როდის?". This site is not affiliated with the club, does not use its logo and is not an official source. It is also a portfolio project.

The site is in Georgian. Code, comments and docs are in English.

## Stack

- [Astro](https://astro.build) + TypeScript, static output, almost no client JavaScript (one tiny inline script picks the next tour in the browser).
- Data in plain YAML/CSV files in this repo. No database, CMS or admin panel.
- [Zod](https://zod.dev) validates every data file at build time. A bad file fails the build with a message that names the file and line.
- [Vitest](https://vitest.dev) for the standings logic and data validation.
- GitHub Pages, deployed by GitHub Actions on every push to `main` and once a week.
- Font: Noto Sans Georgian (OFL), self-hosted from `src/assets/fonts/`. Its digits are equal-width, so score columns line up.

## Run locally

Requires Node.js 22.23 or newer.

```bash
npm install
npm run dev        # http://localhost:4321/rsr-league/
```

Other commands:

```bash
npm test           # Vitest: standings rules + data validation
npm run typecheck  # tsc --noEmit
npm run build      # validates data/ and builds dist/
npm run preview    # serve dist/ locally
npm run verify     # compare computed standings with a published table (see below)
```

## Deploy

`.github/workflows/deploy.yml` runs on every push to `main`, every Monday at 02:17 UTC, and on demand (Actions → "Test and deploy" → Run workflow). It runs the tests, the type check and the build, then publishes `dist/` to GitHub Pages. Nothing deploys if any step fails.

One-time setup: in the repository settings, **Pages → Build and deployment → Source** must be **GitHub Actions**.

The site lives under `/rsr-league/`, so `astro.config.mjs` sets `site` and `base`. Every internal link is built with `src/lib/paths.ts`, so never hard-code `href="/..."`.

## Data layout

```
data/
  config.yaml                  # current championship + league list (id, Georgian name, order, default time)
  teams.csv                    # one global team registry: id, name, captain, aliases (| separated)
  championships/
    71/
      championship.yaml        # number, season label, venue, leagues taking part
      leagues/
        II/
          league.yaml          # promote, relegate, tours: [{n, date, time, venue, hosts[], authors[]}]
          tour-01.csv          # team_id, half1, half2, total[, guest]
          ...
        I/league.yaml
        higher/league.yaml
sources/71/II/                 # original screenshots + transcription of the published table (in the repo, never published)
```

Notes:

- **Teams** are referenced only by their stable `id` (e.g. `t-integraciebi`), never by name. Teams move between leagues and championships, so there is one global `teams.csv`. Put old names and alternate spellings in `aliases`.
- **Dates** are ISO strings in quotes (`"2026-12-13"`). Leave `date` out when it is unknown.
- **Tour CSV:** `half1`/`half2` may both be empty when only the tour total was published. The optional `guest` column (`1`) marks teams that played the tour but are not part of the league table (shown with `*` on the tour page, ignored by the standings).
- **No fake data in `data/`.** Test fixtures live in `tests/fixtures/`.

Validation fails the build on, for example: an unknown team id, a half above 12, `half1 + half2 != total`, one half given without the other, a duplicate team in a tour, a name or alias used by two teams, a tour file not listed in `league.yaml`, results for a tour without a date, or a badly named file.

## Standings rules

All in `src/lib/standings.ts`, a pure module with tests in `tests/standings.test.ts`:

1. A tour counts once it has at least one (non-guest) result row.
2. Every team that played any counted tour is in the table. A team that missed a counted tour gets that tour's lowest total; the cell is shown in italics. This also covers teams that joined late.
3. Total = the sum over the counted tours.
4. Sort by total, descending. Equal totals share a place, shown as a range like `5–9`. No tie-break is applied because the official one is unknown. `computeStandings` takes an optional `tieBreak` (and `tieBreakFromOrder()` for a published official order) for when it becomes known.
5. Promotion and relegation lines come from `league.yaml`; `0` draws no line. If a shared place straddles a line, it is marked as undecided instead of guessing.

## Checking data against the published table

`sources/<champ>/<league>/standings-after-tour-NN.csv` is a transcription of the organisers' full table (`*` before a number = an italic fill-in). `npm run verify -- 71 II` recomputes the standings from `data/` and lists every team whose total or tour cells differ. It never changes data.

## Adding things later

The structure is meant to grow by adding files and pages:

- **New tour / new championship:** see `CLAUDE.md`.
- **Super League, Business League:** add the league to `config.yaml`, list it in a `championship.yaml`, and add its folder.
- **Past championships:** add `data/championships/<n>/`. Championship, standings and tour pages are generated for every championship folder.
- **Team pages:** `teams.csv` already gives each team one id across championships.
- **English:** UI strings are in `src/i18n/ka.ts`. Add `en.ts` with the same keys.
- **Custom domain:** change `site`/`base` in `astro.config.mjs` and add `public/CNAME`.

## License

No license has been chosen for the code yet. Font: SIL Open Font License (see `src/assets/fonts/OFL-LICENSE.txt`). Results data comes from the organisers' public posts.
