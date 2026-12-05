[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Iruwae/best-space-exploration-game-20261204-1200-entry-r4/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Iruwae/best-space-exploration-game-20261204-1200-entry-r4/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# OUTRUN THE SUPERNOVA — sling 12 worlds, land the rover on 36 sites, bank 6 relics before the star blows

A complete space exploration game for the [make.fun space exploration bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200). The star of the Kestrel Reach is dying: **12 sols until the supernova**. Pilot the survey vessel *Wayfinder*, chart twelve named worlds, and escape before the blast.

## The two mechanics that decide everything

1. **SUPERNOVA COUNTDOWN** — every jump costs time. A direct burn costs fuel *and* 1 sol; a gravity slingshot costs **0 fuel and 0 sols** and raises your survey chain (×2–×5). The star swells and reddens in three phases as the clock runs down, and under 3 sols the whole frame pulses red.
2. **ROVER SURFACE SALVAGE** — land on any world (L) and the view drops to the surface: drive the rover across seeded terrain to gold beacons. **Relics can only be taken by the rover, never from orbit.** The rover runs on a battery — drive too far and it limps home on its own.

Plus the spine from the earlier entries, kept and strengthened: gravity slingshot chains, a three-step anomaly (The Signal → Derelict Ark → The Core, and scanning The Core buys back 2 sols), 36 named hidden sites, a periodic comet worth +150 data, a fuel economy, and a discovery log that remembers everything.

## Win / lose

- **Win:** survey all 12 worlds, bank all 6 relics, and burn clear of the system before the supernova.
- **Lose:** the clock hits zero (the star blows), or the fuel runs out drifting between worlds.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit http://localhost:8137/). Click a world to target it, **B** to burn, **S** to scan, **L** to land the rover (A/D to drive, Space to hop, Esc to return). No network, no build step — plain canvas 2D and DOM HUD, all art drawn in code from seeded noise.

## Files

- `game/src/config.js` — every tuning number, the twelve worlds, 36 sites, 6 relics
- `game/src/world.js` — the expedition state and its rules
- `game/src/flight.js` — thrust, drift, burns, slingshots
- `game/src/rover.js` — surface mode, battery, salvage
- `game/src/scan.js` — the scan ring, site reveals, the comet
- `game/src/planets.js` — planet textures, baked once from seeded noise
- `game/src/render.js` — the orbit chart and the rover surface
- `game/src/shots.js` — the four staged screenshot states
- `game/src/main.js` — the loop and the HUD
- `main.ts` — the entry program: copies `game/` + `screenshots/` to the output and writes `dossier.json` with the kit's `buildDossier`

## Screenshots

Four states, each a different moment of play:

1. `1-cover.jpg` — mid-flight through Ondarion's gravity ring, star already orange, SLINGSHOT ×3
2. `2-scan.jpg` — the scan ring answering: RELIC VAULT DETECTED on Veyl
3. `3-rover.jpg` — the rover on Ysolde's surface at the gold vault beacon, RELIC 3/6
4. `4-decision.jpg` — 4 sols left, 22 fuel: burn (35 fuel, 1 sol) vs slingshot (0 fuel, 0 sols) vs rover detour

## License

MIT. All art, names, and code are original, drawn and written for this entry.
