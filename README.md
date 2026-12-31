# 2027 Planner

A personal planner set over a live aurora. No account and no server: it runs in your browser and saves on your own device.

**To use it:** open `dist/2027-planner.html`. That single file is the whole planner.

- **Today:** type your day in one sentence, tasks with a live "now" line, supplements, reading, workout, water, habits, focus timer and the next two weeks
- **Week:** week and month calendars, drag tasks between days, repeating tasks
- **Goals, Habits, Workout, Focus, Journal:** progress, streaks, set tracking with rest timer, sessions, daily entries
- **Settings:** name, units, clock, backup and restore

Sentences it understands: `Gym at 6, call Mom at 7pm, dentist Friday 9:30am, drank 16 oz, read 20 pages, took creatine`

## Working on it

Plain HTML, CSS and JavaScript. Edit the files, open `index.html`, then rebuild the single file.

| Command | What it does |
|---|---|
| `node scripts/single-file.js` | Rebuilds `dist/2027-planner.html` |
| `node --test tests/parse.test.js` | Checks sentence reading, repeats and streaks |
| `node tests/e2e.js` | Clicks through every section (needs Playwright) |
| `node art/render.js` | Re-renders the pictures in `assets/` from the shaders in `art/` (needs Playwright) |

Data is stored in `localStorage` under `planner2027`. The typeface is Figtree (SIL Open Font License, see `assets/figtree-LICENSE.txt`).
