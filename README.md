# First Colony v2 · elle.fc2

"Tiny SimCity, Mars objects only." A sibling of the original First Colony (\`Maker_ELLE\FIRST-COLONY\`, elle.fco, port 43162), which stays untouched. Port 43163, loopback only.

Phase 1 (Dec 20, 2026), following the locked Style A contract: straight top-down 64 px square grid, 24 × 16 starter map, two road tiers: Tier 1 Dirt Road (starter, 3 credits) and Tier 2 Paved Road (6 credits; painting it over dirt upgrades that tile for 3 credits; dirt and paved roads join up), both auto-tiled and drag-painted, 4-way rotatable buildings (R or Rotate), 6-slot greenhouses, power network with conduits and a Power overlay, TerraFab on the same map, rocket landing pad with launch animation, Grok tutorial calls, Earth chip orders, colonists Juno Park, Priya Vance, Otis Ruiz and Bo Achebe walking the roads.

## Layout
- \`prod\fc2_sys\\\`: \`index.html\`, \`app.css\`, \`art.js\` (asset loader + Style A fallbacks), \`game.js\`, \`server.py\`.
- \`prod\assets\\\`: Style A PNGs with the exact contract filenames (see \`prod\assets\README.txt\`). All 46 Style A PNGs by Lilah are here; only the 8 colonist sprites still use procedural fallbacks, and any missing PNG falls back automatically.
- Saves: browser localStorage key \`firstColony.v2\`.

## Start
\`run.bat\` opens it in the Deck Host. Standalone: \`python prod\fc2_sys\server.py\`, then open http://127.0.0.1:43163/.
Not registered in the ROM launcher (\`launches.json\`) or catalog.

## Controls
Left click places / selects. Drag with Road or Conduit to paint. Middle or right drag, or WASD / arrows, pans. Wheel or + / − zooms. R rotates. P pauses. Esc drops the tool.

## Test hooks
\`?speed=8\` speeds game time, \`?reset=1\` starts fresh. \`window.FC2\` exposes state for tests.
