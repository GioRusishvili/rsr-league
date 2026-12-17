# CLAUDE.md

Project rules for working on this repository. Read README.md for the stack, data layout and standings rules.

## What this is

An unofficial fan site for the Tbilisi "რა? სად? როდის?" league. Astro + TypeScript, static, deployed to GitHub Pages under `/rsr-league/`. Data is in plain files under `data/`.

- The site text is Georgian only. Code, comments, README and this file are in English.
- Never use the club's logo. Never present the site as official.
- UI strings live in `src/i18n/ka.ts`. Internal links go through `src/lib/paths.ts` (never hard-code `/...` hrefs).
- Styling uses the CSS variables in `src/styles/tokens.css`. Change those before adding new colours.
- Build only what is asked. Leave extension points rather than half-built features.

## Hard rules

- **Never put fake, sample or test data in `data/`.** It goes on the live site. Test fixtures belong in `tests/fixtures/`.
- **Never guess a team match.** If a name in a screenshot does not match a team's `name` or `aliases` exactly (case, spaces, quotes and `*` are ignored), stop and ask. Say which name and what the candidates are.
- **Never silently fix data to make totals agree.** Report differences with the published table; the user decides.
- Teams are referenced only by `id`. Ids are stable: never rename an id. When a team renames, change `name` and add the old name to `aliases`.
- `sources/` holds originals (screenshots, transcriptions). It is in the repo but must never be published: do not move it under `public/` or import it from pages.
- Run `npm test` and `npm run build` before every commit that touches `data/` or `src/`.

## Git

- Repo-local identity: `user.name "GioRusishvili"`, `user.email "giorusishvili111@gmail.com"`.
- Do not credit Claude or AI anywhere: no `Co-Authored-By` trailers, no mention of Claude or AI in commit messages, PR titles/bodies or files.
- Small, logical commits with plain imperative messages ("Add II League tour 6 results").
- `main` is the default branch and deploys on push.

## Routine: Add a tour

Input from the user: the tour-results screenshot(s) (place, team, half 1, half 2, total) and the full-standings screenshot(s) after that tour.

1. Find the league and tour number (title of the results image, e.g. "ტური V – 13.12.2026"). Check `data/championships/<current>/leagues/<league>/league.yaml` has that tour with the right `date`. Add `authors`/`hosts` if the image names them.
2. Save the screenshots under `sources/<champ>/<league>/` as `tour-NN-results-1.webp`, `-2…` and `standings-after-tour-NN-1.webp`, `-2…` (keep the original format).
3. Transcribe the results. For every team name, find its id in `data/teams.csv` by `name` or `aliases` (`findTeamsByName` in `src/lib/teams.ts` does the exact, normalised match).
   - Exactly one match: use it.
   - No match or several: **stop and ask the user**. Is it a new team (add a row to `teams.csv` with a new `t-…` id and the captain from the standings table), a renamed team (add an alias), or a typo?
   - A name marked `*` in the results that is not in the standings table: ask whether it is a guest team. Guests get `guest` = `1`.
4. Write `tour-NN.csv` (two-digit number) with columns `team_id,half1,half2,total` (add `,guest` if any guest played). Keep the published order. If only totals are known, leave `half1`/`half2` empty.
5. Transcribe the full standings into `sources/<champ>/<league>/standings-after-tour-NN.csv`: `published_place,team_id,t1,…,tN,published_total`, with `*` before italic (fill-in) numbers.
6. Run `npm test`, `npm run build` and `npm run verify -- <champ> <league>`.
7. Report to the user: every difference `verify` lists (team, published vs computed), every name you could not match, and anything that looked odd in the images. Do not change data to hide a difference.
8. Commit: data + sources together, e.g. "Add II League tour 6 results".

## Routine: Start a new championship

1. Create `data/championships/<n>/championship.yaml` (`number`, `season`, `venue`, `leagues`).
2. For each league create `leagues/<id>/league.yaml` with `promote`, `relegate` (0 if unknown, with a `# TODO` comment) and the six `tours` (dates in quotes, leave out unknown dates).
3. Change `current` in `data/config.yaml` to `<n>`.
4. Reuse existing team ids from `teams.csv` for returning teams (match by name/alias; ask when unsure).
5. `npm test && npm run build`, then commit. Past championships keep their pages automatically.

## Adding a league (e.g. Super League)

Add it to `leagues` in `data/config.yaml` (`id`, Georgian `name`, `order`, optional `time`), list its id in the championship's `leagues`, create its `league.yaml`. No code changes needed.

## Useful files

- `src/lib/standings.ts` — standings rules (pure, tested). Optional `tieBreak` for an official tie-break later.
- `src/lib/validate.ts` — all data checks. Add new checks here with a test in `tests/validate.test.ts`.
- `src/lib/site.ts` — page helpers (match days for the next-tour card, sorted standings).
- `scripts/verify-totals.ts` — computed vs published table.
