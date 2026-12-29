<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/banner/firstcolony-banner-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/banner/firstcolony-banner-light.png">
  <img alt="firstCOLONY: Build a tiny colony on Mars, one greenhouse at a time." src="docs/banner/firstcolony-banner-light.png" width="100%">
</picture>

# First Colony v2 · elle.fc2

"Tiny SimCity, Mars objects only." A sibling of the original First Colony (`Maker_ELLE\FIRST-COLONY`, elle.fco, port 43162), which stays untouched. Port 43163, loopback only.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/firstcolony-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/firstcolony-light.png">
  <img alt="firstCOLONY showing a Mars colony with a rocket catcher, solar panels, and the build menu open." src="docs/screenshots/firstcolony-light.png" width="100%">
</picture>

## Features
- Straight top-down 64 px square grid, 24 × 16 starter map, fixed upright orientation, procedural Mars terrain, two road tiers (Dirt Road 3¢, Paved Road 6¢ / 3¢ upgrade), 5-slot Greenhouses, power network with conduits and Power Grid slice, Capacitor Silos, TerraFab Chip Fab with rotary wafer-etching mini-game, Rocket Catcher & Landing Pad, Grok tutorial calls, and colonists Juno Park, Priya Vance, Otis Ruiz, and Bo Achebe.
- **Earth Chip Market** (Sell & Buy tabs, Orbital Obsidian dark and Solar Alabaster light skins):
  - **Chip grades**: **Basic**, **Etched**, and **Precision** stored separately (old saves migrate existing chips to Basic). Passive TerraFab runs mint Basic chips (35% Etched with UV Lithography Optics); manual wafer etching awards Precision (optimal alignment), Etched (1 extra full 8-step dial loop), or Basic (2 or more extra full loops). With UV Lithography Optics, one extra full loop is forgiven, and a Precision result also mints a bonus Basic chip.
  - **Moving Earth prices**: Per-grade prices drift every sol with mean reversion, demand spikes/dips, news blurbs, inline sparklines, and trend arrows. Existing Earth Order contracts remain as bonus deals (consuming Basic chips first), alongside Capacitor energy transmission.
  - **Earth Supply Catalog & Supply Rockets**: Order **Hybrid Mars Seeds** (35¢, 1 sol), **Prefab Building Parts** (65¢, 1 sol, −35% next building cost), **Colony Rover Kits** (140¢, 2 sols, patrols roads + speeds TerraFab/Capacitors), **UV Lithography Optics** (220¢, 2 sols), and **Orbital Weather Array Kit** (180¢, 2 sols, market forecasts + +2⚡ per Solar Array, ready for sandstorms & Arcadia water). Purchases arrive via animated Mars supply rockets after N sols.

## Layout
- `prod/fc2_sys/`: `index.html`, `app.css`, `art.js` (asset loader + Style A fallbacks), `game.js`, `rw-shell.css`, `rw-shell.js`, `server.py`.
- `prod/assets/`: Style A PNGs with the exact contract filenames.
- Saves: browser localStorage key `firstColony.v2`.

## Start
`run.bat` opens it in the Deck Host. Standalone: `python3 prod/fc2_sys/server.py`, then open http://127.0.0.1:43163/ (add `?skin=light` for Solar Alabaster or `?skin=dark` for Orbital Obsidian).

## Controls
Left click places or selects. Drag with Road or Conduit to paint. Left-drag with no tool, middle or right drag, or WASD / arrow keys pans. Wheel or + / − zooms. P toggles Power Grid slice. Esc drops the tool.

## Test hooks
`?speed=8` speeds game time, `?reset=1` starts fresh, `?skin=light|dark` sets the Rosewood skin. `window.FC2` exposes colony and market state for tests.
