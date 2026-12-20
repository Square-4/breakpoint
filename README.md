# BreakPoint

Live demo: https://square-4.github.io/breakpoint/

BreakPoint is a browser-local VALORANT tactical scouting and anti-strat utility built for coaches and IGLs. It profiles opponent Operator and Odin tendencies, clusters placeable utility casts across abstract 2-site schematics, assigns sample-size confidence tags to every finding, and prints a one-page match-day prep card.

## Screenshots

![BreakPoint Overview and Anti-Strats](docs/screenshots/01-overview-antistrats.png)

![BreakPoint Utility Map and Zone Clustering](docs/screenshots/02-utility-map-operator.png)

![BreakPoint Match-Day Prep Card](docs/screenshots/03-matchday-prep-card.png)

## What it does

- **Ranked anti-strat insights:** Surfacing Operator/Odin comfort holds, repeated Sentinel trap setups, force-buy swing patterns, and opening contact tempo with explicit counter-calls and caveats.
- **Confidence gating:** Every KPI, insight, weapon profile, and zone cluster carries a sample tag (`HIGH` for `n >= 15`, `MOD` for `n = 8..14`, `LOW` for `n < 8`) so small slices never read like guaranteed tendencies.
- **Interactive schematics:** Clickable zones filter rounds live; hover tooltips expose cast timing, player names, and win rates.
- **Operator & Odin profiler:** Separates holder share, preferred zones, economy thresholds, and win deltas.
- **One-page Match-Day Prep Card:** Print-ready layout (`@media print`) containing the top 3 counter-calls, weapon watchlist, and economy snapshot.
- **Local GRID JSONL importer:** Accepts either GRID Series Events JSONL (`player-used-ability`, `player-killed-player`, `round-ended`) or BreakPoint `RoundRecord` JSON arrays directly in browser memory.

## Data & IP disclosures

- **Synthetic demo dataset:** By default, BreakPoint runs on 216 deterministic seeded synthetic rounds (`src/data/demoRounds.ts`) representing three fictional team archetypes (`Apex Kinetic (Demo)`, `Ironclad GC (Demo)`, `Helios Five (Demo)`). The UI marks this clearly as `Synthetic Demo Telemetry`.
- **GRID telemetry privacy:** Raw GRID event files are excluded via `.gitignore` and never committed to this repository or sent to a backend. Parsing happens locally inside the user's browser tab. Note that GRID event schemas expose cast location rather than exact final landing coordinates for thrown utility.
- **Riot IP compliance:** All three maps (`Harborline`, `Spire`, `Foundry`) are original geometric SVG schematics with zero Riot Games map imagery, logos, or trademarks.

## Local development

```bash
npm install
npm test
npm run build
npm run dev
```

## Project structure

- `src/types.ts`: Domain schema for rounds, utility casts, filters, and insights.
- `src/data/maps.ts`: Original geometric schematics and zone coordinates.
- `src/data/demoRounds.ts`: Deterministic Mulberry32 synthetic scouting dataset.
- `src/engine/analytics.ts`: Filtering, weapon profiling, utility clustering, confidence weighting, and insight ranking.
- `src/engine/gridImporter.ts`: Browser-local GRID JSONL and BreakPoint JSON parser with coordinate normalization.
- `src/components/TacticalMap.tsx`: Interactive SVG schematic overlay.
- `src/components/PrepSheet.tsx`: Printable match-day prep brief.

## JetBrains tooling status

Update this section after opening the repository in WebStorm (with `.idea/` generated naturally by the IDE) and running your own verification/editing pass before submitting to Cloud9 x JetBrains Sky's The Limit 2026.

## License

MIT. See [LICENSE](./LICENSE).
