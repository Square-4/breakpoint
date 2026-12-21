# BreakPoint

Live link: https://square-4.github.io/breakpoint/

Browser-only Valorant scouting sheet. Takes round logs (or uses the bundled demo rounds) and summarizes Op/Odin buys, Sentinel traps, buy-round win rates, and a one-page printable sheet.

Counts (`n`) show up everywhere so small samples don't look like solid habits. Anything under 8 rounds is marked `low`, 8-14 is `ok`, 15+ has no warning.

![Notes and map](docs/screenshots/01-overview-antistrats.png)

![Util map](docs/screenshots/02-utility-map-operator.png)

![Print sheet](docs/screenshots/03-matchday-prep-card.png)

## Data

- Default view loads 216 fake rounds generated with a fixed seed (`src/data/demoRounds.ts`) for three made-up teams (`Northside Five`, `Westline`, `Old Pier`).
- Under **Import**, you can paste or load GRID Series Events `.jsonl` files locally in the browser tab. `.gitignore` ignores `*.jsonl` so raw files don't get committed. Note that GRID events record cast location rather than landing location.
- Map boxes (`Dock`, `Tower`, `Mill`) are basic SVGs with no Riot art or names.

## Local dev

```bash
npm install
npm test
npm run build
npm run dev
```

## License

MIT. See [LICENSE](./LICENSE).
