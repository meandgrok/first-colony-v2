/* First Colony v2 · elle.fc2 — Step 1.5: Rockets-Only Skill Check + Animated Chopsticks + Rotating Builder Box.
   Straight top-down 64px square grid, crispy pixel scaling preserved (imageSmoothingEnabled = false).
   Blank Mars on New Colony + Setup Rocket -> Builder Box puzzles for building assembly ->
   Rockets-only moving-needle skill check for catching & launching with Lilah's chopstick/Starship sprites. */
(function () {
  "use strict";
  var A = window.FC2Art, T = 64, MW = 24, MH = 16;
  var SETUP_ROCKET_SCALE = 1.32;
  var SAVE_KEY = "firstColony.v2";
  var $ = function (id) { return document.getElementById(id); };
  var qs = new URLSearchParams(location.search);
  var SPEED_MULT = Math.max(1, Math.min(20, +qs.get("speed") || 1));

  // ---------- catalog ----------
  var ROT = ["s", "e", "n", "w"];
  var DIRV = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
  var B = {
    habitat: { name: "Habitat Dome", cost: 120, rot: true, beds: 4, power: 2, sprite: "bldg_habitat", blurb: "Houses 4 colonists. Uses 2 power." },
    solopod: { name: "Solo Pod", cost: 30, rot: false, beds: 1, power: 1, sprite: "bldg_solo_pod", blurb: "1×1 starter domicile. Houses 1 colonist, cramped. Uses 1 power." },
    greenhouse: { name: "Greenhouse", cost: 90, rot: true, power: 2, sprite: "bldg_greenhouse", blurb: "5 planting slots. Uses 2 power." },
    terrafab: { name: "TerraFab Chip Fab", cost: 180, rot: true, power: 4, sprite: "bldg_terrafab", blurb: "Makes chips for Earth. Uses 4 power, needs a road and a worker." },
    solar: { name: "Solar Power Array", cost: 70, rot: false, spin: true, power: -10, sprite: "bldg_solar_array", blurb: "Makes 10 power. Covers 3 tiles around it." },
    capacitor: { name: "Capacitor Silo", cost: 50, rot: false, power: 0, capacity: 25, sprite: "bldg_capacitor_silo", blurb: "1×1 energy bank. Stores surplus Solar power to transmit & sell to Earth for credits." },
    conduit: { name: "Power Conduit", cost: 4, rot: false, power: 0, sprite: "tile_power_conduit", blurb: "Carries power along the ground, even under roads." },
    catcher: { name: "Rocket Catcher", cost: 150, rot: false, power: 1, sprite: "bldg_landing_pad", blurb: "Tower + chopstick arms to catch & launch colony rockets. Needs power." },
    pad: { name: "Rocket Landing Pad", cost: 250, rot: false, power: 1, sprite: "bldg_landing_pad", blurb: "Earth's rocket lands here to take orders." },
    road: { name: "Dirt Road", cost: 3, rot: false, blurb: "Tier 1 starter road. Drag to lay. Roads join up by themselves." },
    paved: { name: "Paved Road", cost: 6, rot: false, blurb: "Tier 2 paved road. Drag to lay, or paint over Dirt Road to upgrade it (3¢). Paved and dirt roads join up." }
  };
  var CREW = [
    { id: "juno", name: "Juno Park", role: "Botanist", tint: "#6cc070" },
    { id: "priya", name: "Priya Vance", role: "Chip-fab tech", tint: "#d070c0" },
    { id: "otis", name: "Otis Ruiz", role: "Engineer", tint: "#e0a040" },
    { id: "bo", name: "Bo Achebe", role: "Rover pilot", tint: "#6090e0" }
  ];
  var ORDERS = [
    { title: "Earth's first chips", text: "Ground Control here. Earth needs {n} TerraFab chips to start the new relay station. Ship them from the landing pad.", chips: 4, reward: 120 },
    { title: "Lab bench restock", text: "Research labs in Nairobi are out of chips. {n} chips would save the semester.", chips: 6, reward: 170 },
    { title: "Weather satellites", text: "The weather satellites need {n} fresh chips before dust season.", chips: 8, reward: 230 },
    { title: "Station resupply", text: "Orbital station wants {n} chips for its blender bots and air scrubbers.", chips: 10, reward: 290 },
    { title: "Harvest Festival", text: "Earth's Harvest Festival drones need {n} chips. Make it shine, boss.", chips: 12, reward: 360 }
  ];
  var GROW_MS = 9000;
  var CHIP_MS = 12000;
  var SOL_MS = 60000;
  var EAT_MS = 20000;
  var SOLAR_RADIUS = 3;
  var CAP_MAX = 25;
  var CAP_CREDIT_RATE = 4;
  var PREFAB_DISCOUNT = 0.35;
  var CHIP_GRADES = ["basic", "etched", "precision"];
  var MARKET_GRADES = {
    basic:     { id: "basic",     name: "Basic",     sym: "▣", base: 26, min: 16, max: 42 },
    etched:    { id: "etched",    name: "Etched",    sym: "◆", base: 48, min: 30, max: 78 },
    precision: { id: "precision", name: "Precision", sym: "✦", base: 84, min: 54, max: 138 }
  };
  var MARKET_EVENTS = [
    { id: "fab_shortage",   title: "Earth fab shortage: Precision +40%",     mult: { basic: 1.04, etched: 1.12, precision: 1.40 }, duration: 3, tone: "up" },
    { id: "relay_rush",     title: "Orbital relay rush: Etched +30%",        mult: { basic: 1.05, etched: 1.30, precision: 1.08 }, duration: 3, tone: "up" },
    { id: "drone_boom",     title: "Consumer drone boom: Basic +35%",        mult: { basic: 1.35, etched: 1.08, precision: 1.00 }, duration: 2, tone: "up" },
    { id: "silicon_glut",   title: "Silicon glut on Earth: Basic −25%",      mult: { basic: 0.75, etched: 0.92, precision: 0.98 }, duration: 2, tone: "down" },
    { id: "tariff_spike",   title: "Cleanroom tariff spike: Precision +35%", mult: { basic: 0.95, etched: 1.15, precision: 1.35 }, duration: 3, tone: "up" },
    { id: "lunar_dip",      title: "Lunar foundry surplus: Etched −20%",     mult: { basic: 0.94, etched: 0.80, precision: 0.95 }, duration: 2, tone: "down" },
    { id: "telescope_bid",  title: "Deep-space optics bid: Precision +45%",  mult: { basic: 1.00, etched: 1.10, precision: 1.45 }, duration: 2, tone: "up" },
    { id: "steady_markets", title: "Calm Earth markets: steady demand",      mult: { basic: 1.00, etched: 1.00, precision: 1.00 }, duration: 2, tone: "flat" }
  ];
  var MARKET_CATALOG = [
    {
      key: "seeds", name: "Hybrid Mars Seeds", cost: 35, eta: 1, stackable: true, maxQty: 5, grant: 5,
      meta: "35¢ · 1 sol · +5 seed packets",
      desc: "Auto-planted in Greenhouses: hybrid crops grow 1.6× faster and harvest +6 food instead of +3."
    },
    {
      key: "prefabs", name: "Prefab Building Parts", cost: 65, eta: 1, stackable: true, maxQty: 5, grant: 2,
      meta: "65¢ · 1 sol · +2 prefab kits",
      desc: "Cuts credit cost by 35% on your next building placement (Habitat, TerraFab, Pad, Solar, etc.)."
    },
    {
      key: "rover", name: "Colony Rover Kit", cost: 140, eta: 2, stackable: false, maxOwned: 3, grant: 1,
      meta: "140¢ · 2 sols · up to 3 rovers",
      desc: "Deploys an autonomous Mars rover onto your roads. Each rover boosts TerraFab speed +20% and Capacitor charge +15%."
    },
    {
      key: "optics", name: "UV Lithography Optics", cost: 220, eta: 2, stackable: false, maxOwned: 1, grant: 1,
      meta: "220¢ · 2 sols · colony upgrade",
      desc: "35% of passive TerraFab chips mint as Etched. Manual Precision etches forgive 1 slipped ring and mint +1 bonus Basic chip."
    },
    {
      key: "weather", name: "Orbital Weather Array Kit", cost: 180, eta: 2, stackable: false, maxOwned: 1, grant: 1,
      meta: "180¢ · 2 sols · colony upgrade",
      desc: "Reveals next-sol Earth Market forecasts, adds +2⚡ to every Solar Array, and preps the colony for sandstorms & Arcadia water."
    }
  ];
  var marketUi = { tab: "sell", contractOpen: true, openBuyKey: null, buyQty: {} };
  var INVERT_ZOOM_KEY = "fc2_invert_zoom";
  var invertZoom = false;
  try { invertZoom = localStorage.getItem(INVERT_ZOOM_KEY) === "1"; } catch (e) {}

  // Optional per-facing footprints [w, h]; omitted facings use the building's default footprint.
  var FACING_FOOTPRINT = {
    solar: { s: [2, 2], e: [2, 2], n: [2, 2], w: [2, 2] }
  };
  function footprint(type, dir) {
    var ff = FACING_FOOTPRINT[type];
    if (ff && ff[dir || "s"]) return ff[dir || "s"].slice();
    if (type === "habitat" || type === "pad" || type === "catcher") return [3, 3];
    if (type === "solar") return [2, 2];
    if (type === "conduit" || type === "capacitor" || type === "road" || type === "paved" || type === "solopod") return [1, 1];
    if (type === "greenhouse" || type === "terrafab") return (dir === "e" || dir === "w") ? [2, 3] : [3, 2];
    return (dir === "e" || dir === "w") ? [2, 3] : [3, 2];
  }
  function bldFootprint(b) {
    if (b && b.legacyTiles && (b.type === "greenhouse" || b.type === "terrafab")) return [2, 3];
    return footprint(b.type, b.dir);
  }
  function spriteName(type, dir) {
    var b = B[type]; if (!b || !b.sprite) return null;
    if (b.spin) return b.sprite + "_" + (ROT.indexOf(dir) >= 0 ? dir : "s");
    return b.rot ? b.sprite + "_" + dir : b.sprite;
  }
  function canSpin(type) { var b = B[type]; return !!(b && (b.rot || b.spin)); }

  // ---------- Top-down sprite rotation (Dec 24 bug fix) ----------
  // Canvas rotate() turns clockwise for positive angles (y grows downward), and DIRV says one 90-degree
  //   clockwise step moves a facing s -> w -> n -> e. So the canvas angle for a facing is:
  //   s = 0, w = +90deg, n = 180deg, e = -90deg (= 270deg clockwise).
  //   (The R key cycles ROT = s -> e -> n -> w, which is counter-clockwise; the sprite follows b.dir either way.)
  var DIR_ANGLE = { s: 0, w: Math.PI / 2, n: Math.PI, e: -Math.PI / 2 };
  var CW_EDGE = { s: "w", w: "n", n: "e", e: "s" };
  function dirAngle(dir) { return DIR_ANGLE[dir] || 0; }
  function baseFootprint(type) { return footprint(type, "s"); }
  // Map a local tile [dc, dr] with outward edge from the unrotated "s" footprint (baseW x baseH)
  //   into the footprint of facing dir, using the same clockwise convention as dirAngle.
  function rotateLocalTile(dc, dr, edge, baseW, baseH, dir) {
    var k = dir === "w" ? 1 : dir === "n" ? 2 : dir === "e" ? 3 : 0;
    var W = baseW, H = baseH;
    for (var i = 0; i < k; i++) {
      var ndc = H - 1 - dr, ndr = dc;   // 90 deg clockwise
      dc = ndc; dr = ndr; edge = CW_EDGE[edge] || edge;
      var t = W; W = H; H = t;
    }
    return [dc, dr, edge];
  }
  // Apply the building's rotation to g so local unrotated drawing (origin = building top-left, base size)
  //   lands on the rotated footprint. Pair with g.restore(). Returns false (no transform) for "s".
  // Fixed orientation (Dec 28, 2026): the colony map stays in one orientation like classic SimCity.
  //   Top-down sprites are painted with dimension (stairs, doors, lighting), so turning them 90/180 degrees
  //   made them look sideways or upside down. Buildings are always drawn in their authored "s" orientation.
  var FIXED_ORIENTATION = true;
  function beginBldRotation(g, b) {
    if (FIXED_ORIENTATION) return false;
    var ang = dirAngle(b.dir);
    if (!ang) return false;
    var f = bldFootprint(b), base = baseFootprint(b.type);
    g.save();
    g.translate((b.c + f[0] / 2) * T, (b.r + f[1] / 2) * T);
    g.rotate(ang);
    g.translate(-(b.c * T + base[0] * T / 2), -(b.r * T + base[1] * T / 2));
    return true;
  }
  // Draw a top-down building sprite in its unrotated base size at its unrotated origin (caller may have rotated g).
  function bldDrawRect(b) {
    var base = baseFootprint(b.type), f = bldFootprint(b);
    if (FIXED_ORIENTATION && (f[0] !== base[0] || f[1] !== base[1])) {
      var k = Math.min((f[0] * T) / (base[0] * T), (f[1] * T) / (base[1] * T));
      var dw = base[0] * T * k, dh = base[1] * T * k;
      return [b.c * T + (f[0] * T - dw) / 2, b.r * T + (f[1] * T - dh) / 2, dw, dh];
    }
    return [b.c * T, b.r * T, base[0] * T, base[1] * T];
  }
  function isFittedFallback(b) {
    var base = baseFootprint(b.type), f = bldFootprint(b);
    return FIXED_ORIENTATION && (f[0] !== base[0] || f[1] !== base[1]);
  }
  // Draw a top-down building sprite in its unrotated base size at its unrotated origin (caller may have rotated g).
  function drawTdSprite(g, img, b) {
    if (!img) return;
    var d = bldDrawRect(b);
    g.drawImage(img, d[0], d[1], d[2], d[3]);
  }

  // ---------- state ----------
  var S = null;
  // Extensible Map Slice registry (future slices like Shields plug in here cleanly)
  var MAP_SLICES = {
    normal: { id: "normal", label: "Normal", badge: "MAP" },
    power:  { id: "power",  label: "Power Grid", badge: "⚡ POWER GRID SLICE" }
  };
  var ui = { tool: null, dir: "s", hover: null, selSpin: null, selGh: null, selCatcher: null, insp: null, slice: "normal", overlay: false, calls: [], tutSkipped: false, ncTutSkipped: false, toastT: 0, painting: false, paintErase: false, lastPaint: null, drag: null, downAt: null, titleOpen: false };
  var cam = { x: 0, y: 0, z: 1 };
  var stats = { roadsBuilt: 0, planted: 0, harvested: 0, chipsMade: 0, shipped: 0, conduits: 0 };
  var towerSparks = 0;
  var catchFlash = 0;

  // Moving-needle skill check state (Dandy's World style)
  var SC = {
    active: false, mode: null, targetId: null,
    step: 0, total: 3,
    pos: 0.1, dir: 1, speed: 0.85,
    zoneStart: 0.42, zoneEnd: 0.64, sweetStart: 0.50, sweetEnd: 0.56,
    cooldown: 0, finishTimer: 0,
    hits: 0, misses: 0, lastResult: ""
  };

  function clampNum(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function seedPriceHistory(base, minP, maxP) {
    var arr = [], p = base;
    for (var i = 0; i < 6; i++) {
      p = clampNum(Math.round(p + (Math.random() - 0.5) * base * 0.14), minP, maxP);
      arr.push(p);
    }
    arr[arr.length - 1] = base;
    return arr;
  }
  function syncChipsTotal(s) {
    var st = s || S;
    if (!st) return 0;
    if (!st.chipStock) st.chipStock = { basic: Math.max(0, Math.floor(st.chips || 0)), etched: 0, precision: 0 };
    st.chipStock.basic = Math.max(0, Math.floor(st.chipStock.basic || 0));
    st.chipStock.etched = Math.max(0, Math.floor(st.chipStock.etched || 0));
    st.chipStock.precision = Math.max(0, Math.floor(st.chipStock.precision || 0));
    st.chips = st.chipStock.basic + st.chipStock.etched + st.chipStock.precision;
    return st.chips;
  }
  function addChips(grade, n) {
    if (!S) return;
    if (!S.chipStock) syncChipsTotal(S);
    var g = MARKET_GRADES[grade] ? grade : "basic";
    S.chipStock[g] = Math.max(0, (S.chipStock[g] || 0) + (n || 0));
    syncChipsTotal(S);
  }
  function consumeChipsLowestFirst(n) {
    if (!S) return false;
    syncChipsTotal(S);
    if (S.chips < n) return false;
    var left = n;
    for (var i = 0; i < CHIP_GRADES.length && left > 0; i++) {
      var g = CHIP_GRADES[i];
      var take = Math.min(S.chipStock[g], left);
      S.chipStock[g] -= take;
      left -= take;
    }
    syncChipsTotal(S);
    return true;
  }
  function ensureMarketState(s) {
    if (!s) return s;
    if (!s.chipStock || typeof s.chipStock !== "object") {
      s.chipStock = { basic: Math.max(0, Math.floor(s.chips || 0)), etched: 0, precision: 0 };
    }
    syncChipsTotal(s);
    if (!s.market || typeof s.market !== "object") {
      var hb = seedPriceHistory(MARKET_GRADES.basic.base, MARKET_GRADES.basic.min, MARKET_GRADES.basic.max);
      var he = seedPriceHistory(MARKET_GRADES.etched.base, MARKET_GRADES.etched.min, MARKET_GRADES.etched.max);
      var hp = seedPriceHistory(MARKET_GRADES.precision.base, MARKET_GRADES.precision.min, MARKET_GRADES.precision.max);
      s.market = {
        prices: { basic: hb[hb.length - 1], etched: he[he.length - 1], precision: hp[hp.length - 1] },
        prevPrices: { basic: hb[hb.length - 2], etched: he[he.length - 2], precision: hp[hp.length - 2] },
        history: { basic: hb, etched: he, precision: hp },
        event: { id: "steady_markets", title: "Calm Earth markets: steady demand", mult: { basic: 1, etched: 1, precision: 1 }, solsLeft: 1, tone: "flat" },
        nextForecast: null,
        totalSold: 0,
        revenue: 0
      };
    }
    if (!s.supplies || typeof s.supplies !== "object") s.supplies = { seeds: 0, prefabs: 0 };
    s.supplies.seeds = Math.max(0, Math.floor(s.supplies.seeds || 0));
    s.supplies.prefabs = Math.max(0, Math.floor(s.supplies.prefabs || 0));
    if (!s.upgrades || typeof s.upgrades !== "object") s.upgrades = { optics: false, weatherReady: false };
    if (!Array.isArray(s.rovers)) s.rovers = [];
    if (!Array.isArray(s.supplyRockets)) s.supplyRockets = [];
    return s;
  }

  function freshBlank() {
    var s = {
      v: 2, mode: "blank", credits: 450, food: 20, chips: 0, sol: 1, solT: 0, eatT: 0, t: 0, speed: 1, paused: false,
      roads: {}, conduits: {}, blds: [], nextId: 1, tut: 0, orderIdx: 0, orderDone: 0,
      rocket: { state: "orbit", k: 0 },
      setupRocket: { c: 7, r: 7, state: "descending", k: 0, unpacked: false },
      step1: { active: true, stage: "touchdown", catcherId: null, rocketCaught: false, bannerDismissed: false },
      crew: [], arrived: 0
    };
    for (var i = 0; i < 4; i++) {
      s.crew.push({ id: CREW[i].id, c: 12, r: 8, x: 12 * T + 32, y: 8 * T + 32, path: [], wait: 1000 * i, dir: "s", frame: 0, anim: 0, active: false });
    }
    return ensureMarketState(s);
  }

  function freshSample() {
    var s = {
      v: 2, mode: "sample", credits: 420, food: 24, chips: 0, sol: 1, solT: 0, eatT: 0, t: 0, speed: 1, paused: false,
      roads: {}, conduits: {}, blds: [], nextId: 1, tut: 0, orderIdx: 0, orderDone: 0,
      rocket: { state: "landed", k: 0 },
      setupRocket: null,
      step1: { active: false, stage: "done", catcherId: null, rocketCaught: true, bannerDismissed: true },
      crew: [], arrived: 2
    };
    addBld(s, "pad", 18, 9, "s", true);
    addBld(s, "habitat", 2, 2, "s");
    addBld(s, "solar", 3, 10, "s");
    var roads = [];
    for (var c = 3; c <= 19; c++) roads.push([c, 6]);
    for (var r = 5; r <= 13; r++) roads.push([11, r]);
    roads.push([3, 5]);
    roads.push([19, 7], [19, 8]);
    roads.push([4, 9], [5, 9], [6, 9], [7, 9], [8, 9], [9, 9], [10, 9]);
    roads.forEach(function (p) { s.roads[key(p[0], p[1])] = 1; });
    var conds = [[4, 9], [5, 9], [6, 9], [6, 8], [6, 7], [6, 6], [6, 5], [5, 5], [4, 5]];
    for (c = 7; c <= 17; c++) conds.push([c, 9]);
    conds.push([17, 10]);
    conds.forEach(function (p) { s.conduits[key(p[0], p[1])] = 1; });
    for (var i = 0; i < 4; i++) s.crew.push({ id: CREW[i].id, c: 11, r: 6, x: 11 * T + 32, y: 6 * T + 32, path: [], wait: 1000 * i, dir: "s", frame: 0, anim: 0, active: i < 2 });
    return ensureMarketState(s);
  }

  function key(c, r) { return c + "," + r; }
  function addBld(s, type, c, r, dir, fixed) {
    if (FIXED_ORIENTATION) dir = "s";
    var b = { id: s.nextId++, type: type, c: c, r: r, dir: dir || "s", fixed: !!fixed };
    if (type === "greenhouse") { b.slots = [null, null, null, null, null]; b.hp = 100; }
    if (type === "terrafab") b.prog = 0;
    if (type === "capacitor") { b.energy = 0; b.chargeRate = 0; b.capState = "unwired"; }
    if (type === "catcher") { b.assembled = true; b.arms = 0; b.armsTarget = 0; }
    s.blds.push(b); return b;
  }
  function bldAt(c, r) {
    for (var i = 0; i < S.blds.length; i++) {
      var b = S.blds[i], f = bldFootprint(b);
      if (c >= b.c && r >= b.r && c < b.c + f[0] && r < b.r + f[1]) return b;
    }
    return null;
  }
  function onSetupRocket(c, r) {
    if (!S || !S.setupRocket) return false;
    var sr = S.setupRocket;
    return c >= sr.c && r >= sr.r && c < sr.c + 2 && r < sr.r + 2;
  }
  function inMap(c, r) { return c >= 0 && r >= 0 && c < MW && r < MH; }
  function tilesOf(b) { var f = bldFootprint(b), out = []; for (var r = b.r; r < b.r + f[1]; r++) for (var c = b.c; c < b.c + f[0]; c++) out.push([c, r]); return out; }
  function neighbors4(c, r) { return [[c, r - 1], [c + 1, r], [c, r + 1], [c - 1, r]]; }

  // ---------- roads ----------
  function mask4ToKey(n, e, s, w) {
    var cnt = (n ? 1 : 0) + (e ? 1 : 0) + (s ? 1 : 0) + (w ? 1 : 0);
    if (cnt === 4) return "cross";
    if (cnt === 3) return !s ? "t_n" : !w ? "t_e" : !n ? "t_s" : "t_w";
    if (cnt === 2) { if (n && s) return "v"; if (e && w) return "h"; if (n && e) return "ne"; if (n && w) return "nw"; if (s && e) return "se"; return "sw"; }
    if (cnt === 1) return n ? "end_n" : e ? "end_e" : s ? "end_s" : "end_w";
    return "iso";
  }
  function roadKey(c, r) {
    return mask4ToKey(
      !!S.roads[key(c, r - 1)] || entranceLinksRoad(c, r - 1, c, r),
      !!S.roads[key(c + 1, r)] || entranceLinksRoad(c + 1, r, c, r),
      !!S.roads[key(c, r + 1)] || entranceLinksRoad(c, r + 1, c, r),
      !!S.roads[key(c - 1, r)] || entranceLinksRoad(c - 1, r, c, r)
    );
  }

  // ---------- Pass 1: matching road entrance aprons ----------
  // Listed in the default "s" facing; buildingEntrances() rotates them with b.dir so the apron
  //   always sits under the rotated door / stairs.
  // [dc, dr, outward dir] of the perimeter tile that carries the overhang.
  //   Habitat: south-center stairs (3x3). TerraFab: south-center steps (3x2). Greenhouse: south-center door sill (3x2).
  //   Solar Array, Landing Pad, Rocket Catcher only have small port headers, no stair/door overhang.
  var ENTRANCE_TILES = {
    habitat: [[1, 2, "s"]],
    terrafab: [[1, 1, "s"]],
    greenhouse: [[1, 1, "s"]]
  };
  var APRON_STEP = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
  // Building currently previewed by the hover ghost (valid placement only), so aprons show before the click.
  function ghostPreviewBld() {
    if (BB.active || !ui.tool || !ui.hover || !isBuildingTool(ui.tool) || ui.titleOpen) return null;
    var fp = footprint(ui.tool, ui.dir), c = ui.hover[0], r = ui.hover[1];
    if (!inMap(c, r)) return null;
    var ac = c - Math.floor((fp[0] - 1) / 2), ar = r - Math.floor((fp[1] - 1) / 2);
    if (!canPlace(ui.tool, ac, ar, ui.dir).ok) return null;
    return { type: ui.tool, c: ac, r: ar, dir: ui.dir };
  }
  // Pass 1 fix C: road tile currently previewed by the road/paved hover ghost (valid placement only),
  //   so the entrance apron under a building shows before the road is actually laid.
  function ghostPreviewRoad() {
    if (BB.active || !ui.tool || !ui.hover || !isRoadTool(ui.tool) || ui.titleOpen) return null;
    var c = ui.hover[0], r = ui.hover[1];
    if (!inMap(c, r) || !canPlace(ui.tool, c, r, ui.dir).ok) return null;
    return { c: c, r: r, v: ui.tool === "paved" ? 2 : 1 };
  }
  function apronRoadAt(c, r) {
    var v = S.roads[key(c, r)];
    if (v) return v;
    var pr = ghostPreviewRoad();
    return pr && pr.c === c && pr.r === r ? pr.v : 0;
  }
  function apronSources() {
    var out = S.blds;
    var extra = null;
    if (BB.active && BB.pending) extra = BB.pending; else extra = ghostPreviewBld();
    return extra ? out.concat([extra]) : out;
  }
  function buildingEntrances(b) {
    var list = ENTRANCE_TILES[b.type] || [], out = [], base = baseFootprint(b.type);
    for (var i = 0; i < list.length; i++) {
      var p = rotateLocalTile(list[i][0], list[i][1], list[i][2], base[0], base[1], b.dir || "s");
      out.push({ c: b.c + p[0], r: b.r + p[1], dir: p[2] });
    }
    return out;
  }
  // True when (ec, er) is an entrance tile whose outward edge faces the road tile (rc, rr).
  function entranceLinksRoad(ec, er, rc, rr) {
    if (!S) return false;
    var src = apronSources();
    for (var i = 0; i < src.length; i++) {
      var ents = buildingEntrances(src[i]);
      for (var j = 0; j < ents.length; j++) {
        var e = ents[j], v = APRON_STEP[e.dir];
        if (e.c === ec && e.r === er && e.c + v[0] === rc && e.r + v[1] === rr) return true;
      }
    }
    return false;
  }
  // Draw BEFORE the building sprite so the stairs/door overhang sits on top of the road piece.
  function drawEntranceAprons(g, b) {
    var ents = buildingEntrances(b);
    for (var j = 0; j < ents.length; j++) {
      var e = ents[j], v = APRON_STEP[e.dir];
      var rv = apronRoadAt(e.c + v[0], e.r + v[1]);
      if (!rv) continue;
      var mask = (e.dir === "n" || e.dir === "s") ? "v" : "h";
      var img = A.tdRoad(rv === 2 ? "paved" : "dirt", mask, zoomTier());
      if (img) g.drawImage(img, e.c * T, e.r * T, T, T);
    }
  }
  function isRoadTool(t) { return t === "road" || t === "paved"; }
  var UPGRADE_COST = 3;
  function roadNextTo(b) {
    var ts = tilesOf(b);
    for (var i = 0; i < ts.length; i++) { var nb = neighbors4(ts[i][0], ts[i][1]); for (var j = 0; j < 4; j++) if (S.roads[key(nb[j][0], nb[j][1])]) return nb[j]; }
    return null;
  }
  function doorTile(b) {
    var f = bldFootprint(b), d = b.dir;
    if (d === "s") return [b.c + Math.floor((f[0] - 1) / 2), b.r + f[1]];
    if (d === "n") return [b.c + Math.floor((f[0] - 1) / 2), b.r - 1];
    if (d === "e") return [b.c + f[0], b.r + Math.floor((f[1] - 1) / 2)];
    return [b.c - 1, b.r + Math.floor((f[1] - 1) / 2)];
  }

  // ---------- power ----------
  var power = { tiles: {}, powered: {}, produced: 0, used: 0 };
  function computePower() {
    var tiles = {}, q = [];
    var solars = S.blds.filter(function (b) { return b.type === "solar"; });
    var solarYield = (S && S.upgrades && S.upgrades.weatherReady) ? 12 : 10;
    power.produced = solars.length * solarYield;
    var cond = {};
    Object.keys(S.conduits).forEach(function (k) { cond[k] = 1; });
    // Buildings act as motherboard IC buses: traces entering one pin can route out another pin
    S.blds.forEach(function (b) { tilesOf(b).forEach(function (t) { cond[key(t[0], t[1])] = 1; }); });
    solars.forEach(function (s) { tilesOf(s).forEach(function (t) { cond[key(t[0], t[1])] = 1; tiles[key(t[0], t[1])] = 1; q.push(t); }); });
    while (q.length) {
      var t = q.shift();
      neighbors4(t[0], t[1]).forEach(function (n) { var k = key(n[0], n[1]); if (cond[k] && !tiles[k]) { tiles[k] = 1; q.push(n); } });
    }
    solars.forEach(function (s) {
      var f = bldFootprint(s);
      for (var r = s.r - SOLAR_RADIUS; r < s.r + f[1] + SOLAR_RADIUS; r++) for (var c = s.c - SOLAR_RADIUS; c < s.c + f[0] + SOLAR_RADIUS; c++) {
        if (!inMap(c, r)) continue;
        var dx = c < s.c ? s.c - c : c >= s.c + f[0] ? c - (s.c + f[0] - 1) : 0;
        var dy = r < s.r ? s.r - r : r >= s.r + f[1] ? r - (s.r + f[1] - 1) : 0;
        if (dx + dy <= SOLAR_RADIUS) tiles[key(c, r)] = 2;
      }
    });
    power.tiles = tiles;
    var list = S.blds.filter(function (b) { return b.type !== "solar" && b.type !== "conduit"; }).map(function (b) {
      var conn = tilesOf(b).some(function (t) { return tiles[key(t[0], t[1])]; }) || tilesOf(b).some(function (t) { return neighbors4(t[0], t[1]).some(function (n) { return tiles[key(n[0], n[1])]; }); });
      return { b: b, conn: conn };
    });
    var supply = power.produced, used = 0, demand = 0;
    power.powered = {};
    list.forEach(function (x) {
      var need = B[x.b.type].power;
      if (x.conn) demand += need;
      if (x.conn && used + need <= supply) { used += need; power.powered[x.b.id] = true; }
    });
    power.used = demand;
  }
  function isPowered(b) { return b.type === "solar" || !!power.powered[b.id]; }

  // ---------- colonists ----------
  function beds() { return S.blds.filter(function (b) { return b.type === "habitat"; }).length * 4 + S.blds.filter(function (b) { return b.type === "solopod"; }).length; }
  function activeCrew() { return S.crew.filter(function (p) { return p.active; }); }
  var astroRoad = [];      // Pass 4: additional road-walking worker astronauts
  var astroInterior = [];  // Pass 4: interior worker astronauts inside Habitats & Living Greenhouses

  // Astronauts actually received: the first colony rocket brings 2 (blank mode once caught; the sample colony
  //   starts with its rocket landed). S.arrived is kept in step for future deliveries. Beds are housing
  //   capacity only and never add colonists.
  function arrivedCrew() {
    if (!Array.isArray(S.crew)) S.crew = [];
    var n = Math.max(0, Math.floor(Number(S.arrived) || 0));
    var caught = S.mode === "blank" ? !!(S.step1 && S.step1.rocketCaught) : true;
    if (caught) n = Math.max(n, 2);
    n = Math.min(S.crew.length, n);
    S.arrived = n;
    return n;
  }
  function syncCrew() {
    var n = arrivedCrew();
    S.crew.forEach(function (p, i) {
      p.active = i < n;
      if (!p.accent) p.accent = (i % 2 === 0) ? "orange" : "cyan";
    });
    syncAstronauts();
  }

  function safeInteriorBounds(b) {
    if (b.type === "habitat") {
      return { x0: b.c * T + 42, x1: b.c * T + 150, y0: b.r * T + 46, y1: b.r * T + 146 };
    }
    // Living Greenhouse (3x2 = 192x128): central aisles and vestibule
    return { x0: b.c * T + 34, x1: b.c * T + 158, y0: b.r * T + 36, y1: b.r * T + 96 };
  }

  function syncAstronauts() {
    // Dec 24 bug fix: no decorative astronauts. Only real active S.crew members are drawn,
    //   so the astronauts on screen always match the crew count in the HUD.
    astroRoad = [];
    astroInterior = [];
    return;
    if (!S) return;
    var roadKeys = Object.keys(S.roads || {});
    var hasRoads = roadKeys.length > 0;
    var activeBase = S.crew.filter(function (p) { return p.active; }).length;
    var habs = S.blds.filter(function (b) { return b.type === "habitat"; });
    var ghs = S.blds.filter(function (b) { return b.type === "greenhouse"; });
    var tfs = S.blds.filter(function (b) { return b.type === "terrafab"; });

    // Target total road walkers: floor of 3 whenever any road exists, scaling up to 10 with colony size
    var wantTotalRoad = hasRoads ? Math.min(10, Math.max(3, activeBase + Math.min(5, habs.length + ghs.length + tfs.length))) : 0;
    var wantExtra = Math.max(0, wantTotalRoad - activeBase);
    while (astroRoad.length > wantExtra) astroRoad.pop();
    while (astroRoad.length < wantExtra) {
      var rk = roadKeys[astroRoad.length % roadKeys.length];
      var xy = rk.split(",").map(Number);
      var idx = astroRoad.length;
      astroRoad.push({
        id: "rw_" + idx,
        accent: idx % 2 === 0 ? "cyan" : "orange",
        c: xy[0], r: xy[1],
        x: xy[0] * T + 32 + ((idx % 3) - 1) * 6,
        y: xy[1] * T + 32 + (((idx >> 1) % 3) - 1) * 5,
        laneX: ((idx % 3) - 1) * 6,
        laneY: (((idx + 1) % 3) - 1) * 5,
        path: [], wait: 200 + idx * 350, dir: idx % 2 ? "e" : "s",
        anim: 0, frame: 0, carrying: (idx % 3 === 0)
      });
    }

    // Interior workers: 3 per Habitat, 2 per Living Greenhouse
    var validIds = {};
    habs.forEach(function (b) { validIds[b.id] = { b: b, count: 3 }; });
    ghs.forEach(function (b) { validIds[b.id] = { b: b, count: 2 }; });
    astroInterior = astroInterior.filter(function (a) { return !!validIds[a.bldId]; });
    Object.keys(validIds).forEach(function (idStr) {
      var info = validIds[idStr], b = info.b;
      var cur = astroInterior.filter(function (a) { return a.bldId === b.id; });
      var box = safeInteriorBounds(b);
      for (var k = cur.length; k < info.count; k++) {
        var fracX = (k + 1) / (info.count + 1);
        var fracY = k % 2 === 0 ? 0.35 : 0.68;
        var sx = box.x0 + (box.x1 - box.x0) * fracX;
        var sy = box.y0 + (box.y1 - box.y0) * fracY;
        astroInterior.push({
          id: "in_" + b.id + "_" + k,
          bldId: b.id, bldType: b.type,
          accent: (k + b.id) % 2 === 0 ? "orange" : "cyan",
          x: sx, y: sy, tx: sx, ty: sy,
          wait: 400 + k * 700, dir: k % 2 ? "e" : "s",
          anim: 0, frame: 0,
          workPose: b.type === "greenhouse" ? ((k % 2 === 0) ? "work" : "carry") : ((k % 2 === 0) ? "work" : "idle"),
          working: true
        });
      }
    });
  }
  function bfsRoad(from, to) {
    if (!from || !to) return null;
    var start = key(from[0], from[1]), goal = key(to[0], to[1]);
    if (!S.roads[start] || !S.roads[goal]) return null;
    var prev = {}; prev[start] = null; var q = [from];
    while (q.length) {
      var t = q.shift(); if (key(t[0], t[1]) === goal) break;
      var nb = neighbors4(t[0], t[1]);
      for (var i = 0; i < 4; i++) { var k = key(nb[i][0], nb[i][1]); if (S.roads[k] && !(k in prev)) { prev[k] = t; q.push(nb[i]); } }
    }
    if (!(goal in prev)) return null;
    var path = [], cur = to; while (cur) { path.unshift(cur); cur = prev[key(cur[0], cur[1])]; }
    return path;
  }
  function crewTargets() {
    var out = [];
    S.blds.forEach(function (b) { if (b.type === "habitat" || b.type === "greenhouse" || b.type === "terrafab" || b.type === "pad" || b.type === "catcher") { var rt = roadNextTo(b); if (rt) out.push(rt); } });
    return out;
  }
  function stepRoadWalker(p, dt, targets, roadKeys) {
    if (p.wait > 0) { p.wait -= dt; p.moving = false; return; }
    if (!p.path.length) {
      if (!S.roads[key(p.c, p.r)]) {
        var best = null, bd = 1e9;
        roadKeys.forEach(function (k) {
          var xy = k.split(",").map(Number);
          var d = Math.abs(xy[0] - p.c) + Math.abs(xy[1] - p.r);
          if (d < bd) { bd = d; best = xy; }
        });
        if (best) { p.c = best[0]; p.r = best[1]; p.x = p.c * T + 32; p.y = p.r * T + 32; }
      }
      var goal = null;
      if (targets.length && Math.random() < 0.78) {
        goal = targets[Math.floor(Math.random() * targets.length)];
      } else if (roadKeys.length > 1) {
        var rk = roadKeys[Math.floor(Math.random() * roadKeys.length)];
        goal = rk.split(",").map(Number);
      }
      if (goal) {
        var path = bfsRoad([p.c, p.r], goal);
        if (path && path.length > 1) {
          p.path = path.slice(1);
          p.carrying = Math.random() < 0.28;
        }
      }
      if (!p.path.length) { p.wait = 900 + Math.random() * 1600; p.moving = false; return; }
    }
    var nx = p.path[0];
    var ox = p.laneX != null ? p.laneX : (p.id === "priya" ? 6 : p.id === "otis" ? -6 : 0);
    var oy = p.laneY != null ? p.laneY : (p.id === "bo" ? 6 : p.id === "juno" ? -4 : 0);
    var tx = nx[0] * T + 32 + ox, ty = nx[1] * T + 32 + oy;
    var dx = tx - p.x, dy = ty - p.y, dist = Math.hypot(dx, dy), sp = 0.055 * dt;
    p.moving = true;
    if (Math.abs(dx) > Math.abs(dy)) p.dir = dx > 0 ? "e" : "w"; else p.dir = dy > 0 ? "s" : "n";
    p.anim += dt; if (p.anim > 180) { p.anim = 0; p.frame ^= 1; }
    if (dist <= sp) {
      p.x = tx; p.y = ty; p.c = nx[0]; p.r = nx[1]; p.path.shift();
      if (!p.path.length) { p.wait = 1100 + Math.random() * 2000; p.moving = false; }
    } else {
      p.x += dx / dist * sp; p.y += dy / dist * sp;
    }
  }

  function tickCrew(dt) {
    syncAstronauts();
    var targets = crewTargets();
    var roadKeys = Object.keys(S.roads || {});
    var hasRoads = roadKeys.length > 0;
    if (hasRoads) {
      S.crew.forEach(function (p, i) {
        if (!p.active) return;
        if (!p.accent) p.accent = (i % 2 === 0) ? "orange" : "cyan";
        stepRoadWalker(p, dt, targets, roadKeys);
      });
      astroRoad.forEach(function (p) { stepRoadWalker(p, dt, targets, roadKeys); });
    }
    // Tick interior workers inside Habitats & Living Greenhouses
    astroInterior.forEach(function (a) {
      var b = S.blds.filter(function (x) { return x.id === a.bldId; })[0];
      if (!b) return;
      var box = safeInteriorBounds(b);
      if (a.wait > 0) {
        a.wait -= dt;
        a.working = true;
        a.moving = false;
        return;
      }
      var dx = a.tx - a.x, dy = a.ty - a.y, dist = Math.hypot(dx, dy);
      if (dist < 2) {
        a.tx = box.x0 + Math.random() * (box.x1 - box.x0);
        a.ty = box.y0 + Math.random() * (box.y1 - box.y0);
        dx = a.tx - a.x; dy = a.ty - a.y; dist = Math.hypot(dx, dy);
      }
      var sp = 0.032 * dt;
      a.working = false;
      a.moving = true;
      if (Math.abs(dx) > Math.abs(dy)) a.dir = dx > 0 ? "e" : "w"; else a.dir = dy > 0 ? "s" : "n";
      a.anim += dt; if (a.anim > 210) { a.anim = 0; a.frame ^= 1; }
      if (dist <= sp) {
        a.x = a.tx; a.y = a.ty;
        a.wait = 1400 + Math.random() * 2400;
        a.moving = false;
        a.working = true;
      } else {
        a.x += (dx / dist) * sp;
        a.y += (dy / dist) * sp;
      }
    });
  }

  function astroPoseFor(p) {
    if (p.working) return p.workPose || "work";
    if (!p.moving) return "idle";
    if (p.carrying) return "carry";
    if (p.dir === "e" || p.dir === "w") return p.frame ? "walk_east" : "walk_a";
    if (p.dir === "n") return "walk_north";
    return p.frame ? "walk_b" : "walk_a";
  }

  function drawAstronautSprite(g, p, zt) {
    var pose = astroPoseFor(p);
    var spr = A.astro(p.accent || "orange", pose, zt);
    var flipX = p.dir === "w" && (pose === "walk_east" || pose === "carry");
    var cx = Math.round(p.x), cy = Math.round(p.y);
    g.save();
    g.imageSmoothingEnabled = false;
    if (flipX) {
      g.translate(cx, cy - 20);
      g.scale(-1, 1);
      g.drawImage(spr, -16, 0, 32, 32);
    } else {
      g.drawImage(spr, cx - 16, cy - 20, 32, 32);
    }
    g.restore();
  }

  // ---------- Step 1.5: Rotating Builder Box (CAPTCHA-style building assembly) ----------
  var BB = {
    active: false, pending: null, puzzleId: null, lastPuzzleId: null,
    solved: false, finishTimer: 0, cleanup: null, api: null
  };

  // Pass 1: after a building is placed (Builder Box opened, or placed directly) drop it from the cursor.
  // Roads, paved roads and conduits stay in hand for drag painting; demolish is untouched.
  function dropBuildingTool(type) {
    if (!isBuildingTool(type) || ui.tool !== type) return;
    ui.tool = null;
    $("hint").textContent = "Pick a tool to build. Pan: left-drag with no tool, middle/right-drag, WASD or arrow keys.";
    hud();
  }
  function isBuildingTool(type) {
    return type === "solar" || type === "capacitor" || type === "catcher" || type === "habitat" || type === "solopod" || type === "greenhouse" || type === "terrafab" || type === "pad";
  }

  // ---- Puzzle 1: Mini 3x3 Pipe Dream ----
  var PD_LAYOUTS = [
    {
      inRow: 0, outRow: 2,
      cells: [
        ["straight", 0, 1], ["elbow", 2, 1], ["elbow", 2, 3],
        ["elbow", 0, 2],    ["straight", 1, 0], ["straight", 1, 1],
        ["tee", 0, 1],      ["elbow", 0, 0], ["straight", 0, 0]
      ]
    },
    {
      inRow: 1, outRow: 1,
      cells: [
        ["elbow", 1, 0],    ["straight", 0, 0], ["elbow", 2, 1],
        ["elbow", 3, 3],    ["tee", 1, 2],      ["elbow", 0, 3],
        ["straight", 0, 1], ["elbow", 0, 2],    ["elbow", 3, 1]
      ]
    },
    {
      inRow: 2, outRow: 0,
      cells: [
        ["elbow", 1, 2],    ["straight", 0, 1], ["elbow", 1, 0],
        ["straight", 1, 0], ["elbow", 1, 0],    ["elbow", 3, 3],
        ["straight", 0, 1], ["elbow", 3, 3],    ["elbow", 3, 0]
      ]
    },
    {
      inRow: 1, outRow: 1,
      cells: [
        ["elbow", 1, 0],    ["straight", 0, 1], ["elbow", 2, 1],
        ["straight", 0, 1], ["tee", 1, 0],      ["straight", 0, 1],
        ["elbow", 0, 2],    ["straight", 1, 0], ["elbow", 3, 0]
      ]
    }
  ];

  function pdRot1(m) {
    return ((m & 1) ? 2 : 0) | ((m & 2) ? 4 : 0) | ((m & 4) ? 8 : 0) | ((m & 8) ? 1 : 0);
  }
  function pdMask(type, rot) {
    var m = type === "straight" ? 10 : type === "elbow" ? 3 : 7;
    var r = ((rot % 4) + 4) % 4;
    for (var i = 0; i < r; i++) m = pdRot1(m);
    return m;
  }
  function drawPipeTile(cv, type, rot, lit, solved) {
    var g = cv.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, 64, 64);
    g.fillStyle = "#1c110c"; g.fillRect(0, 0, 64, 64);
    // corner rivets
    g.fillStyle = "#4d3528";
    g.fillRect(4, 4, 4, 4); g.fillRect(56, 4, 4, 4); g.fillRect(4, 56, 4, 4); g.fillRect(56, 56, 4, 4);
    var m = pdMask(type, rot);
    var n = !!(m & 1), e = !!(m & 2), s = !!(m & 4), w = !!(m & 8);
    // outer casing
    g.fillStyle = "#2f2a2c";
    g.fillRect(20, 20, 24, 24);
    if (n) g.fillRect(20, 0, 24, 24);
    if (s) g.fillRect(20, 40, 24, 24);
    if (w) g.fillRect(0, 20, 24, 24);
    if (e) g.fillRect(40, 20, 24, 24);
    // metal pipe body
    g.fillStyle = "#7a756f";
    g.fillRect(23, 23, 18, 18);
    if (n) g.fillRect(23, 0, 18, 25);
    if (s) g.fillRect(23, 39, 18, 25);
    if (w) g.fillRect(0, 23, 25, 18);
    if (e) g.fillRect(39, 23, 25, 18);
    // highlight edge
    g.fillStyle = "#a8a29a";
    if (n) g.fillRect(24, 0, 3, 24);
    if (s) g.fillRect(24, 40, 3, 24);
    if (w) g.fillRect(0, 24, 24, 3);
    if (e) g.fillRect(40, 24, 24, 3);
    // power core channel
    var coreCol = solved ? "#7cf08a" : lit ? "#6fe8ff" : "#3a454d";
    var hiCol = solved ? "#d8ffe0" : lit ? "#d4f8ff" : "#515f69";
    g.fillStyle = coreCol;
    g.fillRect(27, 27, 10, 10);
    if (n) g.fillRect(27, 0, 10, 28);
    if (s) g.fillRect(27, 36, 10, 28);
    if (w) g.fillRect(0, 27, 28, 10);
    if (e) g.fillRect(36, 27, 28, 10);
    g.fillStyle = hiCol;
    g.fillRect(30, 30, 4, 4);
    if (n) g.fillRect(30, 2, 4, 24);
    if (s) g.fillRect(30, 38, 4, 24);
    if (w) g.fillRect(2, 30, 24, 4);
    if (e) g.fillRect(38, 30, 24, 4);
  }

  var pipeDreamPuzzle = {
    id: "pipe_dream",
    name: "Mini Pipe Dream",
    subtitle: "Tap conduit tiles to rotate 90° until power flows from IN to OUT.",
    statusInit: "Connect IN → OUT",
    init: function (body, onSolve, setStatus) {
      var layout = PD_LAYOUTS[Math.floor(Math.random() * PD_LAYOUTS.length)];
      var state = layout.cells.map(function (c) { return { type: c[0], solvedRot: c[1], rot: c[2] }; });
      var wrap = document.createElement("div"); wrap.className = "pd-wrap";

      var leftCol = document.createElement("div"); leftCol.className = "pd-col";
      var rightCol = document.createElement("div"); rightCol.className = "pd-col";
      var outPortEl = null;
      for (var r = 0; r < 3; r++) {
        var lslot = document.createElement("div");
        if (r === layout.inRow) {
          lslot.className = "pd-port in";
          lslot.innerHTML = "<span>IN ⚡</span><small>POWER</small>";
        }
        leftCol.appendChild(lslot);

        var rslot = document.createElement("div");
        if (r === layout.outRow) {
          rslot.className = "pd-port out";
          rslot.innerHTML = "<span>OUT ◉</span><small>LOAD</small>";
          outPortEl = rslot;
        }
        rightCol.appendChild(rslot);
      }

      var grid = document.createElement("div"); grid.className = "pd-grid";
      var btns = [], canvases = [];
      var done = false;

      function computeFlow() {
        var lit = {};
        var q = [];
        var startIdx = layout.inRow * 3 + 0;
        if (pdMask(state[startIdx].type, state[startIdx].rot) & 8) {
          lit[startIdx] = true; q.push(startIdx);
        }
        while (q.length) {
          var idx = q.shift();
          var cx = idx % 3, cy = Math.floor(idx / 3);
          var m = pdMask(state[idx].type, state[idx].rot);
          var dirs = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
          for (var i = 0; i < 4; i++) {
            if (!(m & dirs[i][2])) continue;
            var nx = cx + dirs[i][0], ny = cy + dirs[i][1];
            if (nx < 0 || ny < 0 || nx > 2 || ny > 2) continue;
            var nIdx = ny * 3 + nx;
            if (lit[nIdx]) continue;
            if (pdMask(state[nIdx].type, state[nIdx].rot) & dirs[i][3]) {
              lit[nIdx] = true; q.push(nIdx);
            }
          }
        }
        var endIdx = layout.outRow * 3 + 2;
        var reached = !!(lit[endIdx] && (pdMask(state[endIdx].type, state[endIdx].rot) & 2));
        return { lit: lit, reached: reached };
      }

      function redraw() {
        var fl = computeFlow();
        for (var i = 0; i < 9; i++) {
          var isLit = !!fl.lit[i];
          drawPipeTile(canvases[i], state[i].type, state[i].rot, isLit, fl.reached && isLit);
          btns[i].classList.toggle("powered", isLit && !fl.reached);
          btns[i].classList.toggle("solved", fl.reached && isLit);
        }
        if (outPortEl) outPortEl.classList.toggle("lit", fl.reached);
        if (fl.reached && !done) {
          done = true;
          setStatus("CIRCUIT LOCKED! Power online", "ok");
          onSolve();
        }
      }

      function rotateTile(idx) {
        if (done) return;
        state[idx].rot = (state[idx].rot + 1) % 4;
        redraw();
      }

      for (var i = 0; i < 9; i++) {
        (function (idx) {
          var btn = document.createElement("button");
          btn.type = "button"; btn.className = "pd-tile"; btn.dataset.idx = String(idx);
          var cv = document.createElement("canvas"); cv.width = 64; cv.height = 64;
          btn.appendChild(cv);
          btn.addEventListener("click", function () { rotateTile(idx); });
          grid.appendChild(btn);
          btns.push(btn); canvases.push(cv);
        })(i);
      }

      wrap.appendChild(leftCol); wrap.appendChild(grid); wrap.appendChild(rightCol);
      body.appendChild(wrap);
      redraw();

      return {
        cleanup: function () {},
        api: {
          state: function () { return state; },
          rotateTile: rotateTile,
          solveAll: function () {
            for (var k = 0; k < 9; k++) {
              while (!done && state[k].rot !== state[k].solvedRot) rotateTile(k);
            }
          }
        }
      };
    }
  };

  // ---- Puzzle 2: Gear Snap ----
  function drawPixelGear(g, cx, cy, r, teeth, angle, fill, rim, hi, hub) {
    g.save();
    g.translate(Math.round(cx), Math.round(cy));
    g.rotate(angle);
    // gear teeth
    var tw = Math.max(6, Math.round((2 * Math.PI * r) / (teeth * 2.35)));
    for (var i = 0; i < teeth; i++) {
      g.save();
      g.rotate((i / teeth) * Math.PI * 2);
      g.fillStyle = "#22140e";
      g.fillRect(-Math.round(tw / 2) - 1, -r - 7, tw + 2, 10);
      g.fillStyle = rim;
      g.fillRect(-Math.round(tw / 2), -r - 6, tw, 8);
      g.restore();
    }
    // wheel body
    g.fillStyle = "#22140e"; g.beginPath(); g.arc(0, 0, r + 2, 0, Math.PI * 2); g.fill();
    g.fillStyle = fill; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = hi; g.beginPath(); g.arc(0, 0, Math.max(4, r - 5), 0, Math.PI * 2); g.fill();
    g.fillStyle = fill; g.beginPath(); g.arc(0, 0, Math.max(3, r - 9), 0, Math.PI * 2); g.fill();
    // spokes
    g.fillStyle = rim;
    g.fillRect(-r + 5, -2, (r - 5) * 2, 4);
    g.fillRect(-2, -r + 5, 4, (r - 5) * 2);
    // center hub
    g.fillStyle = "#22140e"; g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = hub || "#e8e0d4"; g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  var gearSnapPuzzle = {
    id: "gear_snap",
    name: "Gear Snap",
    subtitle: "Click a gear below, then click its matching peg (or click a selected gear again to quick-snap).",
    statusInit: "Seat all 3 gears onto their pegs (0 / 3)",
    init: function (body, onSolve, setStatus) {
      var pegs = [
        { id: 0, label: "Small",  x: 132, y: 76, r: 20, teeth: 8,  color: "#6fe8ff", rim: "#3da8c4", hi: "#b8f4ff", placed: false },
        { id: 1, label: "Medium", x: 188, y: 76, r: 25, teeth: 10, color: "#ffb43a", rim: "#c47d1c", hi: "#ffe09a", placed: false },
        { id: 2, label: "Large",  x: 254, y: 76, r: 29, teeth: 12, color: "#e07840", rim: "#a64c20", hi: "#ffb48a", placed: false }
      ];
      var selected = null;
      var done = false;
      var angle = 0;
      var rafId = 0;

      var stage = document.createElement("div"); stage.className = "gs-stage";
      var cv = document.createElement("canvas"); cv.className = "gs-canvas"; cv.width = 392; cv.height = 156;
      var g = cv.getContext("2d"); g.imageSmoothingEnabled = false;
      stage.appendChild(cv);

      var tray = document.createElement("div"); tray.className = "gs-tray";
      var order = [1, 2, 0]; // shuffled tray order
      var btns = {};

      function updateTrayUI() {
        pegs.forEach(function (p) {
          var b = btns[p.id];
          if (!b) return;
          b.classList.toggle("selected", selected === p.id && !p.placed);
          b.classList.toggle("placed", p.placed);
          b.disabled = p.placed;
        });
      }

      function placeOnPeg(pegIdx) {
        if (done) return;
        var p = pegs[pegIdx];
        if (!p || p.placed) return;
        if (selected === null) {
          // If clicking a peg directly without a gear selected, hint nicely
          setStatus("Pick a gear from the tray first!", "bad");
          return;
        }
        if (selected !== p.id) {
          var box = $("builderbox");
          box.classList.remove("bb-shake"); void box.offsetWidth; box.classList.add("bb-shake");
          setStatus("Size mismatch — match the color & size ring!", "bad");
          return;
        }
        p.placed = true;
        selected = null;
        updateTrayUI();
        var cnt = pegs.filter(function (x) { return x.placed; }).length;
        if (cnt < 3) {
          setStatus("Gear snapped! (" + cnt + " / 3)", "");
        } else {
          done = true;
          setStatus("MECHANISM MESHED! Gears locked & spinning", "ok");
          onSolve();
        }
      }

      order.forEach(function (pid) {
        var p = pegs[pid];
        var btn = document.createElement("button");
        btn.type = "button"; btn.className = "gs-gear-btn"; btn.dataset.gear = String(pid);
        var ic = document.createElement("canvas"); ic.width = 44; ic.height = 44;
        var ig = ic.getContext("2d"); ig.imageSmoothingEnabled = false;
        drawPixelGear(ig, 22, 22, Math.round(p.r * 0.56), p.teeth, 0.2, p.color, p.rim, p.hi, "#fff4e0");
        btn.appendChild(ic);
        var sp = document.createElement("span"); sp.textContent = "Gear #" + (pid + 1); btn.appendChild(sp);
        var sm = document.createElement("small"); sm.textContent = p.label; btn.appendChild(sm);
        btn.addEventListener("click", function () {
          if (done || p.placed) return;
          if (selected === pid) {
            placeOnPeg(pid); // quick-snap on second click
          } else {
            selected = pid;
            updateTrayUI();
            setStatus("Click Peg #" + (pid + 1) + " (" + p.label + ") to snap!", "");
          }
        });
        tray.appendChild(btn);
        btns[pid] = btn;
      });
      stage.appendChild(tray);
      body.appendChild(stage);

      cv.addEventListener("click", function (e) {
        if (done) return;
        var rc = cv.getBoundingClientRect();
        var mx = (e.clientX - rc.left) * (cv.width / rc.width);
        var my = (e.clientY - rc.top) * (cv.height / rc.height);
        for (var i = 0; i < pegs.length; i++) {
          var p = pegs[i];
          if (Math.hypot(mx - p.x, my - p.y) <= p.r + 14) {
            placeOnPeg(i);
            return;
          }
        }
      });

      function drawChassis() {
        g.clearRect(0, 0, cv.width, cv.height);
        // brushed dark steel chassis
        g.fillStyle = "#1b110c"; g.fillRect(0, 0, cv.width, cv.height);
        g.fillStyle = "#291b14"; g.fillRect(10, 10, cv.width - 20, cv.height - 20);
        g.strokeStyle = "#4d3222"; g.lineWidth = 2; g.strokeRect(11, 11, cv.width - 22, cv.height - 22);
        // corner bolts
        g.fillStyle = "#6c5040";
        [[18, 18], [cv.width - 24, 18], [18, cv.height - 24], [cv.width - 24, cv.height - 24]].forEach(function (pt) {
          g.fillRect(pt[0], pt[1], 6, 6);
        });
        // center axle rail
        g.fillStyle = "#3a261c"; g.fillRect(62, 72, 268, 8);

        // DRIVE gear (always spinning slowly)
        drawPixelGear(g, 76, 76, 26, 10, angle, "#9fa6b0", "#68707a", "#d2d8e0", "#ffd27a");

        // 3 Peg slots / placed gears
        for (var i = 0; i < pegs.length; i++) {
          var p = pegs[i];
          var dir = (i % 2 === 0) ? -1 : 1;
          var ratio = 10 / p.teeth;
          if (p.placed) {
            var spin = done ? angle * dir * ratio : 0;
            drawPixelGear(g, p.x, p.y, p.r, p.teeth, spin, p.color, p.rim, p.hi, "#fff4e0");
          } else {
            // empty peg ring
            g.save();
            g.strokeStyle = selected === p.id ? "#ffffff" : p.color;
            g.lineWidth = selected === p.id ? 3 : 2;
            g.setLineDash([5, 4]);
            g.beginPath(); g.arc(p.x, p.y, p.r + 3, 0, Math.PI * 2); g.stroke();
            g.setLineDash([]);
            // peg pin
            g.fillStyle = "#160d09"; g.beginPath(); g.arc(p.x, p.y, 8, 0, Math.PI * 2); g.fill();
            g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, 5, 0, Math.PI * 2); g.fill();
            g.fillStyle = "#e8ddd0"; g.font = "bold 11px system-ui, sans-serif"; g.textAlign = "center";
            g.fillText("#" + (p.id + 1), p.x, p.y + p.r + 18);
            g.restore();
          }
        }

        // OUT gear (spins once all 3 gears mesh!)
        var outSpin = done ? angle * (10 / 8) : 0;
        drawPixelGear(g, 316, 76, 22, 8, outSpin, done ? "#7cf08a" : "#6c737c", done ? "#3b9c4a" : "#444a52", done ? "#caffd0" : "#98a0aa", done ? "#fff" : "#b8b0a4");

        // Labels
        g.fillStyle = "#ffd27a"; g.font = "bold 10px system-ui, sans-serif"; g.textAlign = "center";
        g.fillText("DRIVE", 76, 134);
        g.fillStyle = done ? "#7cf08a" : "#b69b86";
        g.fillText(done ? "OUT · OK" : "OUT", 316, 134);
      }

      var last = performance.now();
      function anim(now) {
        var dt = Math.min(50, now - last); last = now;
        angle += (done ? 0.0042 : 0.0018) * dt;
        drawChassis();
        rafId = requestAnimationFrame(anim);
      }
      rafId = requestAnimationFrame(anim);

      return {
        cleanup: function () { if (rafId) cancelAnimationFrame(rafId); },
        api: {
          pegs: function () { return pegs; },
          selectGear: function (id) { if (btns[id]) btns[id].click(); },
          placeOnPeg: placeOnPeg,
          solveAll: function () {
            for (var k = 0; k < 3; k++) {
              if (!pegs[k].placed) { selected = k; placeOnPeg(k); }
            }
          }
        }
      };
    }
  };

  // Modular registry — add future Builder Box puzzles here (e.g. Match-3, Wire Strip, Bolt Torque)
  var BUILDER_PUZZLES = [pipeDreamPuzzle, gearSnapPuzzle];

  function pickBuilderPuzzle(forcedId) {
    if (forcedId) {
      var found = BUILDER_PUZZLES.filter(function (p) { return p.id === forcedId; })[0];
      if (found) return found;
    }
    var pool = BUILDER_PUZZLES.filter(function (p) { return p.id !== BB.lastPuzzleId; });
    if (!pool.length) pool = BUILDER_PUZZLES;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function openBuilderBox(type, c, r, dir, opts) {
    var chk = canPlace(type, c, r, dir);
    if (!chk.ok) { toast(chk.why); return false; }
    closeBuilderBox();
    closeCatcherPanel();
    closeGh();

    var puz = pickBuilderPuzzle(opts && opts.puzzleId);
    BB.active = true;
    BB.pending = { type: type, c: c, r: r, dir: dir };
    BB.puzzleId = puz.id;
    BB.lastPuzzleId = puz.id;
    BB.solved = false;
    BB.finishTimer = 0;

    var box = $("builderbox");
    box.classList.remove("bb-solved", "bb-shake");
    $("bb-kicker").textContent = "BUILDER BOX · " + B[type].name.toUpperCase();
    $("bb-title").textContent = puz.name;
    $("bb-sub").textContent = puz.subtitle;
    var st = $("bb-status");
    st.textContent = puz.statusInit || "Complete the mechanism to deploy";
    st.className = "bb-status";
    var body = $("bb-body");
    body.innerHTML = "";

    var inst = puz.init(
      body,
      function () {
        if (BB.solved) return;
        BB.solved = true;
        BB.finishTimer = 540;
        box.classList.add("bb-solved");
      },
      function (msg, cls) {
        st.textContent = msg;
        st.className = "bb-status" + (cls ? " " + cls : "");
      }
    );
    BB.cleanup = inst && inst.cleanup ? inst.cleanup : null;
    BB.api = inst && inst.api ? inst.api : null;

    openInspector("builderbox", null, {
      kicker: "BUILDER BOX · " + B[type].name.toUpperCase(),
      title: puz.name,
      iconId: tdBaseIdForType(type, null)
    });
    $("app").classList.add("on-skill");
    ncBrief(puz.id);
    return true;
  }

  function closeBuilderBox() {
    if (BB.cleanup) { try { BB.cleanup(); } catch (e) {} }
    BB.active = false;
    BB.pending = null;
    BB.puzzleId = null;
    BB.solved = false;
    BB.finishTimer = 0;
    BB.cleanup = null;
    BB.api = null;
    $("builderbox").hidden = true;
    $("builderbox").classList.remove("bb-solved", "bb-shake");
    if (!SC.active) $("app").classList.remove("on-skill");
    if (ui.insp && ui.insp.kind === "builderbox") closeInspector();
    ncBriefEnd();
  }

  function completeBuilderBox() {
    var pend = BB.pending;
    closeBuilderBox();
    if (!pend) return;
    placeImmediate(pend.type, pend.c, pend.r, pend.dir, false);
  }

  function tickBuilderBox(realDt) {
    if (!BB.active || !BB.solved) return;
    if (BB.finishTimer > 0) {
      BB.finishTimer -= realDt;
      if (BB.finishTimer <= 0) completeBuilderBox();
    }
  }

  // ---------- Step 1 & Rockets-Only Moving-Needle Skill Check ----------
  function catcherBld() {
    if (S.step1 && S.step1.catcherId) {
      var found = S.blds.filter(function (b) { return b.id === S.step1.catcherId; })[0];
      if (found) return found;
    }
    return S.blds.filter(function (b) { return b.type === "catcher"; })[0] || null;
  }

  function rollSkillZone(mode, stepIdx) {
    var w = 0.22;
    var sw = 0.065;
    var anchors = mode === "launch" ? [0.46, 0.56, 0.36] : [0.42, 0.54, 0.34];
    var center = anchors[stepIdx % anchors.length] + (Math.random() * 0.08 - 0.04);
    center = Math.max(0.22, Math.min(0.78, center));
    SC.zoneStart = center - w / 2;
    SC.zoneEnd = center + w / 2;
    SC.sweetStart = center - sw / 2;
    SC.sweetEnd = center + sw / 2;
  }

  function startSkillCheck(mode, targetId) {
    // Step 1.5: Moving-needle skill check is ROCKETS ONLY ("catch" or "launch")
    if (mode !== "catch" && mode !== "launch") return;
    closeCatcherPanel();
    closeGh();
    SC.active = true;
    SC.mode = mode;
    SC.targetId = targetId;
    SC.step = 0;
    SC.total = 1;
    SC.pos = 0.08;
    SC.dir = 1;
    SC.speed = mode === "launch" ? 0.94 : 0.90;
    SC.cooldown = 0;
    SC.finishTimer = 0;
    SC.hits = 0;
    SC.misses = 0;
    SC.lastResult = "";
    rollSkillZone(mode, 0);
    renderSkillCheckUI();
    var targetB = S.blds.filter(function (x) { return x.id === targetId; })[0] || catcherBld();
    openInspector("skillcheck", targetB, {
      kicker: mode === "launch" ? "ROCKET LAUNCH · SKILL CHECK" : "ROCKET CATCH · SKILL CHECK",
      title: mode === "launch" ? "IGNITION & RELEASE" : "CHOPSTICK CATCH",
      iconId: tdBaseIdForType("catcher", targetB)
    });
    if ($("sc-cine-cap")) {
      $("sc-cine-cap").textContent = mode === "launch" ? "LAUNCH CAM · CHOPSTICK ARMS" : "CATCH CAM · CHOPSTICK ARMS";
    }
    $("app").classList.add("on-skill");
    $("skillcheck").classList.remove("sc-miss", "sc-hit");
    if (targetB) renderCatcherPreview(targetB, $("sc-cine-cv"));
    if (mode === "catch") ncBrief("catch");
  }

  // Step 20: the first official colony rocket comes down on its own once the first Rocket Catcher is built and powered.
  // Short beat on the "Rocket Catcher ready!" call, then the catch skill-check brief, then the descent.
  // Later launch-and-return calls stay manual (Call Colony Rocket button / Catcher panel).
  var ncAuto = { t: 0, briefed: false };
  function tickNcAutoDescent(dt) {
    var s1 = S && S.step1;
    var waiting = s1 && s1.active && s1.stage === "catch" && !s1.rocketCaught && S.rocket.state === "orbit" && !ui.titleOpen && !S.paused && !BB.active;
    var c = waiting ? catcherBld() : null;
    if (!waiting || !c || !isPowered(c)) { ncAuto.t = 0; ncAuto.briefed = false; return; }
    ncAuto.t += dt;
    if (!ncAuto.briefed && ncAuto.t >= 2600) { ncAuto.briefed = true; ncBrief("catch"); }
    if (ncAuto.t >= (ncTutorialOn() ? 5200 : 2600)) {
      ncAuto.t = 0; ncAuto.briefed = false;
      callColonyRocket();
    }
  }

  function closeSkillCheck(keepInspector) {
    SC.active = false;
    SC.mode = null;
    $("skillcheck").hidden = true;
    if ($("insp-close")) $("insp-close").hidden = false;
    if (!BB.active) $("app").classList.remove("on-skill");
    $("skillcheck").classList.remove("sc-miss", "sc-hit");
    if (!keepInspector && ui.insp && ui.insp.kind === "skillcheck") closeInspector();
    ncBriefEnd();
  }

  function renderSkillCheckUI() {
    if (!SC.active) return;
    var isLaunch = SC.mode === "launch";
    $("sc-kicker").textContent = isLaunch ? "ROCKET LAUNCH · RELEASE LOCK" : "INCOMING COLONY ROCKET · CATCH LOCK";
    $("sc-title").textContent = isLaunch ? "Open the Chopsticks & Ignite!" : "Clamp the Chopstick Arms!";
    $("sc-sub").innerHTML = isLaunch
      ? "Press <b>SPACE</b> or <b>Click</b> inside the glowing zone to swing open the arms & launch."
      : "Press <b>SPACE</b> or <b>Click</b> inside the glowing zone to clamp the descending Starship.";
    $("sc-hit").textContent = isLaunch ? "LAUNCH [SPACE]" : "CATCH [SPACE]";
    var pips = "";
    for (var i = 0; i < SC.total; i++) {
      var cls = i < SC.step ? "done" : i === SC.step ? "now" : "";
      pips += '<span class="sc-pip ' + cls + '"></span>';
    }
    $("sc-pips").innerHTML = pips;
    $("sc-zone").style.left = (SC.zoneStart * 100) + "%";
    $("sc-zone").style.width = ((SC.zoneEnd - SC.zoneStart) * 100) + "%";
    $("sc-sweet").style.left = (SC.sweetStart * 100) + "%";
    $("sc-sweet").style.width = ((SC.sweetEnd - SC.sweetStart) * 100) + "%";
    $("sc-needle").style.left = (SC.pos * 100) + "%";
    var st = $("sc-status");
    st.textContent = isLaunch ? "Engines spooling — hit the amber band!" : "Arms open — hit the amber band!";
    st.className = "sc-status";
  }

  function hitSkillCheck() {
    if (!SC.active || SC.cooldown > 0 || SC.finishTimer > 0) return false;
    var p = SC.pos;
    var inSweet = p >= SC.sweetStart && p <= SC.sweetEnd;
    var inZone = p >= SC.zoneStart && p <= SC.zoneEnd;
    var el = $("skillcheck"), st = $("sc-status");
    if (inZone) {
      SC.hits++;
      SC.step++;
      SC.lastResult = inSweet ? "perfect" : "good";
      el.classList.remove("sc-miss", "sc-hit");
      void el.offsetWidth;
      el.classList.add("sc-hit");
      if (SC.mode === "launch") {
        st.textContent = inSweet ? "PERFECT RELEASE! Chopsticks open — liftoff!" : "RELEASED! Chopsticks open — liftoff!";
      } else {
        st.textContent = inSweet ? "PERFECT CATCH! Chopsticks clamped!" : "CAUGHT! Chopsticks clamped!";
      }
      st.className = "sc-status ok";
      renderSkillCheckPipsOnly();
      SC.finishTimer = 460;
      return true;
    } else {
      SC.misses++;
      SC.lastResult = "miss";
      SC.cooldown = 440;
      towerSparks = 580;
      $("sc-sparks").style.setProperty("--sx", (SC.pos * 100) + "%");
      el.classList.remove("sc-hit", "sc-miss");
      void el.offsetWidth;
      el.classList.add("sc-miss");
      st.textContent = SC.mode === "launch" ? "SPARK! Hold-down clamps holding — try again" : "SPARK! Retro-thrusters holding — try again";
      st.className = "sc-status bad";
      return false;
    }
  }

  function renderSkillCheckPipsOnly() {
    var pips = "";
    for (var i = 0; i < SC.total; i++) {
      var cls = i < SC.step ? "done" : i === SC.step ? "now" : "";
      pips += '<span class="sc-pip ' + cls + '"></span>';
    }
    $("sc-pips").innerHTML = pips;
  }

  function completeSkillCheck() {
    var mode = SC.mode;
    var targetId = SC.targetId;
    closeSkillCheck(true);
    var b = S.blds.filter(function (x) { return x.id === targetId; })[0] || catcherBld();
    if (mode === "catch" && b) {
      b.armsTarget = 1;
      b.arms = Math.max(b.arms || 0, 0.52);
      S.rocket.state = "catching";
      S.rocket.k = 0;
      catchFlash = 780;
      towerSparks = 560;
      openCatcherPanel(b);
      toast("CAUGHT! Chopsticks clamped on Starship!");
      renderStep1Card();
      save(); hud();
    } else if (mode === "launch" && b) {
      b.armsTarget = 0;
      b.arms = Math.min(b.arms == null ? 1 : b.arms, 0.42);
      S.rocket.state = "launching";
      S.rocket.k = 0;
      catchFlash = 620;
      openCatcherPanel(b);
      toast("LIFTOFF! Chopsticks wide open — Starship ascending!");
      renderStep1Card();
      renderOrders();
      save(); hud();
    } else {
      closeInspector();
    }
  }

  function tickSkillCheck(realDt) {
    if (!SC.active) return;
    if (SC.finishTimer > 0) {
      SC.finishTimer -= realDt;
      if (SC.finishTimer <= 0) completeSkillCheck();
      return;
    }
    if (SC.cooldown > 0) {
      SC.cooldown -= realDt;
      if (SC.cooldown <= 0) {
        SC.cooldown = 0;
        $("skillcheck").classList.remove("sc-miss", "sc-hit");
        var st = $("sc-status");
        st.textContent = SC.mode === "launch" ? "Engines steady — hit the amber band!" : "Hold steady — hit the amber band!";
        st.className = "sc-status";
      }
      return;
    }
    SC.pos += SC.dir * SC.speed * (realDt / 1000);
    if (SC.pos >= 0.98) { SC.pos = 0.98; SC.dir = -1; }
    else if (SC.pos <= 0.02) { SC.pos = 0.02; SC.dir = 1; }
    $("sc-needle").style.left = (SC.pos * 100) + "%";
  }

  function callColonyRocket() {
    var b = catcherBld();
    if (!b) return toast("Build a Rocket Catcher first.");
    if (!isPowered(b)) return toast("Connect Power to the Rocket Catcher first.");
    if (S.rocket.state === "approaching" || S.rocket.state === "catch_hover" || S.rocket.state === "catching" || S.rocket.state === "launch_hold" || S.rocket.state === "launching") return;
    S.rocket.state = "approaching";
    S.rocket.k = 0;
    b.armsTarget = 0;
    b.arms = 0;
    openCatcherPanel(b);
    toast("Official Colony Starship descending! Chopsticks wide open.");
    renderStep1Card();
    save();
  }

  function launchColonyRocket(b) {
    b = b || catcherBld();
    if (!b) return toast("Build a Rocket Catcher first.");
    if (!isPowered(b)) return toast("Connect Power to the Rocket Catcher first.");
    if (S.rocket.state !== "landed") return toast("No rocket docked on the Catcher right now.");
    closeCatcherPanel();
    S.rocket.state = "launch_hold";
    S.rocket.k = 0;
    b.armsTarget = 0.72;
    startSkillCheck("launch", b.id);
    renderStep1Card();
    save();
  }

  // ---------- Catcher Control Panel ----------
  // ---------- Docked Side Inspector (Rocket Catcher, Greenhouse, & All Colony Buildings) ----------
  function tdBaseIdForType(type, b) {
    if (type === "solar") return "solar_array";
    if (type === "catcher") return (b && (b.arms || 0) >= 0.45) ? "rocket_catcher_closed" : "rocket_catcher_open";
    if (type === "greenhouse") return A.hasTd("bldg_greenhouse_empty") ? "greenhouse_empty" : "greenhouse";
    if (type === "habitat") return "habitat";
    if (type === "solopod") return "solo_pod";
    if (type === "terrafab") return A.hasTd("bldg_terrafab_empty") ? "terrafab_empty" : "terrafab";
    if (type === "capacitor") return "capacitor_silo";
    if (type === "pad") return "landing_pad";
    if (type === "setup_rocket") return "setup_rocket";
    return type;
  }
  function drawInspIcon(baseId) {
    var icv = $("insp-ico"); if (!icv) return;
    var g = icv.getContext("2d"); g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, icv.width, icv.height);
    var img = A.tdBuilding(baseId, 0);
    if (!img) return;
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    var sc = Math.min((icv.width - 4) / iw, (icv.height - 4) / ih);
    var dw = Math.max(1, Math.round(iw * sc)), dh = Math.max(1, Math.round(ih * sc));
    g.drawImage(img, Math.round((icv.width - dw) / 2), Math.round((icv.height - dh) / 2), dw, dh);
  }

  // ---------- Dec 30: in-world building card ----------
  // Mini-games (Builder Box assembly, TerraFab chip etch, rocket catch/launch skill check) and the other
  // building views used to open in a docked right-hand panel. They now float as a card on the map, anchored
  // beside the object they belong to: it prefers the right side, flips to the left near the right edge,
  // drops below/above when neither side fits, stays fully inside the map pane, follows the object while the
  // camera pans, and closes cleanly when its building is gone or panned fully out of view.
  var WC_GAP = 14, WC_EDGE = 8;
  var wcReturnFocus = null;
  var wcPlaced = { x: null, y: null, side: null };
  var wcFit = null, wcPan = null, wcFitPending = false, wcPanelSig = null, wcCamLoose = null;
  var WC_BOARDS = ["orders", "colony-pop", "settings-pop"];
  function wcShown(id) {
    var el = $(id);
    if (!el || el.hidden) return false;
    var cs = getComputedStyle(el);
    return cs.display !== "none" && cs.visibility !== "hidden";
  }
  function wcStartPan(dx, dy) {
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    var dpr = dprOf();
    var tx = Math.round((cam.x + dx) * dpr) / dpr, ty = Math.round((cam.y + dy) * dpr) / dpr;
    // At 1x the whole map fits the view, but a right-side panel can cover part of it.
    // Allow the small extra movement needed to show the selected building beside its card.
    if (!wcCamLoose) wcCamLoose = { x: [cam.x, cam.x], y: [cam.y, cam.y] };
    wcCamLoose.x = [Math.min(wcCamLoose.x[0], cam.x, tx), Math.max(wcCamLoose.x[1], cam.x, tx)];
    wcCamLoose.y = [Math.min(wcCamLoose.y[0], cam.y, ty), Math.max(wcCamLoose.y[1], cam.y, ty)];
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cam.x = tx; cam.y = ty; wcPan = null; return;
    }
    wcPan = { sx: cam.x, sy: cam.y, tx: tx, ty: ty, start: performance.now(), z: cam.z, x: cam.x, y: cam.y };
  }
  function wcStepPan() {
    if (!wcPan) return;
    var p = wcPan;
    if (!ui.insp || $("inspector").hidden || cam.z !== p.z || Math.abs(cam.x - p.x) > 0.01 || Math.abs(cam.y - p.y) > 0.01) {
      wcPan = null; return;
    }
    var t = Math.min(1, Math.max(0, (performance.now() - p.start) / 320));
    var e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    cam.x = p.sx + (p.tx - p.sx) * e;
    cam.y = p.sy + (p.ty - p.sy) * e;
    snapCam();
    p.x = cam.x; p.y = cam.y;
    if (t >= 1) { cam.x = p.tx; cam.y = p.ty; wcPan = null; }
  }
  function wcResetFit() {
    wcFit = null; wcPan = null; wcFitPending = false; wcPanelSig = null;
  }
  function wcAnchor() {
    if (!ui.insp || !S) return null;
    var kind = ui.insp.kind;
    if (kind === "builderbox") {
      if (!BB.pending) return { gone: true };
      var pf = bldFootprint(BB.pending);
      return { c: BB.pending.c, r: BB.pending.r, w: pf[0], h: pf[1] };
    }
    if (kind === "setup_rocket" || kind === "setup_touchdown") {
      var sr = S.setupRocket;
      return sr ? { c: sr.c, r: sr.r, w: 2, h: 2 } : { gone: true };
    }
    var id = ui.insp.id;
    if (id == null && kind === "skillcheck") id = SC.targetId;
    if (id == null && kind === "catcher") { var cb = catcherBld(); id = cb ? cb.id : null; }
    var b = S.blds.filter(function (x) { return x.id === id; })[0];
    if (!b) return { gone: true };
    var f = bldFootprint(b);
    return { c: b.c, r: b.r, w: f[0], h: f[1] };
  }
  function wcObstacleRects(pane) {
    var out = [];
    ["orders", "colony-pop", "settings-pop", "tools", "build-dock", "step1-card", "grok", "grok-chip", "goal"].forEach(function (id) {
      var p = $(id);
      if (!p || p.hidden) return;
      var cs = getComputedStyle(p);
      if (cs.display === "none" || cs.visibility === "hidden") return;
      var r = p.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      out.push({ l: r.left - pane.left, t: r.top - pane.top, r: r.right - pane.left, b: r.bottom - pane.top });
    });
    return out;
  }
  function wcOverlapArea(x, y, w, h, rects) {
    var a = 0;
    rects.forEach(function (q) {
      var ow = Math.min(x + w, q.r) - Math.max(x, q.l), oh = Math.min(y + h, q.b) - Math.max(y, q.t);
      if (ow > 0 && oh > 0) a += ow * oh;
    });
    return a;
  }
  function positionWorldCard() {
    var card = $("inspector");
    if (!card || card.hidden || !ui.insp || !S) return;
    if (ui.titleOpen) { closeInspector(); return; }
    var a = wcAnchor();
    if (!a || a.gone) {
      // Building demolished or setup rocket gone: close cleanly (a running skill check ends on its own).
      if (!SC.active && !BB.active) closeInspector();
      return;
    }
    var paneEl = $("map-pane"), pane = paneEl.getBoundingClientRect(), rc = cv.getBoundingClientRect();
    var ox = rc.left - pane.left, oy = rc.top - pane.top;
    var L = ox + cam.x + a.c * T * cam.z, R = ox + cam.x + (a.c + a.w) * T * cam.z;
    var Tp = oy + cam.y + a.r * T * cam.z, Bt = oy + cam.y + (a.r + a.h) * T * cam.z;
    var pw = pane.width, ph = pane.height;
    var anchorKey = a.c + "," + a.r + "," + a.w + "," + a.h;
    var panelSig = WC_BOARDS.concat(["grok", "grok-chip"]).map(function (id) { return wcShown(id) ? "1" : "0"; }).join("") + ":" + Math.round(pw) + "x" + Math.round(ph) + ":" + cam.z;
    if (wcPanelSig !== null && wcPanelSig !== panelSig) {
      wcPan = null; wcFit = null; wcFitPending = true;
    }
    if (wcFit && wcFit.key !== anchorKey) { wcFit = null; wcPan = null; wcFitPending = true; }
    wcPanelSig = panelSig;
    if (R < 0 || L > pw || Bt < 0 || Tp > ph) {
      // Object panned fully out of view. Keep an in-progress puzzle/skill check alive (clamped at the edge);
      // otherwise close the card cleanly.
      if (!SC.active && !BB.active) { closeInspector(); return; }
    }
    // Keep clear of the bottom build drawer / dock: shrink the card (it scrolls) to the space above them.
    var limitB = ph - WC_EDGE;
    ["tools", "build-dock"].forEach(function (id) {
      var el = $(id); if (!el || el.hidden) return;
      var er = el.getBoundingClientRect();
      if (er.height < 2 || getComputedStyle(el).display === "none") return;
      var top = er.top - pane.top - WC_EDGE;
      if (top > 160) limitB = Math.min(limitB, top);
    });
    var maxH = Math.max(160, Math.floor(limitB - WC_EDGE));
    if (card.style.maxHeight !== maxH + "px") card.style.maxHeight = maxH + "px";
    // The Earth Market and other right-side boards bound the visible map area.
    // Fit the card into the space beside them; only if that space is too small does the card sit above them.
    var sideLimit = pw - WC_EDGE;
    ["orders", "colony-pop", "settings-pop"].forEach(function (id) {
      var el = $(id); if (!el || el.hidden) return;
      var cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") return;
      var er = el.getBoundingClientRect();
      if (er.width < 2 || er.height < 2) return;
      var left = er.left - pane.left, right = er.right - pane.left;
      if (right < pw / 2 || er.bottom <= pane.top || er.top >= pane.bottom) return;
      sideLimit = Math.min(sideLimit, left - WC_EDGE);
    });
    var availW = Math.floor(sideLimit - WC_EDGE);
    var raise = sideLimit < pw - WC_EDGE && availW < 260;
    if (card.style.width !== "") card.style.width = "";
    if (!raise && availW < card.offsetWidth) {
      card.style.width = availW + "px";
    }
    card.classList.remove("wc-over-board");
    if (raise) {
      card.classList.add("wc-over-board");
      sideLimit = pw - WC_EDGE;
    }
    if (wcFit && wcFit.width && card.offsetWidth > wcFit.width) card.style.width = wcFit.width + "px";
    var narrowTitle = card.offsetWidth <= 320;
    if (card.classList.contains("wc-narrow") !== narrowTitle) card.classList.toggle("wc-narrow", narrowTitle);
    var cw = card.offsetWidth, ch = card.offsetHeight;
    var obstacles = wcObstacleRects(pane);
    // Boards we sit above are not constraints; otherwise the reduced boundary already keeps us clear.
    obstacles = obstacles.filter(function (q) { return q.t < limitB; });
    if (raise) obstacles = obstacles.filter(function (q) { return q.l < sideLimit && !(q.r >= pw - 40 && q.l >= pw * 0.3 && (q.b - q.t) > ph * 0.4); });
    var maxX = Math.max(WC_EDGE, sideLimit - cw), maxY = Math.max(WC_EDGE, limitB - ch);
    function clampX(x) { return Math.max(WC_EDGE, Math.min(x, maxX)); }
    function clampY(y) { return Math.max(WC_EDGE, Math.min(y, maxY)); }
    var midY = (Tp + Bt) / 2, midX = (L + R) / 2;
    var ySide = clampY(Tp - 6);
    var cands = [];
    var rx = R + WC_GAP, lx = L - WC_GAP - cw;
    if (rx + cw <= sideLimit) cands.push({ side: "right", x: rx, y: ySide });
    if (lx >= WC_EDGE && lx + cw <= sideLimit) cands.push({ side: "left", x: lx, y: ySide });
    var xMid = clampX(midX - cw / 2);
    if (Bt + WC_GAP + ch <= limitB) cands.push({ side: "below", x: xMid, y: Bt + WC_GAP });
    if (Tp - WC_GAP - ch >= WC_EDGE) cands.push({ side: "above", x: xMid, y: Tp - WC_GAP - ch });
    var pick = null;
    for (var i = 0; i < cands.length && !pick; i++) {
      if (wcOverlapArea(cands[i].x, cands[i].y, cw, ch, obstacles) === 0) pick = cands[i];
    }
    if (!pick && cands.length) {
      // Every fitting side touches a HUD panel: take the one that covers the least of it.
      pick = cands[0]; var best = Infinity;
      cands.forEach(function (c) { var o = wcOverlapArea(c.x, c.y, cw, ch, obstacles); if (o < best) { best = o; pick = c; } });
    }
    if (!pick) {
      // Card is taller/wider than the free space on every side: clamp inside the pane on the roomier side.
      var side = (pw - R) >= L ? "right" : "left";
      pick = { side: side, x: clampX(side === "right" ? rx : lx), y: ySide };
    }
    // Avoid the top-right advisor call (and its collapsed chip), including when a 4x building fills the view.
    ["grok", "grok-chip"].forEach(function (id) {
      var el = $(id); if (!el || el.hidden) return;
      var cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") return;
      var er = el.getBoundingClientRect();
      if (er.width < 2 || er.height < 2) return;
      var q = { l: er.left - pane.left - WC_EDGE, t: er.top - pane.top - WC_EDGE, r: er.right - pane.left + WC_EDGE, b: er.bottom - pane.top + WC_EDGE };
      if (wcOverlapArea(pick.x, pick.y, cw, ch, [q]) === 0) return;
      var alts = [];
      var leftX = q.l - cw;
      if (leftX >= WC_EDGE) alts.push({ side: pick.side, x: clampX(leftX), y: pick.y, shrink: false });
      var belowY = q.b;
      if (limitB - belowY >= 240) alts.push({ side: pick.side, x: pick.x, y: belowY, shrink: belowY + ch > limitB });
      // At high zoom the object itself may extend under the call; also try below it near the object.
      if (limitB - belowY >= 240) {
        var nearX = clampX(midX - cw / 2);
        alts.push({ side: pick.side, x: nearX, y: belowY, shrink: belowY + ch > limitB });
      }
      var bestAlt = null, bestCost = Infinity;
      alts.forEach(function (alt) {
        var ah = alt.shrink ? limitB - alt.y : ch;
        if (wcOverlapArea(alt.x, alt.y, cw, ah, [q]) > 0) return;
        var cost = Math.abs(alt.x - pick.x) + Math.abs(alt.y - pick.y) + (ch - ah) * 0.25;
        // Prefer positions that also stay clear of the other map HUD.
        cost += wcOverlapArea(alt.x, alt.y, cw, ah, obstacles) / 100;
        if (cost < bestCost) { bestCost = cost; bestAlt = alt; }
      });
      if (bestAlt) {
        pick = bestAlt;
        if (bestAlt.shrink) {
          card.style.maxHeight = Math.floor(limitB - bestAlt.y) + "px";
          ch = card.offsetHeight;
        }
        // If the move changed which side of the object the card is on, point back at the object.
        if (pick.x >= R - 1) pick.side = "right";
        else if (pick.x + cw <= L + 1) pick.side = "left";
      } else {
        card.classList.add("wc-over-board");
      }
    });
    // ---- Keep both the selected object and its card visible. ----
    var ow = R - L, oh = Bt - Tp;
    var boardRects = [];
    var highBoards = [];
    WC_BOARDS.forEach(function (id) {
      if (!wcShown(id)) return;
      var er = $(id).getBoundingClientRect();
      if (er.width < 2 || er.height < 2) return;
      var q = { id: id, l: er.left - pane.left, t: er.top - pane.top, r: er.right - pane.left, b: er.bottom - pane.top };
      boardRects.push(q);
      // Colony and Settings sit outside the map pane and above the card.
      if (raise && id !== "orders") highBoards.push({ l: q.l - WC_EDGE, t: q.t - WC_EDGE, r: q.r + WC_EDGE, b: q.b + WC_EDGE });
    });
    function objRect(dx, dy) { return { l: L + (dx || 0), t: Tp + (dy || 0), r: R + (dx || 0), b: Bt + (dy || 0) }; }
    var hudHard = [];
    ["grok", "grok-chip"].forEach(function (id) {
      if (!wcShown(id)) return;
      var er = $(id).getBoundingClientRect();
      if (er.width >= 2 && er.height >= 2) hudHard.push({ l: er.left - pane.left, t: er.top - pane.top, r: er.right - pane.left, b: er.bottom - pane.top });
    });
    var cardBlockers = highBoards.slice();
    var objectBlockers = boardRects.concat(hudHard);
    function range(v, lo, hi) { return Math.max(lo, Math.min(v, Math.max(lo, hi))); }
    function inside(q, l, t, r, b) { return q.l >= l - 1 && q.t >= t - 1 && q.r <= r + 1 && q.b <= b + 1; }
    // Build a placement around an object translated by dx, dy.
    function placement(side, dx, dy, width, bounds) {
      var o = objRect(dx, dy), bl = bounds.l, br = bounds.r, bt = bounds.t, bb = bounds.b;
      var height = ch, px, py;
      if (!inside(o, bl, bt, br, bb)) return null;
      var mx = (o.l + o.r) / 2, my = (o.t + o.b) / 2;
      if (side === "right" || side === "left") {
        px = side === "right" ? o.r + WC_GAP : o.l - WC_GAP - width;
        height = Math.min(ch, bb - bt);
        // Align the card to the object so the pointer meets its edge.
        py = range(o.t - 6, bt, bb - height);
      } else {
        px = range(mx - width / 2, bl, br - width);
        if (side === "below") {
          py = o.b + WC_GAP;
          height = Math.min(ch, bb - py);
        } else {
          height = Math.min(ch, o.t - WC_GAP - bt);
          py = o.t - WC_GAP - height;
        }
        if (height < Math.min(ch, 200) - 0.5) return null;
      }
      if (side === "right" || side === "left") {
        // If a shorter section is used (below Colony), keep the card usable.
        if (height < Math.min(ch, 200)) return null;
      }
      if ((side === "right" || side === "left") &&
          wcOverlapArea(px, py, width, height, cardBlockers.concat(hudHard)) > 0) {
        var baseY = py;
        var shiftFound = false;
        var shifts = [];
        cardBlockers.concat(hudHard).forEach(function (q) {
          shifts.push({ y: q.b + WC_EDGE, h: Math.min(height, bb - (q.b + WC_EDGE)) });
          shifts.push({ y: q.b + WC_EDGE, h: height });
          shifts.push({ y: q.t - WC_EDGE - height, h: height });
        });
        shifts.sort(function (u, v) { return Math.abs(u.y - baseY) - Math.abs(v.y - baseY); });
        for (var si = 0; si < shifts.length; si++) {
          var sh = shifts[si];
          if (sh.h < Math.min(ch, 200)) continue;
          var ptr = sh.y + range(my - sh.y, 16, sh.h - 16);
          if (ptr < o.t || ptr > o.b) continue;
          if (sh.y < bt - 1 || sh.y + sh.h > bb + 1) continue;
          if (wcOverlapArea(px, sh.y, width, sh.h, cardBlockers.concat(hudHard)) > 0) continue;
          py = sh.y; height = sh.h; shiftFound = true; break;
        }
        if (!shiftFound) return null;
      }
      if (px < bl - 1 || px + width > br + 1 || py < bt - 1 || py + height > bb + 1) return null;
      if (wcOverlapArea(px, py, width, height, highBoards) > 0) return null;
      if (wcOverlapArea(px, py, width, height, hudHard) > 0) return null;
      if (wcOverlapArea(o.l, o.t, ow, oh, objectBlockers) > ow * oh * 0.08) return null;
      var cost = Math.abs(dx) + Math.abs(dy);
      cost += wcOverlapArea(px, py, width, height, obstacles) / Math.max(1, width * height) * 160;
      if (side === "above" || side === "below") cost += (ch - height) * 0.18 + (side === "above" ? 8 : 0);
      if (side === "left") cost += 2;
      return { side: side, x: px, y: py, w: width, h: height, dx: dx, dy: dy, cost: cost,
        shrink: height < ch - 1 };
    }

    // Available sections of the map. In very narrow windows the card may cover the market,
    // but it moves out from under Colony and Settings, which are stacked above it.
    var sections = [{ l: WC_EDGE, t: WC_EDGE, r: sideLimit, b: limitB }];
    if (raise && highBoards.length) {
      var belowBoards = WC_EDGE;
      highBoards.forEach(function (q) { belowBoards = Math.max(belowBoards, q.b); });
      if (limitB - belowBoards >= 200) sections.push({ l: WC_EDGE, t: belowBoards, r: sideLimit, b: limitB });
    }
    // Tutorial call occupies the top-right or top area; a section below it can give a clean placement.
    hudHard.forEach(function (q) {
      if (limitB - (q.b + WC_EDGE) >= 240) sections.push({ l: WC_EDGE, t: q.b + WC_EDGE, r: sideLimit, b: limitB });
    });

    var currentCover = wcOverlapArea(pick.x, pick.y, cw, ch, [objRect(0, 0)]);
    var objectCovered = wcOverlapArea(L, Tp, ow, oh, boardRects) > ow * oh * 0.08;
    var highCovered = wcOverlapArea(pick.x, pick.y, cw, ch, highBoards) > 0;
    var needsFix = currentCover > 4 || objectCovered || highCovered;

    function bestOf(list) {
      var best = null;
      list.forEach(function (c) { if (c && (!best || c.cost < best.cost)) best = c; });
      return best;
    }
    function sidePlan() {
      var all = [];
      sections.forEach(function (sec) {
        var room = sec.b - sec.t;
        if (room < oh - 1) return;
        var space = sec.r - sec.l;
        var width = Math.min(cw, Math.floor(space - ow - WC_GAP - 1));
        if (width < Math.min(260, cw)) return;
        ["right", "left"].forEach(function (side) {
          var lo = side === "right" ? sec.l : sec.l + width + WC_GAP;
          var hi = side === "right" ? sec.r - width - WC_GAP - ow : sec.r - ow;
          if (hi < lo - 0.5) return;
          var xs = [range(L, lo, hi), lo, Math.max(lo, hi)];
          var ys = [range(Tp, sec.t, sec.b - oh), sec.t, Math.max(sec.t, sec.b - oh)];
          // Step just clear of HUD panels.
          objectBlockers.concat(obstacles).forEach(function (q) {
            xs.push(range(q.l - ow - WC_EDGE, lo, hi), range(q.r + WC_EDGE, lo, hi));
            ys.push(range(q.t - oh - WC_EDGE, sec.t, sec.b - oh), range(q.b + WC_EDGE, sec.t, sec.b - oh));
          });
          xs.forEach(function (xx) { ys.forEach(function (yy) {
            var c = placement(side, xx - L, yy - Tp, width, sec);
            if (c) { c.bounds = sec; all.push(c); }
          }); });
        });
      });
      return bestOf(all);
    }
    function verticalPlan(allowMove) {
      var all = [];
      sections.forEach(function (sec) {
        if (sec.r - sec.l < cw - 1) return;
        var width = cw;
        var nx = ow <= sec.r - sec.l ? range(L, sec.l, sec.r - ow) : sec.l;
        var xs = allowMove ? [nx] : [L];
        var ys = [Tp];
        if (allowMove) {
          var ny = oh <= sec.b - sec.t ? range(Tp, sec.t, sec.b - oh) : sec.t;
          ys.push(ny, sec.t, sec.b - oh);
          var want = Math.min(ch, Math.max(200, Math.floor((sec.b - sec.t - oh - WC_GAP))));
          // Give the card a comfortable height while moving the object as little as possible.
          [Math.min(ch, 240), Math.min(ch, 320), want].forEach(function (hh) {
            ys.push(sec.b - hh - WC_GAP - oh);
            ys.push(sec.t + hh + WC_GAP);
          });
          objectBlockers.concat(obstacles).forEach(function (q) {
            ys.push(q.b + WC_EDGE, q.t - WC_EDGE - oh);
          });
        }
        xs.forEach(function (xx) { ys.forEach(function (yy) {
          if (!allowMove && (xx !== L || yy !== Tp)) return;
          ["below", "above"].forEach(function (side) {
            var c = placement(side, xx - L, yy - Tp, width, sec);
            if (c) {
              c.bounds = sec;
              // Prefer a taller card, but avoid unnecessary camera movement.
              if (c.h < Math.min(ch, 280)) c.cost += (Math.min(ch, 280) - c.h) * 0.7;
              all.push(c);
            }
          });
        }); });
      });
      return bestOf(all);
    }
    function applyPlan(c, move) {
      wcFit = { key: anchorKey, side: c.side, width: c.w < cw - 1 ? c.w : (wcFit && wcFit.width) || null,
        bounds: c.bounds, vertical: c.side === "above" || c.side === "below" };
      if (wcFit.width) {
        card.style.width = wcFit.width + "px";
        card.classList.toggle("wc-narrow", card.offsetWidth <= 320);
        cw = card.offsetWidth;
        maxX = Math.max(WC_EDGE, sideLimit - cw);
        card.style.maxHeight = maxH + "px";
        ch = card.offsetHeight;
      }
      if (move) wcStartPan(c.dx, c.dy);
    }

    var doPlan = wcFitPending;
    wcFitPending = false;
    if (doPlan) {
      if (needsFix) {
        var plan = sidePlan();
        if (!plan) plan = verticalPlan(false) || verticalPlan(true);
        if (plan) applyPlan(plan, true);
      }
    }

    if (wcFit) {
      var fitSide = wcFit.side;
      var secNow = sections.filter(function (q) {
        return Math.abs(q.t - wcFit.bounds.t) < 2 && Math.abs(q.r - wcFit.bounds.r) < 2;
      })[0] || sections[0];
      var placedNow = null;
      if (wcPan) {
        // Travel toward the planned arrangement without flipping the card back and forth.
        var targetDx = wcPan.tx - cam.x, targetDy = wcPan.ty - cam.y;
        placedNow = placement(fitSide, targetDx, targetDy, cw, secNow);
        if (placedNow) {
          placedNow.x += -targetDx;
          placedNow.y += -targetDy;
          // Keep the starting card within bounds; the object slides out from under it.
          placedNow.x = clampX(placedNow.x);
          placedNow.y = range(placedNow.y, WC_EDGE, limitB - placedNow.h);
        }
      } else {
        placedNow = placement(fitSide, 0, 0, cw, secNow);
        if (!placedNow) {
          // The person may have panned manually. Re-place the card without moving the camera.
          var alternatives = [];
          sections.forEach(function (sec) {
            ["right", "left", "below", "above"].forEach(function (sd) { alternatives.push(placement(sd, 0, 0, cw, sec)); });
          });
          placedNow = bestOf(alternatives);
        }
      }
      if (placedNow) {
        pick = placedNow;
        if (placedNow.shrink) {
          var shortened = Math.max(160, Math.floor(Math.min(limitB - placedNow.y, placedNow.h)));
          card.style.maxHeight = shortened + "px";
          ch = card.offsetHeight;
          if (placedNow.side === "above" && !wcPan) pick.y = Tp - WC_GAP - ch;
        }
      }
    } else if (needsFix && !doPlan) {
      // Manual panning: never pull the camera back, but keep the card off the building when possible.
      var manual = null, manualList = [];
      sections.forEach(function (sec) {
        ["right", "left", "below", "above"].forEach(function (sd) { manualList.push(placement(sd, 0, 0, cw, sec)); });
      });
      manual = bestOf(manualList);
      if (manual) {
        pick = manual;
        if (manual.shrink) {
          card.style.maxHeight = Math.max(160, Math.floor(manual.h)) + "px";
          ch = card.offsetHeight;
          if (manual.side === "above") pick.y = Tp - WC_GAP - ch;
        }
      }
    }
    var x = Math.round(clampX(pick.x)), y = Math.round(Math.max(WC_EDGE, Math.min(pick.y, Math.max(WC_EDGE, limitB - ch))));
    if (wcPlaced.x !== x || wcPlaced.y !== y) {
      card.style.transform = "translate(" + x + "px," + y + "px)";
      wcPlaced.x = x; wcPlaced.y = y;
    }
    if (wcPlaced.side !== pick.side) {
      card.classList.remove("side-right", "side-left", "side-below", "side-above");
      card.classList.add("side-" + pick.side);
      wcPlaced.side = pick.side;
    }
    if (pick.side === "right" || pick.side === "left") {
      var ay = Math.max(16, Math.min(midY - y, ch - 16));
      card.style.setProperty("--wc-ay", Math.round(ay) + "px");
    } else {
      var ax = Math.max(18, Math.min(midX - x, cw - 18));
      card.style.setProperty("--wc-ax", Math.round(ax) + "px");
    }
    var offscreen = R < 0 || L > pw || Bt < 0 || Tp > ph;
    card.classList.toggle("no-arrow", offscreen);
  }
  // Re-place an open card as soon as any right-side panel opens or closes, including from the keyboard.
  if (window.MutationObserver) {
    var wcPanelObserver = new MutationObserver(function () {
      var card = $("inspector");
      if (card && !card.hidden && ui.insp && S) positionWorldCard();
    });
    WC_BOARDS.forEach(function (id) {
      var el = $(id);
      if (el) wcPanelObserver.observe(el, { attributes: true, attributeFilter: ["hidden", "class", "style"] });
    });
  }
  function wcFocusCard() {
    var card = $("inspector"); if (!card || card.hidden) return;
    var ae = document.activeElement;
    if (ae && ae !== document.body && !card.contains(ae)) wcReturnFocus = ae;
    try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); }
  }
  function wcDismissable() {
    return ui.insp && !$("inspector").hidden && !SC.active;
  }
  function openInspector(kind, b, opts) {
    opts = opts || {};
    ui.insp = { kind: kind, id: b ? b.id : null };
    ui.selCatcher = (kind === "catcher" || kind === "skillcheck") && b ? b.id : null;
    ui.selGh = kind === "greenhouse" && b ? b.id : null;
    ui.selTf = kind === "terrafab" && b ? b.id : null;
    ui.selSpin = b && B[kind] && (B[kind].spin || B[kind].rot) ? b.id : null;
    if (kind === "terrafab" && b) ensureTfWafer(b);
    var titles = {
      catcher: "ROCKET CATCHER", greenhouse: "GREENHOUSE", solar: "SOLAR POWER ARRAY", capacitor: "CAPACITOR SILO",
      habitat: "HABITAT DOME", solopod: "SOLO POD", terrafab: "TERRAFAB CHIP FAB", pad: "LANDING PAD",
      setup_rocket: "SETUP ROCKET", setup_touchdown: "SETUP ROCKET TOUCHDOWN",
      builderbox: "BUILDER BOX", skillcheck: "ROCKET CATCH"
    };
    $("insp-kicker").textContent = opts.kicker || (kind === "setup_touchdown" ? "LANDING TELEMETRY" : "BUILDING INSPECTOR");
    $("insp-title").textContent = opts.title || titles[kind] || kind.toUpperCase();
    drawInspIcon(opts.iconId || tdBaseIdForType(kind === "setup_touchdown" ? "setup_rocket" : kind, b));
    if ($("insp-close")) $("insp-close").hidden = (kind === "skillcheck");
    $("catcher-panel").hidden = kind !== "catcher";
    $("gh").hidden = kind !== "greenhouse";
    if ($("tf")) $("tf").hidden = kind !== "terrafab";
    $("builderbox").hidden = kind !== "builderbox";
    $("skillcheck").hidden = kind !== "skillcheck";
    $("rocket-cine").hidden = kind !== "setup_touchdown";
    $("insp-generic").hidden = (kind === "catcher" || kind === "greenhouse" || kind === "terrafab" || kind === "builderbox" || kind === "skillcheck" || kind === "setup_touchdown");
    var wasHidden = $("inspector").hidden;
    var prevKind = wcPrevKind;
    wcPrevKind = kind;
    $("inspector").hidden = false;
    if (wasHidden) { resize(); clampCam(); }
    renderInspector();
    wcResetFit();
    wcFitPending = true;
    wcPlaced.side = null;
    positionWorldCard();
    // Keyboard: land focus on the card when it opens (not when a skill check swaps into an open card).
    if ((wasHidden || prevKind !== kind) && kind !== "skillcheck") wcFocusCard();
    else if (wasHidden) wcFocusCard();
  }
  var wcPrevKind = null;
  function closeInspector() {
    if (BB.active) { closeBuilderBox(); return; }
    if (SC.active) return;
    var wasOpen = !$("inspector").hidden;
    ui.insp = null;
    ui.selCatcher = null;
    ui.selGh = null;
    ui.selTf = null;
    $("inspector").hidden = true;
    $("catcher-panel").hidden = true;
    $("gh").hidden = true;
    if ($("tf")) $("tf").hidden = true;
    $("builderbox").hidden = true;
    $("skillcheck").hidden = true;
    $("rocket-cine").hidden = true;
    $("insp-generic").hidden = true;
    if ($("insp-close")) $("insp-close").hidden = false;
    wcPrevKind = null;
    wcResetFit();
    wcPlaced = { x: null, y: null, side: null };
    if (wasOpen) {
      resize(); clampCam();
      var card = $("inspector");
      if (card.contains(document.activeElement) || document.activeElement === card) {
        var back = wcReturnFocus && document.contains(wcReturnFocus) && wcReturnFocus !== document.body ? wcReturnFocus : cv;
        try { if (back === cv && !cv.hasAttribute("tabindex")) cv.setAttribute("tabindex", "-1"); back.focus({ preventScroll: true }); } catch (e) {}
      }
      wcReturnFocus = null;
    }
  }
  function renderInspector() {
    if (!ui.insp || $("inspector").hidden) return;
    if (ui.insp.kind === "catcher") renderCatcherPanel();
    else if (ui.insp.kind === "greenhouse") renderGh();
    else if (ui.insp.kind === "terrafab") renderTf();
    else if (ui.insp.kind === "setup_touchdown") renderSetupTouchdownCine();
    else if (ui.insp.kind === "builderbox" || ui.insp.kind === "skillcheck") { /* managed by active mini-game */ }
    else renderGenericInspector();
  }
  function openCatcherPanel(b) { openInspector("catcher", b); }
  function closeCatcherPanel() { if (ui.insp && ui.insp.kind === "catcher") closeInspector(); else ui.selCatcher = null; }
  function renderSetupTouchdownCine() {
    var rcv = $("rc-cine-cv"); if (!rcv || !S || !S.setupRocket) return;
    var sr = S.setupRocket;
    var g = rcv.getContext("2d"); g.imageSmoothingEnabled = false;
    var w = rcv.width, h = rcv.height;
    // Martian sky gradient + ground horizon
    var skyH = Math.round(h * 0.42);
    var grad = g.createLinearGradient(0, 0, 0, skyH);
    grad.addColorStop(0, "#190f0c");
    grad.addColorStop(1, "#4e2818");
    g.fillStyle = grad; g.fillRect(0, 0, w, skyH);
    for (var gy = skyH; gy < h; gy += 32) for (var gx = 0; gx < w; gx += 32) {
      var v = 1 + (((gx / 32) * 7 + (gy / 32) * 13) % 4);
      g.drawImage(A.tdGround(v), gx, gy, 32, 32);
    }
    g.fillStyle = "rgba(18, 10, 6, 0.20)"; g.fillRect(0, 0, w, h);
    // Landing pad target markings on the Mars surface
    var cx = Math.round(w / 2), padY = Math.round(h * 0.72);
    g.strokeStyle = "rgba(111, 232, 255, 0.55)"; g.lineWidth = 2;
    g.strokeRect(cx - 46, padY - 14, 92, 28);
    var k = sr.state === "descending" ? Math.max(0, Math.min(1, sr.k || 0)) : 1;
    var off = sr.state === "descending" ? -(1 - k) * (1 - k) * 155 : 0;
    // Dust plume on touchdown approach
    if (sr.state === "descending" && k > 0.45) {
      var dust = (k - 0.45) / 0.55;
      g.fillStyle = "rgba(225, 148, 92, " + (0.48 * (1 - dust * 0.35)) + ")";
      g.fillRect(Math.round(cx - 38 - dust * 36), padY + 2, Math.round(76 + dust * 72), 14);
    }
    // Retro-thruster flame during descent
    if (sr.state === "descending") {
      var fh = 20 + ((Math.floor(performance.now() / 70) % 2) * 6);
      g.fillStyle = "#ff8c2e"; g.fillRect(cx - 10, Math.round(padY + off - 4), 20, fh);
      g.fillStyle = "#ffe58a"; g.fillRect(cx - 6, Math.round(padY + off - 4), 12, Math.round(fh * 0.65));
    }
    var srImg = A.get("prop_setup_rocket");
    var size = 116;
    g.drawImage(srImg, Math.round(cx - size / 2), Math.round(padY + off - size * 0.82), size, size);
    if ($("rc-phase")) {
      $("rc-phase").textContent = sr.state === "descending" ? ("Descending · " + Math.round(k * 100) + "%") : "Touchdown Confirmed";
      $("rc-phase").className = "ok";
    }
    if ($("rc-status")) {
      $("rc-status").textContent = sr.state === "descending"
        ? "Retro-thrusters firing — descending to the Mars landing zone."
        : "Setup Rocket landed safely! Starter kit & rations unpacked. Pick Solar in the build console.";
    }
  }
  function renderCatcherPreview(b, targetCanvas) {
    var pcv = targetCanvas || $("insp-catcher-cv"); if (!pcv || !b) return;
    var g = pcv.getContext("2d"); g.imageSmoothingEnabled = false;
    var w = pcv.width, h = pcv.height;
    // Mars ground backdrop using Lilah's ground_mars tiles
    for (var gy = 0; gy < h; gy += 32) for (var gx = 0; gx < w; gx += 32) {
      var v = 1 + (((gx / 32) * 7 + (gy / 32) * 13) % 4);
      g.drawImage(A.tdGround(v), gx, gy, 32, 32);
    }
    // Subtle dark vignette at edges
    g.fillStyle = "rgba(18, 10, 6, 0.22)"; g.fillRect(0, 0, w, h);
    // Draw angled Rocket Catcher tower + arms + Starship centered cleanly
    var scale = 0.72;
    g.save();
    g.translate(Math.round(w / 2 - 96 * scale), Math.round(h / 2 - 96 * scale + 10));
    g.scale(scale, scale);
    g.imageSmoothingEnabled = false;
    g.drawImage(A.get("bldg_landing_pad"), 0, 0, 192, 192);
    var anim = rocketAnimState();
    // Always show Starship standing in preview when landed or in orbit preview
    var showShip = anim.visible || S.rocket.state === "orbit";
    var previewAnim = anim.visible ? anim : { visible: true, off: -16, flame: false, fade: 0.55 };
    var armsVal = b.arms == null ? 0 : b.arms;
    var closed = armsVal >= 0.45;
    if (!A.isFallback("catcher_tower_base")) {
      g.drawImage(A.get("catcher_tower_base"), 0, -64, 192, 256);
      g.drawImage(A.get(closed ? "catcher_arm_back_closed" : "catcher_arm_back_open"), 0, -64, 192, 256);
      if (showShip) drawStarshipWithFlame(g, 48, -42 + previewAnim.off, previewAnim);
      g.drawImage(A.get(closed ? "catcher_arm_front_closed" : "catcher_arm_front_open"), 0, -64, 192, 256);
      if (towerSparks > 0) {
        var sf = (Math.floor(performance.now() / 80) % 2) === 0 ? "fx_catch_sparks_01" : "fx_catch_sparks_02";
        if (!A.isFallback(sf)) g.drawImage(A.get(sf), 32, 0, 128, 64);
      }
    }
    g.restore();
  }
  function renderCatcherPanel() {
    var b = S.blds.filter(function (x) { return x.id === ui.selCatcher; })[0];
    if (!b) { closeCatcherPanel(); return; }
    var pwr = isPowered(b);
    $("cp-power").textContent = pwr ? ("● Powered · " + power.used + "/" + power.produced) : "● Unpowered";
    $("cp-power").className = pwr ? "ok" : "bad";
    var rk = S.rocket.state;
    var rkLabels = {
      landed: "Starship on pad", orbit: "Starship in orbit", approaching: "Starship descending",
      catch_hover: "Hovering for catch", catching: "Clamping in arms", launching: "Launching to orbit",
      launch_hold: "Launch ignition", away: "En route to Earth", landing: "Descending to pad"
    };
    $("cp-rocket").textContent = rkLabels[rk] || rk;
    var closed = (b.armsTarget != null ? b.armsTarget : (b.arms || 0)) >= 0.45;
    $("cp-arm-open").classList.toggle("on", !closed);
    $("cp-arm-closed").classList.toggle("on", closed);
    var launchBtn = $("cp-launch"), callBtn = $("cp-call");
    if (rk === "landed") {
      $("cp-status").textContent = "Starship is clamped on the pad. Ready for launch or Earth order dispatch.";
      launchBtn.disabled = !pwr;
      callBtn.disabled = true;
    } else if (rk === "orbit") {
      $("cp-status").textContent = "Starship is in Mars orbit. Open chopsticks and press CATCH to bring it down.";
      launchBtn.disabled = true;
      callBtn.disabled = !pwr;
    } else {
      $("cp-status").textContent = "Rocket maneuver in progress (" + rk.replace("_", " ") + ")…";
      launchBtn.disabled = true;
      callBtn.disabled = true;
    }
    renderCatcherPreview(b);
  }
  var capInsp = { id: null, btn: null, meter: null };
  function setTextIfChanged(el, txt) { if (el && el.textContent !== txt) el.textContent = txt; }
  function updateCapInspector(b) {
    var en = Math.max(0, Math.min(CAP_MAX, Number(b.energy) || 0));
    var whole = Math.floor(en);
    var pct = Math.round((en / CAP_MAX) * 100);
    var payout = whole * CAP_CREDIT_RATE;
    var pwrC = isPowered(b);
    var surplusC = Math.max(0, power.produced - power.used);
    var stLabel = !pwrC ? "● Unwired" : en >= CAP_MAX ? "● Full" : surplusC > 0 ? ("● Charging +" + (b.chargeRate || 0).toFixed(1) + "⚡/s") : "● No Surplus";
    var stCls = !pwrC ? "bad" : (en >= CAP_MAX || surplusC > 0) ? "ok" : "";
    var bs = $("insp-gen-cards").querySelectorAll(".insp-card b");
    if (bs[0]) { setTextIfChanged(bs[0], stLabel); if (bs[0].className !== stCls) bs[0].className = stCls; }
    if (bs[1]) { setTextIfChanged(bs[1], "+" + payout + "¢ Ready"); var c1 = payout > 0 ? "ok" : ""; if (bs[1].className !== c1) bs[1].className = c1; }
    var head = capInsp.meter.querySelector(".cap-meter-head b");
    setTextIfChanged(head, en.toFixed(1) + " / " + CAP_MAX + "⚡ (" + pct + "%)");
    var fill = capInsp.meter.querySelector(".cap-bar-fill");
    if (fill) {
      var w = pct + "%"; if (fill.style.width !== w) fill.style.width = w;
      fill.classList.toggle("full", en >= CAP_MAX);
    }
    var btn = capInsp.btn;
    setTextIfChanged(btn, whole >= 1 ? ("⚡ SELL ENERGY TO EARTH (+" + payout + "¢)") : "⚡ SELL ENERGY TO EARTH (CHARGE FIRST)");
    if (btn.disabled !== (whole < 1)) btn.disabled = whole < 1;
  }

  // ---------- Pass 5: Solo Pod 2×2 merge into a Habitat Dome ----------
  var SOLO_MERGE_COST = 40;
  // The locked Habitat Dome is 3×3, so the merged dome is anchored on the 2×2 pod square and extends
  // one tile east/south when free (otherwise west/north), needing one clear row and column beside the square.
  function soloSquareFor(b) {
    if (!b || b.type !== "solopod") return null;
    var pods = {};
    S.blds.forEach(function (x) { if (x.type === "solopod") pods[key(x.c, x.r)] = x; });
    var offs = [[0, 0], [-1, 0], [0, -1], [-1, -1]];
    for (var i = 0; i < offs.length; i++) {
      var c0 = b.c + offs[i][0], r0 = b.r + offs[i][1];
      var four = [pods[key(c0, r0)], pods[key(c0 + 1, r0)], pods[key(c0, r0 + 1)], pods[key(c0 + 1, r0 + 1)]];
      if (four.every(Boolean)) return { c0: c0, r0: r0, pods: four };
    }
    return null;
  }
  function mergeAnchorFor(sq) {
    var ids = {}; sq.pods.forEach(function (p) { ids[p.id] = true; });
    var cands = [[sq.c0, sq.r0], [sq.c0 - 1, sq.r0], [sq.c0, sq.r0 - 1], [sq.c0 - 1, sq.r0 - 1]];
    for (var i = 0; i < cands.length; i++) {
      var oc = cands[i][0], orr = cands[i][1];
      if (oc < 0 || orr < 0 || oc + 3 > MW || orr + 3 > MH) continue;
      var ok = true;
      for (var y = orr; y < orr + 3 && ok; y++) for (var x = oc; x < oc + 3; x++) {
        var o = bldAt(x, y);
        if ((o && !ids[o.id]) || onSetupRocket(x, y) || S.roads[key(x, y)]) { ok = false; break; }
      }
      if (ok) return { c: oc, r: orr };
    }
    return null;
  }
  function mergeInfo(b) {
    var sq = soloSquareFor(b);
    if (!sq) return { state: "nosquare" };
    var anchor = mergeAnchorFor(sq);
    if (!anchor) return { state: "blocked", sq: sq };
    if (S.credits < SOLO_MERGE_COST) return { state: "nocredits", sq: sq, anchor: anchor };
    return { state: "ready", sq: sq, anchor: anchor };
  }
  function mergeSoloPods(b) {
    var info = mergeInfo(b);
    if (info.state === "nosquare") { toast("Needs 4 Solo Pods in a 2×2 square."); return false; }
    if (info.state === "blocked") { toast("Habitat Dome is 3×3 — clear one row and column beside the 2×2 pods."); return false; }
    if (info.state === "nocredits") { toast("Need " + SOLO_MERGE_COST + " credits to merge."); return false; }
    var ids = {}; info.sq.pods.forEach(function (p) { ids[p.id] = true; });
    S.blds = S.blds.filter(function (x) { return !ids[x.id]; });
    S.credits -= SOLO_MERGE_COST;
    var hab = addBld(S, "habitat", info.anchor.c, info.anchor.r, "s");
    hab.merged = true;
    syncCrew(); computePower();
    toast("4 Solo Pods merged into a Habitat Dome! Colony morale boosted.");
    openInspector("habitat", hab); hud(); save();
    renderColonyPanel();
    return true;
  }
  function renderSoloMergeBlock(b, actions) {
    var info = mergeInfo(b);
    var box = document.createElement("div"); box.className = "sp-merge";
    var k = document.createElement("span"); k.className = "spm-k"; k.textContent = "MERGE · 2×2 SOLO PODS → HABITAT DOME";
    var note = document.createElement("p"); note.className = "spm-note";
    box.appendChild(k); box.appendChild(note);
    if (info.state === "nosquare") {
      note.textContent = "Place 4 Solo Pods in a 2×2 square to unlock the merge.";
    } else {
      var btn = document.createElement("button"); btn.type = "button"; btn.className = "go";
      btn.textContent = "Merge 4 Solo Pods → Habitat Dome (" + SOLO_MERGE_COST + "¢)";
      btn.addEventListener("click", function () { mergeSoloPods(b); });
      if (info.state === "blocked") {
        btn.disabled = true;
        note.className = "spm-note bad";
        note.textContent = "2×2 square ready, but the Habitat Dome is 3×3: clear one row and one column beside the pods.";
      } else if (info.state === "nocredits") {
        btn.disabled = true;
        note.className = "spm-note bad";
        note.textContent = "Need " + SOLO_MERGE_COST + " credits to merge.";
      } else {
        note.textContent = "Shared space & community: colonists move into the Habitat Dome and HAPPY / MORALE jump.";
      }
      box.appendChild(btn);
    }
    actions.appendChild(box);
  }

  function renderGenericInspector() {
    if (!ui.insp) return;
    var kind = ui.insp.kind;
    var b = kind === "setup_rocket" ? null : S.blds.filter(function (x) { return x.id === ui.insp.id; })[0];
    if (kind !== "setup_rocket" && !b) { closeInspector(); return; }
    var gcv = $("insp-gen-cv"), g = gcv.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.fillStyle = "#16110e"; g.fillRect(0, 0, gcv.width, gcv.height);
    for (var gy = 0; gy < gcv.height; gy += 32) for (var gx = 0; gx < gcv.width; gx += 32) {
      g.drawImage(A.tdGround(1 + (((gx / 32) * 5 + (gy / 32) * 9) % 4)), gx, gy, 32, 32);
    }
    var img = A.tdBuilding(tdBaseIdForType(kind, b), 2);
    if (img) {
      var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
      var sc = Math.min((gcv.width - 28) / iw, (gcv.height - 28) / ih);
      var dw = Math.round(iw * sc), dh = Math.round(ih * sc);
      g.drawImage(img, Math.round((gcv.width - dw) / 2), Math.round((gcv.height - dh) / 2), dw, dh);
    }
    $("insp-gen-cap").textContent = "ZOOM ×4 · TOP-DOWN DETAIL";
    var cards = $("insp-gen-cards"), actions = $("insp-gen-actions");
    // Pass 5 fix: the Capacitor Silo view refreshes every 250 ms while charging. Keep its DOM (and the
    // SELL ENERGY button) stable and update text/bars/disabled state in place, so a click is never lost
    // because the button was replaced between pointerdown and pointerup.
    if (kind === "capacitor" && b && capInsp.btn && capInsp.id === b.id && actions.contains(capInsp.btn) && cards.contains(capInsp.meter)) {
      updateCapInspector(b);
      return;
    }
    cards.innerHTML = ""; actions.innerHTML = "";
    cards.dataset.kind = kind;
    capInsp = { id: null, btn: null, meter: null };
    function addCard(k, val, cls) {
      var div = document.createElement("div"); div.className = "insp-card";
      div.innerHTML = '<span class="ic-k">' + k + '</span><b class="' + (cls || "") + '">' + val + '</b>';
      cards.appendChild(div);
    }
    function addBtn(label, cls, fn, disabled) {
      var btn = document.createElement("button"); btn.type = "button"; btn.className = cls;
      btn.textContent = label; btn.disabled = !!disabled; btn.addEventListener("click", fn);
      actions.appendChild(btn);
    }
    if (kind === "solar") {
      addCard("OUTPUT", "+10⚡ Power", "ok");
      if (!FIXED_ORIENTATION) addCard("FACING", b.dir.toUpperCase() + " · 3-tile radius");
      $("insp-gen-desc").textContent = "Generates 10 power and energizes a 3-tile radius plus any linked copper conduits.";
      if (!FIXED_ORIENTATION) addBtn("⟳ ROTATE", "go", function () { rotatePlaced(b); renderGenericInspector(); });
    } else if (kind === "habitat") {
      if (!FIXED_ORIENTATION) {
        addCard("DOOR FACING", b.dir.toUpperCase());
        addBtn("⟳ ROTATE", "go", function () { if (rotatePlaced(b)) renderGenericInspector(); });
      }
      var pwr = isPowered(b), rd = !!roadNextTo(b);
      addCard("POWER", pwr ? "● Powered (-2⚡)" : "● No Power", pwr ? "ok" : "bad");
      addCard("CAPACITY", activeCrew().length + " / " + beds() + " Colonists");
      addCard("ROAD", rd ? "Connected" : "No Road", rd ? "ok" : "bad");
      addCard("FOOD", S.food + " ❀ Stored");
      if (b.merged) addCard("ORIGIN", "Merged from 4 Solo Pods", "ok");
      $("insp-gen-desc").textContent = b.merged ? "Houses 4 colonists. Merged from 4 Solo Pods — shared space & community keep HAPPY high." : "Houses 4 colonists. Keep powered and stocked with Greenhouse food.";
    } else if (kind === "terrafab") {
      var pwr2 = isPowered(b), rd2 = !!roadNextTo(b);
      var stText = { working: "Making chips", nopower: "No power", noroad: "Needs road", nocrew: "Needs crew", hungry: "Crew hungry" }[b.state] || "Idle";
      addCard("STATUS", stText, b.state === "working" ? "ok" : "bad");
      addCard("POWER", pwr2 ? "● Powered (-4⚡)" : "● No Power", pwr2 ? "ok" : "bad");
      addCard("ROAD", rd2 ? "Connected" : "No Road", rd2 ? "ok" : "bad");
      addCard("CHIPS", S.chips + " ▣ Stock");
      $("insp-gen-desc").textContent = "Fabricates silicon chips for Earth orders. Requires 4 power, road access, and an active worker.";
    } else if (kind === "pad") {
      var pwr3 = isPowered(b), o = curOrder();
      addCard("POWER", pwr3 ? "● Powered (-1⚡)" : "● No Power", pwr3 ? "ok" : "bad");
      addCard("ORDER", Math.min(S.chips, o.chips) + "/" + o.chips + " chips");
      $("insp-gen-desc").textContent = "Earth's supply rocket lands here to collect chip orders and deliver colony credits.";
      addBtn("◎ EARTH MARKET", "tb", function () { setMarketOpen(true); });
      addBtn("SHIP ORDER", "go", shipOrder, !(S.rocket.state === "landed" && S.chips >= o.chips));
    } else if (kind === "capacitor") {
      var en = Math.max(0, Math.min(CAP_MAX, Number(b.energy) || 0));
      var whole = Math.floor(en);
      var pct = Math.round((en / CAP_MAX) * 100);
      var payout = whole * CAP_CREDIT_RATE;
      var pwrC = isPowered(b);
      var surplusC = Math.max(0, power.produced - power.used);
      var stLabel = !pwrC ? "● Unwired" : en >= CAP_MAX ? "● Full" : surplusC > 0 ? ("● Charging +" + (b.chargeRate || 0).toFixed(1) + "⚡/s") : "● No Surplus";
      var stCls = !pwrC ? "bad" : (en >= CAP_MAX || surplusC > 0) ? "ok" : "";
      addCard("STATUS", stLabel, stCls);
      addCard("EARTH VALUE", "+" + payout + "¢ Ready", payout > 0 ? "ok" : "");
      var meter = document.createElement("div");
      meter.className = "cap-meter";
      meter.innerHTML =
        '<div class="cap-meter-head"><span>STORED CHARGE</span><b>' + en.toFixed(1) + ' / ' + CAP_MAX + '⚡ (' + pct + '%)</b></div>' +
        '<div class="cap-bar"><div class="cap-bar-fill' + (en >= CAP_MAX ? ' full' : '') + '" style="width:' + pct + '%"></div></div>';
      cards.appendChild(meter);
      $("insp-gen-desc").textContent = "Charges from surplus Solar power on the grid (" + CAP_CREDIT_RATE + "¢ per ⚡). Transmit stored energy to Earth for colony credits.";
      addBtn(
        whole >= 1 ? ("⚡ SELL ENERGY TO EARTH (+" + payout + "¢)") : "⚡ SELL ENERGY TO EARTH (CHARGE FIRST)",
        "go insp-span2",
        function () { sellCapacitorEnergy(b); },
        whole < 1
      );
      capInsp = { id: b.id, btn: actions.querySelector("button"), meter: meter };
    } else if (kind === "solopod") {
      var spPwr = isPowered(b), spRd = !!roadNextTo(b);
      addCard("POWER", spPwr ? "● Powered (-1⚡)" : "● No Power", spPwr ? "ok" : "bad");
      addCard("CAPACITY", "1 Colonist · Solo");
      addCard("ROAD", spRd ? "Connected" : "No Road", spRd ? "ok" : "bad");
      addCard("COMFORT", "Cramped · lower HAPPY", "");
      $("insp-gen-desc").textContent = "Cheap 1×1 starter domicile for one colonist. Cramped solo living keeps HAPPY lower than a shared Habitat Dome. Four Solo Pods in a 2×2 square can merge into one Habitat Dome.";
      renderSoloMergeBlock(b, actions);
    } else if (kind === "setup_rocket") {
      var sr = S.setupRocket;
      addCard("STATUS", sr && sr.state === "landed" ? "Landed" : "Descending", "ok");
      addCard("PAYLOAD", "Starter Materials");
      $("insp-gen-desc").textContent = "Automated Setup Rocket that delivered your initial colony credits and landing zone beacon.";
    }
  }

  function advanceStep1() {
    if (!S || !S.step1 || !S.step1.active) return;
    var s1 = S.step1;
    if (s1.stage === "touchdown" && S.setupRocket && S.setupRocket.state === "landed") {
      s1.stage = "power";
    }
    if (s1.stage === "power" && S.blds.some(function (b) { return b.type === "solar"; })) {
      s1.stage = "catcher";
    }
    if (s1.stage === "catcher") {
      var c = catcherBld();
      if (c && isPowered(c)) s1.stage = "catch";
    }
    if (s1.stage === "catch" && s1.rocketCaught) {
      s1.stage = "done";
    }
    renderStep1Card();
  }

  // ---------- Step 19: Grok advisor calls for the New Colony opening (scripted text, no live AI) ----------
  var NC_CALLS = {
    power: { title: "Grok here. Your Setup Rocket landed!", text: "Drop starter power: pick <b>Solar</b> in the build console and place it near your Setup Rocket." },
    catcher: { title: "Solar's up. Nice work, boss.", text: "Next, build the <b>Rocket Catcher</b>. Pick it in the build console and place it in the cyan Solar glow." },
    conduit: { title: "Rocket Catcher assembled!", text: "It needs power first. Run a <b>Conduit</b> from your Solar to the Catcher." },
    catch: { title: "Rocket Catcher ready!", text: "The official colony rocket is on its way down now. Get ready to catch it with the chopsticks." },
    done: { title: "First rocket caught!", text: "Juno and Priya are on Mars. Click the Rocket Catcher to launch and catch Starship, or go to Free Build." }
  };
  var NC_BRIEFS = {
    pipe_dream: { title: "Builder Box: Mini Pipe Dream", text: "Tap tiles to rotate them until power flows from IN to OUT." },
    gear_snap: { title: "Builder Box: Gear Snap", text: "Turn the gears so they line up and snap together." },
    catch: { title: "Catch skill check", text: "Watch the moving needle. Hit <b>SPACE</b> or click when it is inside the glowing amber band to clamp the chopsticks." }
  };
  var ncShownKey = null, ncBriefActive = false;
  function ncTutorialOn() {
    return !!(S && S.step1 && S.step1.active && !ui.ncTutSkipped && !ui.titleOpen);
  }
  function ncBeatKey() {
    var s1 = S.step1;
    if (!s1 || !s1.active) return null;
    if (s1.stage === "power") return "power";
    if (s1.stage === "catcher") return catcherBld() ? "conduit" : "catcher";
    if (s1.stage === "catch") return "catch";
    if (s1.stage === "done" && !s1.bannerDismissed) return "done";
    return null;
  }
  function ncShow(call, brief) {
    $("grok-title").textContent = call.title;
    $("grok-text").innerHTML = call.text;
    $("grok").hidden = false; $("grok-chip").hidden = true;
    $("grok").classList.toggle("brief", !!brief);
    ncBriefActive = !!brief;
    placeNcCall();
  }
  function ncSyncBeat(force) {
    if (!S || !S.step1) return;
    $("app").classList.toggle("nc-opening", !!S.step1.active);
    if (!ncTutorialOn()) {
      if (S.step1.active) { $("grok").hidden = true; $("grok-chip").hidden = true; }
      return;
    }
    var k = ncBeatKey();
    if (ncBriefActive && (BB.active || SC.active) && !force) return;
    if (k !== ncShownKey || force) {
      ncShownKey = k;
      if (k) ncShow(NC_CALLS[k], false);
      else { $("grok").hidden = true; $("grok-chip").hidden = true; ncBriefActive = false; }
    }
  }
  function ncBrief(id) {
    if (!ncTutorialOn() || !NC_BRIEFS[id]) return;
    ncShow(NC_BRIEFS[id], true);
  }
  function ncBriefEnd() {
    if (!ncBriefActive) return;
    ncBriefActive = false;
    ncShownKey = null;
    ncSyncBeat(true);
  }
  // Keep the card clear of the build console, Builder Box and skill check, including small Deck Host windows.
  // Tries the top-right spot under the mission strip first, then other corners and the gaps beside an open
  // Builder Box or skill check, narrowing the card only if nothing fits at full width.
  var ncPlaceSig = "";
  function placeNcCall() {
    var card = $("grok");
    if (!S || !S.step1 || !S.step1.active || card.hidden) { ncPlaceSig = ""; return; }
    var stage = ($("map-pane") || $("stage")).getBoundingClientRect();
    var small = stage.width <= 820 || stage.height <= 560;
    var fullW = small ? 340 : (stage.width < 1000 ? 400 : 448);
    var avoid = [];
    ["builderbox", "skillcheck", "tools", "orders", "catcher-panel", "gh"].forEach(function (id) {
      var el = $(id); if (el && !el.hidden) { var q = el.getBoundingClientRect(); if (q.width && q.height) avoid.push(q); }
    });
    var strip = $("step1-card");
    var top0 = 10;
    if (strip && !strip.hidden) top0 = Math.max(top0, strip.getBoundingClientRect().bottom - stage.top + 8);
    var toolsTop = stage.height;
    var tools = $("tools");
    if (tools && !tools.hidden) toolsTop = tools.getBoundingClientRect().top - stage.top;
    function hits(a, b2) { return a.left < b2.right + 6 && a.right > b2.left - 6 && a.top < b2.bottom + 6 && a.bottom > b2.top - 6; }
    function put(side, x, y) {
      card.style.top = Math.round(y) + "px"; card.style.bottom = "auto";
      if (side === "right") { card.style.right = x + "px"; card.style.left = "auto"; }
      else { card.style.left = x + "px"; card.style.right = "auto"; }
    }
    var widths = [fullW, 230, 200];
    for (var wi = 0; wi < widths.length; wi++) {
      var w = Math.min(widths[wi], stage.width - 24);
      card.style.width = w + "px";
      var h = card.getBoundingClientRect().height;
      var xs = [["right", 12], ["left", 12]];
      avoid.forEach(function (q) {
        xs.push(["left", Math.round(q.right - stage.left + 8)]);
        xs.push(["left", Math.round(q.left - stage.left - 8 - w)]);
      });
      var ys = [top0];
      avoid.forEach(function (q) { ys.push(Math.round(q.top - stage.top)); ys.push(Math.round(q.bottom - stage.top - h)); });
      ys.push(Math.round(toolsTop - h - 8));
      for (var yi = 0; yi < ys.length; yi++) {
        var y = ys[yi];
        if (y < top0 - 0.5 || y + h > stage.height - 4) continue;
        for (var xi = 0; xi < xs.length; xi++) {
          var x = xs[xi][1];
          if (x < 4 || x + w > stage.width - 4) continue;
          put(xs[xi][0], x, y);
          var cr = card.getBoundingClientRect();
          if (!avoid.some(function (q) { return hits(cr, q); })) return;
        }
      }
    }
    // Nothing fits beside or around it: keep the card top-right but lift it above everything in z-order is not wanted,
    // so shrink it into the strip row's free right side is impossible; fall back to top-right under the strip.
    card.style.width = fullW + "px";
    put("right", 12, top0);
  }
  setInterval(function () { if (S && S.step1 && S.step1.active && !$("grok").hidden) placeNcCall(); }, 300);

  function renderStep1Card() {
    var card = $("step1-card");
    if (!S || !S.step1 || !S.step1.active || S.step1.bannerDismissed || ui.titleOpen) {
      card.hidden = true;
      document.querySelectorAll("#tools .tool").forEach(function (el) { el.classList.remove("step1-pulse"); });
      if ($("b-build")) $("b-build").classList.remove("step1-pulse");
      ncSyncBeat(false);
      return;
    }
    card.hidden = false;
    var s1 = S.step1;
    var order = ["touchdown", "power", "catcher", "catch", "done"];
    var idx = order.indexOf(s1.stage);
    var dots = "";
    for (var i = 0; i < 4; i++) {
      var cls = i < idx ? "done" : i === idx ? "now" : "";
      dots += '<span class="s1-dot ' + cls + '">' + (i < idx ? "✓" : (i + 1)) + "</span>";
    }
    $("s1-steps").innerHTML = dots;

    var actions = $("s1-actions"), btn = $("s1-btn"), btn2 = $("s1-btn2");
    actions.hidden = true;
    btn2.hidden = true;
    var pulseTool = null;

    if (s1.stage === "touchdown") {
      $("s1-title").textContent = "1. Setup Rocket Touchdown";
      $("s1-desc").textContent = "Your automated Setup Rocket is landing on blank Mars with starter materials.";
    } else if (s1.stage === "power") {
      $("s1-title").textContent = "2. Drop Starter Power";
      $("s1-desc").textContent = "Pick Solar in the build console, place it near your Setup Rocket, and solve the quick Builder Box.";
      pulseTool = "solar";
    } else if (s1.stage === "catcher") {
      var c = catcherBld();
      if (!c) {
        $("s1-title").textContent = "3. Assemble the Rocket Catcher";
        $("s1-desc").textContent = "Pick Rocket Catcher, place it in the cyan Solar glow, and complete the Builder Box puzzle.";
        pulseTool = "catcher";
      } else {
        $("s1-title").textContent = "3. Power the Rocket Catcher";
        $("s1-desc").textContent = "Your Rocket Catcher is built, but needs power! Run a Conduit from Solar to the pad.";
        pulseTool = "conduit";
      }
    } else if (s1.stage === "catch") {
      $("s1-title").textContent = "4. Catch the First Colony Rocket";
      if (S.rocket.state === "approaching" || S.rocket.state === "catch_hover") {
        $("s1-desc").textContent = "Chopsticks wide open! Hit SPACE or Click inside the glowing zone to clamp & catch.";
      } else if (S.rocket.state === "catching") {
        $("s1-desc").textContent = "Chopsticks clamped! Securing Starship onto the pad…";
      } else {
        $("s1-desc").textContent = "Rocket Catcher is powered and armed. Call down Mars's first official colony rocket!";
        actions.hidden = false;
        btn.textContent = "Call Colony Rocket";
        btn.onclick = callColonyRocket;
      }
    } else if (s1.stage === "done") {
      $("s1-title").textContent = "Colony Established! First Rocket Caught";
      $("s1-desc").textContent = "Juno Park & Priya Vance have landed. Click the Rocket Catcher anytime to launch & catch Starship!";
      actions.hidden = false;
      if (S.rocket.state === "landed") {
        btn.textContent = "Launch Rocket";
        btn.onclick = function () { launchColonyRocket(); };
        btn2.hidden = false;
        btn2.textContent = "Free Build";
        btn2.onclick = function () { S.step1.bannerDismissed = true; renderStep1Card(); save(); };
      } else {
        btn.textContent = "Continue to Free Build";
        btn.onclick = function () { S.step1.bannerDismissed = true; renderStep1Card(); save(); };
      }
    }

    document.querySelectorAll("#tools .tool").forEach(function (el) {
      el.classList.toggle("step1-pulse", !!pulseTool && el.dataset.tool === pulseTool);
    });
    if ($("b-build")) $("b-build").classList.toggle("step1-pulse", !!pulseTool && !buildOpen);
    // thin strip: full step instructions stay available as a hover tooltip
    card.title = $("s1-tag").textContent + " · " + $("s1-title").textContent + " — " + $("s1-desc").textContent;
    ncSyncBeat(false);
  }

  // ---------- simulation ----------
  var lastTs = 0;
  function workers() { return activeCrew().length; }
  function tick(dt, realDt) {
    tickTf(realDt || dt || 16);
    if (towerSparks > 0) towerSparks = Math.max(0, towerSparks - realDt);
    if (catchFlash > 0) catchFlash = Math.max(0, catchFlash - realDt);
    if (S.paused || ui.titleOpen) return;
    dt *= S.speed * SPEED_MULT;
    S.t += dt; S.solT += dt;
    if (S.solT >= SOL_MS) { S.solT -= SOL_MS; S.sol++; stepMarketSol(); }

    // Setup Rocket descent
    if (S.setupRocket && S.setupRocket.state === "descending") {
      S.setupRocket.k += dt / 1800;
      if (S.setupRocket.k >= 1) {
        S.setupRocket.k = 1;
        S.setupRocket.state = "landed";
        S.setupRocket.unpacked = true;
        toast("Setup Rocket landed! Starter kit ready.");
        advanceStep1();
        save();
      }
    }

    // food
    var crew = activeCrew().length;
    if (crew) { S.eatT += dt; while (S.eatT >= EAT_MS) { S.eatT -= EAT_MS; S.food = Math.max(0, S.food - crew); } }
    var fed = S.food > 0;
    S.blds.forEach(function (b) {
      if (b.type === "greenhouse" && isPowered(b)) {
        b.slots.forEach(function (s) { if (s && s.stage < 4) { s.t += s.hybrid ? dt * 1.6 : dt; if (s.t >= GROW_MS) { s.t -= GROW_MS; s.stage++; if (s.stage >= 4) s.t = 0; } } });
      }
      if (b.type === "terrafab") {
        var road = !!roadNextTo(b);
        b.state = !isPowered(b) ? "nopower" : !road ? "noroad" : !workers() ? "nocrew" : !fed ? "hungry" : "working";
        if (b.state === "working") { var rMult = 1 + (S.rovers ? S.rovers.length * 0.20 : 0); b.prog += dt * rMult; if (b.prog >= CHIP_MS) { b.prog -= CHIP_MS; var pGrade = (S.upgrades && S.upgrades.optics && Math.random() < 0.35) ? "etched" : "basic"; addChips(pGrade, 1); stats.chipsMade++; if ($("orders") && !$("orders").hidden) renderOrders(); } }
      }
    });

    // Pass 3: Capacitor Silos charge from surplus Solar energy on powered grids
    var surplus = Math.max(0, power.produced - power.used);
    var chargingCaps = [];
    S.blds.forEach(function (b) {
      if (b.type !== "capacitor") return;
      if (b.energy == null || isNaN(b.energy)) b.energy = 0;
      if (!isPowered(b)) { b.chargeRate = 0; b.capState = "unwired"; }
      else if (b.energy >= CAP_MAX) { b.energy = CAP_MAX; b.chargeRate = 0; b.capState = "full"; }
      else if (surplus <= 0) { b.chargeRate = 0; b.capState = "nosurplus"; }
      else { chargingCaps.push(b); }
    });
    if (chargingCaps.length > 0 && surplus > 0) {
      var capMult = 1 + (S.rovers ? S.rovers.length * 0.15 : 0);
      var perSiloRate = ((surplus * 0.25) * capMult) / chargingCaps.length;
      chargingCaps.forEach(function (b) {
        b.chargeRate = perSiloRate;
        b.capState = "charging";
        b.energy = Math.min(CAP_MAX, b.energy + perSiloRate * (dt / 1000));
        if (b.energy >= CAP_MAX) { b.energy = CAP_MAX; b.chargeRate = 0; b.capState = "full"; }
      });
    }

    // smooth chopstick arm articulation on every Rocket Catcher
    S.blds.forEach(function (b) {
      if (b.type === "catcher") {
        if (b.arms == null) b.arms = 0;
        if (b.armsTarget == null) b.armsTarget = (S.rocket.state === "landed" || S.rocket.state === "catching") ? 1 : 0;
        var diff = b.armsTarget - b.arms;
        if (Math.abs(diff) > 0.005) {
          var step = Math.min(Math.abs(diff), (realDt / 1000) * 3.8);
          b.arms += Math.sign(diff) * step;
        } else {
          b.arms = b.armsTarget;
        }
      }
    });

    // rocket animation (Earth orders + Step 1.5 Official Colony Starship catch & launch)
    var rk = S.rocket;
    if (rk.state === "launching") {
      rk.k += dt / 2200;
      if (rk.k >= 1) {
        rk.k = 0;
        if (S.pendingReward > 0) { rk.state = "away"; finishOrder(); }
        else { rk.state = "orbit"; toast("Starship reached Mars orbit! Click Catcher to call it back down."); renderStep1Card(); }
        if (ui.selCatcher) renderCatcherPanel();
      }
    }
    else if (rk.state === "away") { rk.k += dt / 2500; if (rk.k >= 1) { rk.state = "landing"; rk.k = 0; } }
    else if (rk.state === "landing") { rk.k += dt / 2200; if (rk.k >= 1) { rk.state = "landed"; rk.k = 0; } }
    else if (rk.state === "approaching") {
      rk.k += dt / 1900;
      if (rk.k >= 0.62) {
        rk.k = 0.62;
        rk.state = "catch_hover";
        var cb = catcherBld();
        if (cb && !SC.active) startSkillCheck("catch", cb.id);
        renderStep1Card();
      }
    } else if (rk.state === "catching") {
      rk.k += dt / 1100;
      if (rk.k >= 1) {
        rk.k = 0;
        rk.state = "landed";
        if (S.step1 && !S.step1.rocketCaught) {
          S.step1.rocketCaught = true;
          S.step1.stage = "done";
          var cpad = catcherBld();
          if (cpad) {
            S.crew[0].c = cpad.c + 1; S.crew[0].r = cpad.r + 3; S.crew[0].x = (cpad.c + 1) * T + 22; S.crew[0].y = (cpad.r + 3) * T + 26;
            S.crew[1].c = cpad.c + 2; S.crew[1].r = cpad.r + 3; S.crew[1].x = (cpad.c + 2) * T + 34; S.crew[1].y = (cpad.r + 3) * T + 26;
          }
          syncCrew();
          advanceStep1();
          toast("First Colony Rocket caught! Welcome to Mars.");
          save(); hud();
        }
      }
    }
    tickSupplyRockets(dt);
    tickRovers(dt);
    tickCrew(dt);
  }

  // ---------- tutorial (Sample Colony only) ----------
  var TUT = [
    { id: "hello", title: "Hey boss, welcome back to Mars.", text: "I'm Grok, your colony advisor. This Sample Colony diorama already has roads, power and a habitat ready to explore.", done: function () { return stats.roadsBuilt > 0; } },
    { id: "roads", title: "Pave some roads", text: "Pick <b>Road</b> and drag across open ground. Roads join up by themselves at corners and crossings.", done: function () { return stats.roadsBuilt >= 3; } },
    { id: "green", title: "A greenhouse for Juno", text: "Place a <b>Greenhouse</b> directly next to a road.", done: function () { return S.blds.some(function (b) { return b.type === "greenhouse"; }); } },
    { id: "free", title: "The colony is yours", text: "Etch <b>Precision chips</b> at TerraFab, ride rising prices in the <b>Earth Market</b>, and order seeds, prefabs and rovers by supply rocket.", done: function () { return false; } }
  ];
  function tutStep() { while (S.tut < TUT.length - 1 && TUT[S.tut].done()) S.tut++; return TUT[S.tut]; }
  var tutShown = -1, tutTimer = 0;
  function tickTutorial(dt) {
    if (ui.titleOpen || ui.tutSkipped || (S.step1 && S.step1.active)) { $("goal").hidden = true; return; }
    var st = tutStep();
    if (tutShown !== S.tut) { tutTimer += dt; if (tutTimer > 600) { tutShown = S.tut; tutTimer = 0; showGrok(st); } }
    renderGoal(st);
  }
  function showGrok(st) {
    $("grok-title").textContent = st.title; $("grok-text").innerHTML = st.text;
    $("grok").hidden = false; $("grok-chip").hidden = true;
  }

  // ---------- orders ----------
  function curOrder() { var o = ORDERS[Math.min(S.orderIdx, ORDERS.length - 1)]; var extra = Math.max(0, S.orderIdx - ORDERS.length + 1); return { title: o.title, text: o.text.replace("{n}", o.chips + extra * 3), chips: o.chips + extra * 3, reward: o.reward + extra * 60 }; }
  function padBld() { return S.blds.filter(function (b) { return b.type === "catcher" || b.type === "pad"; })[0]; }
  function shipOrder() {
    var o = curOrder();
    if (S.rocket.state !== "landed") return toast("The rocket is away.");
    if (!padBld()) return toast("Build a Rocket Catcher or Landing Pad first.");
    if (S.chips < o.chips) return toast("Need " + (o.chips - S.chips) + " more chips.");
    var pb = padBld();
    if (!consumeChipsLowestFirst(o.chips)) return toast("Need " + (o.chips - S.chips) + " more chips.");
    S.pendingReward = o.reward;
    if (pb && pb.type === "catcher") {
      $("orders").hidden = true;
      launchColonyRocket(pb);
    } else {
      S.rocket.state = "launching"; S.rocket.k = 0;
    }
    renderOrders(); save();
  }
  function finishOrder() {
    var reward = S.pendingReward || 0; S.credits += reward; S.orderIdx++; S.orderDone++; stats.shipped++; S.pendingReward = 0;
    toast("Order delivered! +" + reward + " credits.");
    renderOrders(); save();
  }

  // ---------- placement ----------
  function canPlace(type, c, r, dir) {
    if (FIXED_ORIENTATION) dir = "s";
    var f = footprint(type, dir);
    if (c < 0 || r < 0 || c + f[0] > MW || r + f[1] > MH) return { ok: false, why: "Outside the map" };
    for (var y = r; y < r + f[1]; y++) for (var x = c; x < c + f[0]; x++) {
      var b = bldAt(x, y);
      if (onSetupRocket(x, y) && type !== "conduit") return { ok: false, why: "Setup Rocket landing zone" };
      if (type === "road") { if (b) return { ok: false, why: "Blocked" }; if (S.roads[key(x, y)]) return { ok: false, why: "Road already here" }; }
      else if (type === "paved") { if (b) return { ok: false, why: "Blocked" }; if (S.roads[key(x, y)] === 2) return { ok: false, why: "Paved road already here" }; }
      else if (type === "conduit") { if (b && b.type !== "solar") return { ok: false, why: "Blocked" }; if (S.conduits[key(x, y)]) return { ok: false, why: "Conduit already here" }; }
      else { if (b) return { ok: false, why: "Blocked" }; if (S.roads[key(x, y)]) return { ok: false, why: "On a road" }; }
    }
    if (type === "paved" && S.roads[key(c, r)] === 1) { return S.credits < UPGRADE_COST ? { ok: false, why: "Need " + UPGRADE_COST + " credits" } : { ok: true, upgrade: true }; }
    var effCost = effectiveBuildCost(type);
    if (S.credits < effCost) return { ok: false, why: "Need " + effCost + " credits" };
    return { ok: true };
  }
  function placeImmediate(type, c, r, dir, quiet) {
    var chk = canPlace(type, c, r, dir);
    if (!chk.ok) { if (!quiet) toast(chk.why); return false; }
    var usedPrefab = isBuildingTool(type) && S.supplies && S.supplies.prefabs > 0;
    var paidCost = effectiveBuildCost(type);
    S.credits -= paidCost;
    if (usedPrefab) S.supplies.prefabs--;
    if (type === "road") { S.roads[key(c, r)] = 1; stats.roadsBuilt++; }
    else if (type === "paved") {
      if (chk.upgrade) { S.credits += B.paved.cost - UPGRADE_COST; stats.upgraded = (stats.upgraded || 0) + 1; }
      S.roads[key(c, r)] = 2; stats.roadsBuilt++;
    }
    else if (type === "conduit") { S.conduits[key(c, r)] = 1; stats.conduits++; }
    else {
      var b = addBld(S, type, c, r, dir);
      if (type === "habitat" || type === "solopod") syncCrew();   // beds add housing only; nobody moves in from placing a bed
      if (type === "catcher") {
        if (S.step1 && S.step1.active) S.step1.catcherId = b.id;
        ui.tool = null;
        toast("Rocket Catcher assembled & armed!");
      } else {
        toast(B[type].name + " deployed!" + (usedPrefab ? " (Prefab −35%)" : ""));
      }
    }
    computePower(); advanceStep1(); save(); hud();
    return true;
  }
  function place(type, c, r, dir, quiet, opts) {
    if (isBuildingTool(type) && !(opts && opts.instant)) {
      var opened = openBuilderBox(type, c, r, dir, opts);
      if (opened) dropBuildingTool(type);
      return opened;
    }
    var done = placeImmediate(type, c, r, dir, quiet);
    if (done) dropBuildingTool(type);
    return done;
  }
  // Playtest fix 4: what the bulldozer removes on the exact tile (c, r) under the cursor.
  //   Inside a building footprint -> that building; otherwise a conduit on that tile, else a road on that tile.
  //   Never a neighbouring building whose footprint does not contain (c, r).
  function demolishTarget(c, r) {
    if (!inMap(c, r)) return null;
    var b = bldAt(c, r);
    if (b) { var f = bldFootprint(b); return { kind: "building", b: b, c: b.c, r: b.r, w: f[0], h: f[1] }; }
    if (S.roads[key(c, r)]) return { kind: "road", c: c, r: r, w: 1, h: 1 };
    if (S.conduits[key(c, r)]) return { kind: "conduit", c: c, r: r, w: 1, h: 1 };
    return null;
  }
  function demolish(c, r) {
    var t = demolishTarget(c, r);
    if (!t) return;
    var b = t.kind === "building" ? t.b : null;
    if (b) {
      if ((b.type === "pad" || b.type === "catcher") && S.blds.filter(function (x) { return x.type === "pad" || x.type === "catcher"; }).length === 1 && S.rocket.state === "landed") {
        return toast("The colony needs its landing pad.");
      }
      S.blds = S.blds.filter(function (x) { return x !== b; });
      S.credits += Math.floor(B[b.type].cost / 2);
      if (ui.selGh === b.id) closeGh();
      if (ui.insp && ui.insp.id === b.id) closeInspector();
      syncCrew();
    } else if (t.kind === "conduit") { delete S.conduits[key(c, r)]; S.credits += 2; }
    else if (t.kind === "road") { delete S.roads[key(c, r)]; S.credits += 1; }
    computePower(); advanceStep1(); save(); hud();
  }

  // ---------- greenhouse panel (docked inspector) ----------
  // Playtest fix 1: the Greenhouse has 5 beds, one per planter box in the Living Greenhouse art
  //   (slot/bed 0 top-left, 1 bottom-left, 2 top-center, 3 top-right, 4 bottom-right).
  // Older saves had 6 slots where slots 2 & 3 shared the centre-top bed: merge them into slot 2
  //   (keep the more grown one), old slot 4 -> 3, old slot 5 -> 4. Planted state is kept.
  function ghBetterSlot(a, b) {
    if (!a) return b || null;
    if (!b) return a;
    if ((b.stage || 0) !== (a.stage || 0)) return (b.stage || 0) > (a.stage || 0) ? b : a;
    return (b.t || 0) > (a.t || 0) ? b : a;
  }
  function normalizeGhSlots(b) {
    if (!b || b.type !== "greenhouse") return;
    var s = Array.isArray(b.slots) ? b.slots : [];
    if (s.length === 5) return;
    var out;
    if (s.length === 6) out = [s[0] || null, s[1] || null, ghBetterSlot(s[2], s[3]), s[4] || null, s[5] || null];
    else { out = [null, null, null, null, null]; for (var i = 0; i < Math.min(5, s.length); i++) out[i] = s[i] || null; }
    b.slots = out;
  }
  function openGh(b) { openInspector("greenhouse", b); }
  function closeGh() { if (ui.insp && ui.insp.kind === "greenhouse") closeInspector(); else ui.selGh = null; }
  function ghBld() { return S.blds.filter(function (b) { return b.id === ui.selGh; })[0]; }
  function plant(b, i) { if (!b.slots[i]) { var hyb = !!(S.supplies && S.supplies.seeds > 0); if (hyb) S.supplies.seeds--; b.slots[i] = { stage: 1, t: 0, hybrid: hyb }; stats.planted++; save(); if ($("orders") && !$("orders").hidden) renderOrders(); } }
  function tendSlot(b, i) {
    var s = b.slots[i];
    if (!s || s.stage >= 4) return false;
    s.t = (s.t || 0) + GROW_MS * 0.45;
    if (s.t >= GROW_MS) { s.t -= GROW_MS; s.stage = Math.min(4, s.stage + 1); }
    return true;
  }
  function harvest(b, i) { var s = b.slots[i]; if (s && s.stage >= 4) { var y = s.hybrid ? 6 : 3; b.slots[i] = null; S.food += y; stats.harvested++; toast("+" + y + " food" + (s.hybrid ? " (Hybrid)" : "")); save(); hud(); } }
  function repairGh(b) {
    var hp = b.hp == null ? 100 : b.hp;
    if (hp >= 100) return;
    if (S.credits < 15) return toast("Need 15¢ to repair greenhouse.");
    S.credits -= 15; b.hp = 100; toast("Greenhouse glass & seals repaired!"); save(); hud(); renderGh();
  }
  function renderGhPreview() {
    var gcv = $("insp-gh-cv"); if (!gcv) return;
    var g = gcv.getContext("2d"); g.imageSmoothingEnabled = false;
    g.fillStyle = "#121814"; g.fillRect(0, 0, gcv.width, gcv.height);
    // Pass 2 polish: live layered Greenhouse (empty base + per-bed crop overlays from this Greenhouse's planter slots).
    var b = ghBld();
    var img = A.tdBuilding(tdBaseIdForType("greenhouse", b), 1);
    if (!img) return;
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    var sc = Math.min(gcv.width / iw, gcv.height / ih);
    var dw = Math.round(iw * sc), dh = Math.round(ih * sc);
    var dx = Math.round((gcv.width - dw) / 2), dy = Math.round((gcv.height - dh) / 2);
    g.drawImage(img, dx, dy, dw, dh);
    if (b && b.slots) {
      var fp = baseFootprint("greenhouse");   // panel shows the unrotated sprite
      g.save();
      g.translate(dx, dy); g.scale(dw / (fp[0] * T), dh / (fp[1] * T)); g.translate(-b.c * T, -b.r * T);
      drawGreenhouseCrops(g, b, 1, null, true);
      g.restore();
      g.imageSmoothingEnabled = false;
    }
  }
  function renderGh() {
    var b = ghBld(); if (!b) { closeGh(); return; }
    if (b.hp == null) b.hp = 100;
    normalizeGhSlots(b);
    renderGhPreview();
    var pwr = isPowered(b);
    $("gh-power").textContent = pwr ? "● Powered · -2⚡" : "● No Power";
    $("gh-power").className = pwr ? "ok" : "bad";
    $("gh-food-stat").textContent = S.food + " ❀";
    var sCnt = (S.supplies && S.supplies.seeds) || 0;
    $("gh-growth-note").textContent = (pwr ? "Growing (9s/stage)" : "Paused — needs power") + (sCnt > 0 ? (" · " + sCnt + " Hybrid seeds") : "");
    var box = $("gh-slots"); box.innerHTML = "";
    b.slots.forEach(function (s, i) {
      var btn = document.createElement("button"); btn.type = "button"; btn.className = "slot" + (s ? (s.stage >= 4 ? " ripe" : "") : " empty");
      btn.dataset.slot = i;
      btn.setAttribute("data-tip", "Bed " + (i + 1) + (s && s.hybrid ? " · Hybrid (+6 food, 1.6× speed)" : ""));
      var cv = document.createElement("canvas"); cv.width = 64; cv.height = 64; var g = cv.getContext("2d"); g.imageSmoothingEnabled = false;
      g.fillStyle = "#2b1d12"; g.fillRect(0, 0, 64, 64);
      if (s) g.drawImage(A.get("crop_stage_" + s.stage), 0, 0);
      btn.appendChild(cv);
      var lab = document.createElement("span");
      lab.textContent = !s ? ((S.supplies && S.supplies.seeds > 0) ? "Plant ✦" : "Plant") : s.stage >= 4 ? (s.hybrid ? "Harvest +6" : "Harvest") : ((s.hybrid ? "✦ " : "") + "Stage " + s.stage + "/4");
      btn.appendChild(lab);
      btn.addEventListener("click", function () {
        if (!s) plant(b, i);
        else if (s.stage >= 4) harvest(b, i);
        else { tendSlot(b, i); toast("Tended bed #" + (i + 1)); save(); }
        renderGh();
      });
      box.appendChild(btn);
    });
    // Hull & glass integrity / damage-repair section
    var hp = Math.max(0, Math.min(100, Math.round(b.hp)));
    $("gh-hp-val").textContent = hp + "%";
    var fill = $("gh-hp-fill");
    fill.style.width = hp + "%";
    fill.className = hp < 45 ? "crit" : hp < 85 ? "warn" : "";
    $("gh-hp-status").textContent = hp >= 100 ? "100% Intact · Seals nominal" : ("Damaged (" + hp + "%) · Repair recommended");
    $("gh-repair").hidden = hp >= 100;
  }

  // ---------- Pass 4: Living TerraFab Chip-Lasering Mini-Game (docked inspector) ----------
  var TF_STEPS = 8;                // 45 deg crisp discrete steps (0 = aligned to top UV emitter)
  var TF_DIRS = [1, -1, 1];        // Outer CW (+1), Middle CCW (-1), Inner CW (+1)
  var TF_STEP_RAD = (Math.PI * 2) / TF_STEPS;
  var TF_ETCH_MS = 1050;

  function tfBld() { return S && S.blds ? S.blds.filter(function (b) { return b.id === ui.selTf && b.type === "terrafab"; })[0] : null; }

  function calcWaferMinClicks(rings) {
    var total = 0;
    for (var i = 0; i < 3; i++) {
      var r = ((rings[i] % TF_STEPS) + TF_STEPS) % TF_STEPS;
      if (r === 0) continue;
      total += TF_DIRS[i] === 1 ? (TF_STEPS - r) : r;
    }
    return total;
  }
  function waferGradeForecast(w) {
    var rem = calcWaferMinClicks(w.rings);
    var projectedTotal = (w.clicks || 0) + rem;
    var minC = w.minClicks != null ? w.minClicks : projectedTotal;
    var overshoot = Math.max(0, projectedTotal - minC);
    var tol = (S && S.upgrades && S.upgrades.optics) ? TF_STEPS : 0;
    var grade = overshoot <= tol ? "precision" : overshoot <= tol + TF_STEPS ? "etched" : "basic";
    return { grade: grade, overshoot: overshoot, tol: tol };
  }
  function scrambleTfWafer(w) {
    // Guarantee at least 2 rings start misaligned (never all 0)
    var r0 = 1 + Math.floor(Math.random() * (TF_STEPS - 1));
    var r1 = 1 + Math.floor(Math.random() * (TF_STEPS - 1));
    var r2 = Math.floor(Math.random() * TF_STEPS);
    if (r2 === 0 && Math.random() < 0.7) r2 = 1 + Math.floor(Math.random() * (TF_STEPS - 1));
    w.rings = [r0, r1, r2];
    w.vis = [r0 * TF_STEP_RAD, r1 * TF_STEP_RAD, r2 * TF_STEP_RAD];
    w.minClicks = calcWaferMinClicks(w.rings);
    w.clicks = 0;
    w.etching = false;
    w.etchT = 0;
  }

  function ensureTfWafer(b) {
    if (!b) return null;
    if (!b.wafer || !Array.isArray(b.wafer.rings) || b.wafer.rings.length !== 3) {
      b.wafer = { rings: [2, 5, 3], vis: [2 * TF_STEP_RAD, 5 * TF_STEP_RAD, 3 * TF_STEP_RAD], etching: false, etchT: 0 };
      scrambleTfWafer(b.wafer);
    }
    return b.wafer;
  }

  function fireTfLaser(b) {
    if (!isPowered(b)) { renderTf(); return; }   // power fix: no UV laser / chip mint while unpowered
    var w = ensureTfWafer(b);
    w.etching = true;
    w.etchT = 0;
    var minC = w.minClicks != null ? w.minClicks : (w.clicks || 1);
    var overshoot = Math.max(0, (w.clicks || 0) - minC);
    var tol = (S.upgrades && S.upgrades.optics) ? TF_STEPS : 0;
    var grade = overshoot <= tol ? "precision" : overshoot <= tol + TF_STEPS ? "etched" : "basic";
    w.lastGrade = grade;
    addChips(grade, 1);
    stats.chipsMade++;
    var bonusTxt = "";
    if (grade === "precision" && S.upgrades && S.upgrades.optics) {
      addChips("basic", 1);
      stats.chipsMade++;
      bonusTxt = " +1 Basic (Optics)";
    }
    b.lasered = (b.lasered || 0) + 1;
    hud();
    save();
    var gMeta = MARKET_GRADES[grade];
    toast(gMeta.name.toUpperCase() + " ETCH COMPLETE · +1 " + gMeta.sym + " " + gMeta.name + " chip" + bonusTxt);
    renderTf();
    if ($("orders") && !$("orders").hidden) renderOrders();
  }

  function rotateTfDial(ringIdx) {
    var b = tfBld();
    if (!b) return false;
    var w = ensureTfWafer(b);
    if (!isPowered(b)) { renderTf(); return false; }   // power fix: dials locked while unpowered
    if (w.etching) return false;
    if (ringIdx < 0 || ringIdx > 2) return false;
    var dir = TF_DIRS[ringIdx];
    if (w.minClicks == null) w.minClicks = calcWaferMinClicks(w.rings);
    w.clicks = (w.clicks || 0) + 1;
    w.rings[ringIdx] = (w.rings[ringIdx] + dir + TF_STEPS) % TF_STEPS;
    if (w.rings[0] === 0 && w.rings[1] === 0 && w.rings[2] === 0) {
      fireTfLaser(b);
    } else {
      renderTf();
    }
    return true;
  }

  function tickTf(realDt) {
    if (!S || !S.blds) return;
    S.blds.forEach(function (b) {
      if (b.type !== "terrafab" || !b.wafer) return;
      var w = b.wafer;
      for (var i = 0; i < 3; i++) {
        var target = w.rings[i] * TF_STEP_RAD;
        var diff = target - w.vis[i];
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        var step = Math.min(Math.abs(diff), (realDt / 1000) * 16);
        w.vis[i] += Math.sign(diff) * step;
      }
      if (w.etching) {
        w.etchT += realDt;
        if (w.etchT >= TF_ETCH_MS) {
          scrambleTfWafer(w);
          if (ui.insp && ui.insp.kind === "terrafab" && ui.selTf === b.id) renderTf();
        }
      }
    });
    // power fix: re-render the open TerraFab console the moment its power state changes
    var sel = tfBld();
    if (sel && ui.insp && ui.insp.kind === "terrafab") {
      var pw = isPowered(sel);
      if (sel._tfPwrShown !== pw) { sel._tfPwrShown = pw; renderTf(); }
    }
  }

  function renderTfWafer() {
    var cv2 = $("tf-wafer-cv");
    var b = tfBld();
    if (!cv2 || !b) return;
    var w = ensureTfWafer(b);
    var live = isPowered(b);          // power fix: dim / power down the wafer when unpowered
    var etching = w.etching && live;
    var g = cv2.getContext("2d");
    var W = cv2.width, H = cv2.height;
    var cx = W / 2, cy = H / 2 + 12;
    var now = performance.now();

    g.clearRect(0, 0, W, H);
    // Deep console background with radial glow
    var bg = g.createRadialGradient(cx, cy, 10, cx, cy, 130);
    bg.addColorStop(0, etching ? "#1c2c4a" : "#111e2d");
    bg.addColorStop(1, "#070b11");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Subtle console grid ticks
    g.strokeStyle = "rgba(80, 140, 180, 0.08)";
    g.lineWidth = 1;
    for (var gx = 20; gx < W; gx += 20) { g.beginPath(); g.moveTo(gx + 0.5, 0); g.lineTo(gx + 0.5, H); g.stroke(); }
    for (var gy = 20; gy < H; gy += 20) { g.beginPath(); g.moveTo(0, gy + 0.5); g.lineTo(W, gy + 0.5); g.stroke(); }

    // Outer machined wafer chuck bezel
    g.beginPath(); g.arc(cx, cy, 95, 0, Math.PI * 2);
    g.fillStyle = "#141a22"; g.fill();
    g.lineWidth = 2.5; g.strokeStyle = etching ? "#7ef5ff" : "#3a5064"; g.stroke();

    // 8 discrete angular index ticks around outer chuck
    for (var t = 0; t < TF_STEPS; t++) {
      var ta = -Math.PI / 2 + t * TF_STEP_RAD;
      var rIn = t === 0 ? 89 : 92, rOut = 97;
      g.beginPath();
      g.moveTo(cx + Math.cos(ta) * rIn, cy + Math.sin(ta) * rIn);
      g.lineTo(cx + Math.cos(ta) * rOut, cy + Math.sin(ta) * rOut);
      g.strokeStyle = t === 0 ? "#6ef5ff" : "rgba(180, 210, 230, 0.35)";
      g.lineWidth = t === 0 ? 2.5 : 1.2;
      g.stroke();
    }

    // 3 Concentric Silicon Wafer Rings (Outer, Middle, Inner)
    var ringSpec = [
      { rOut: 86, rIn: 64, fillA: "#162d46", fillB: "#0f2033" },
      { rOut: 61, rIn: 41, fillA: "#193552", fillB: "#10243a" },
      { rOut: 38, rIn: 17, fillA: "#1d3d5e", fillB: "#122a44" }
    ];

    for (var i = 0; i < 3; i++) {
      var sp = ringSpec[i];
      var ang = -Math.PI / 2 + w.vis[i];
      var aligned = live && w.rings[i] === 0;

      // Ring silicon body
      g.save();
      g.beginPath();
      g.arc(cx, cy, sp.rOut, 0, Math.PI * 2);
      g.arc(cx, cy, sp.rIn, 0, Math.PI * 2, true);
      var rg = g.createLinearGradient(cx - sp.rOut, cy - sp.rOut, cx + sp.rOut, cy + sp.rOut);
      rg.addColorStop(0, aligned ? "#1f4968" : sp.fillA);
      rg.addColorStop(1, sp.fillB);
      g.fillStyle = rg;
      g.fill();

      // Subtle rotated die etch marks on the ring so rotation is visibly tactile
      g.strokeStyle = aligned ? "rgba(110, 245, 255, 0.22)" : "rgba(130, 185, 225, 0.14)";
      g.lineWidth = 1;
      for (var d = 0; d < 8; d++) {
        var da = ang + d * TF_STEP_RAD;
        g.beginPath();
        g.moveTo(cx + Math.cos(da) * (sp.rIn + 3), cy + Math.sin(da) * (sp.rIn + 3));
        g.lineTo(cx + Math.cos(da) * (sp.rOut - 3), cy + Math.sin(da) * (sp.rOut - 3));
        g.stroke();
      }

      // Ring metallic groove rims
      g.beginPath(); g.arc(cx, cy, sp.rOut, 0, Math.PI * 2);
      g.strokeStyle = aligned ? "#64e8f5" : "#40607a"; g.lineWidth = 1.6; g.stroke();
      g.beginPath(); g.arc(cx, cy, sp.rIn, 0, Math.PI * 2);
      g.strokeStyle = "#0a121b"; g.lineWidth = 2; g.stroke();

      // Glowing alignment trace line on this ring
      var tx0 = cx + Math.cos(ang) * (sp.rIn + 2);
      var ty0 = cy + Math.sin(ang) * (sp.rIn + 2);
      var tx1 = cx + Math.cos(ang) * (sp.rOut - 2);
      var ty1 = cy + Math.sin(ang) * (sp.rOut - 2);
      g.shadowColor = aligned ? "#64f5ff" : "#ffb347";
      g.shadowBlur = aligned ? 12 : 8;
      g.strokeStyle = aligned ? "#7cf8ff" : "#ffb84d";
      g.lineWidth = 5;
      g.lineCap = "round";
      g.beginPath(); g.moveTo(tx0, ty0); g.lineTo(tx1, ty1); g.stroke();
      g.shadowBlur = 0;
      g.strokeStyle = aligned ? "#ffffff" : "#ffe8b0";
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(tx0, ty0); g.lineTo(tx1, ty1); g.stroke();
      g.restore();
    }

    // Center silicon die hub
    g.save();
    g.beginPath(); g.arc(cx, cy, 14, 0, Math.PI * 2);
    g.fillStyle = etching ? "#365f80" : "#152536"; g.fill();
    g.strokeStyle = etching ? "#9ef8ff" : "#5680a0"; g.lineWidth = 2; g.stroke();
    g.fillStyle = etching ? "#ffffff" : (live ? "#64d8f0" : "#3a4a5a");
    g.fillRect(cx - 4, cy - 4, 8, 8);
    g.restore();

    // Fixed Top UV Laser Emitter housing at 12 o'clock
    g.save();
    g.fillStyle = "#2c2420";
    g.strokeStyle = "#8a7058";
    g.lineWidth = 1.5;
    g.fillRect(cx - 18, 4, 36, 16);
    g.strokeRect(cx - 18, 4, 36, 16);
    g.fillStyle = etching ? "#e2b8ff" : (live ? "#64e8f5" : "#2a3a48");
    g.fillRect(cx - 8, 17, 16, 4);
    // Target alignment chevron pointing down at 12 o'clock
    g.fillStyle = live ? "#6ef5ff" : "#3a4a5a";
    g.beginPath();
    g.moveTo(cx, 27); g.lineTo(cx - 6, 21); g.lineTo(cx + 6, 21); g.closePath();
    g.fill();
    g.restore();

    // UV Laser Auto-Fire Beam & Etch Payoff Animation
    if (etching) {
      var k = Math.min(1, w.etchT / TF_ETCH_MS);
      var beamAlpha = k < 0.75 ? 1 : (1 - (k - 0.75) / 0.25);
      var flicker = 0.85 + 0.15 * Math.sin(now * 0.06);
      g.save();
      // Expanding UV pulse ring
      g.beginPath(); g.arc(cx, cy, 14 + k * 84, 0, Math.PI * 2);
      g.strokeStyle = "rgba(180, 120, 255, " + ((1 - k) * 0.75) + ")";
      g.lineWidth = 3; g.stroke();
      // Outer violet UV halo beam
      g.shadowColor = "#c47aff";
      g.shadowBlur = 18;
      g.strokeStyle = "rgba(196, 122, 255, " + (beamAlpha * 0.85 * flicker) + ")";
      g.lineWidth = 11;
      g.beginPath(); g.moveTo(cx, 20); g.lineTo(cx, cy); g.stroke();
      // Inner cyan UV core
      g.strokeStyle = "rgba(110, 245, 255, " + (beamAlpha * flicker) + ")";
      g.lineWidth = 5;
      g.beginPath(); g.moveTo(cx, 20); g.lineTo(cx, cy); g.stroke();
      // Hot white laser center
      g.shadowBlur = 0;
      g.strokeStyle = "rgba(255, 255, 255, " + beamAlpha + ")";
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(cx, 20); g.lineTo(cx, cy); g.stroke();
      // Etch sparks along the 3 aligned rings
      var sparkYs = [cy - 75, cy - 51, cy - 28, cy];
      sparkYs.forEach(function (sy, si) {
        var spR = 3 + ((now * 0.02 + si * 2.3) % 5);
        g.fillStyle = si % 2 ? "#e8c0ff" : "#9ef8ff";
        g.beginPath(); g.arc(cx + Math.sin(now * 0.03 + si * 4) * 5, sy, Math.max(1.5, 4 - spR * 0.4), 0, Math.PI * 2); g.fill();
      });
      g.restore();
    }

    // Powered-down overlay: darken the wafer and stamp the no-power notice
    if (!live) {
      g.save();
      g.fillStyle = "rgba(4, 6, 10, 0.55)";
      g.fillRect(0, 0, W, H);
      g.font = "bold 12px sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      var msg = "NO POWER";
      var mw = g.measureText(msg).width + 22;
      g.fillStyle = "rgba(42, 13, 10, 0.92)";
      g.strokeStyle = "#ff5a4a";
      g.lineWidth = 1.5;
      g.fillRect(cx - mw / 2, cy - 11, mw, 22);
      g.strokeRect(cx - mw / 2, cy - 11, mw, 22);
      g.fillStyle = "#ff9e92";
      g.fillText(msg, cx, cy + 1);
      g.restore();
    }
  }

  function renderTf() {
    var b = tfBld();
    if (!b || !$("tf")) return;
    var w = ensureTfWafer(b);
    var pwr = isPowered(b), rd = !!roadNextTo(b);
    var stText = !pwr ? "No power" : w.etching ? "UV Laser Etching" : ({ working: "Making chips", nopower: "No power", noroad: "Needs road", nocrew: "Needs crew", hungry: "Crew hungry" }[b.state] || "Ready");
    $("tf-status-card").textContent = stText;
    $("tf-status-card").className = (pwr && (w.etching || b.state === "working")) ? "ok" : "bad";
    $("tf-power-card").textContent = pwr ? "● Powered (-4⚡)" : "● No Power";
    $("tf-power-card").className = pwr ? "ok" : "bad";
    $("tf-road-card").textContent = rd ? "Connected" : "No Road";
    $("tf-road-card").className = rd ? "ok" : "bad";
    var st = (S && S.chipStock) || { basic: S.chips, etched: 0, precision: 0 };
    $("tf-chips-card").textContent = S.chips + " ▣ Stock";
    if ($("tf-grades-card")) $("tf-grades-card").textContent = st.basic + "B · " + st.etched + "E · " + st.precision + "P";
    $("tf-lasered-card").textContent = (b.lasered || 0) + " ✦ Etched";
    $("tf-total-card").textContent = (stats.chipsMade || 0) + " ▣ Lifetime";

    var alignedCount = (w.rings[0] === 0 ? 1 : 0) + (w.rings[1] === 0 ? 1 : 0) + (w.rings[2] === 0 ? 1 : 0);
    var pill = $("tf-pill");
    pill.textContent = !pwr ? "NO POWER — CONNECT POWER LINE" : w.etching ? "UV LASER FIRING" : (alignedCount + "/3 ALIGNED");
    pill.className = "insp-pill-teal" + (pwr ? "" : " tf-pill-nopower");
    var prev = pill.parentNode.parentNode;
    if (prev) prev.classList.toggle("nopower", !pwr);
    b._tfPwrShown = pwr;
    var sb = $("tf-status");
    sb.className = "tf-status-bar" + (!pwr ? " nopower" : w.etching ? " etching" : "");
    var lastG = w.lastGrade ? MARKET_GRADES[w.lastGrade] : null;
    sb.textContent = !pwr
      ? "NO POWER — CONNECT POWER LINE · console dials locked"
      : w.etching && lastG
      ? (lastG.name.toUpperCase() + " ETCH · +1 " + lastG.sym + " " + lastG.name + " CHIP")
      : "Operate console dials to align all 3 traces to top UV emitter";
    var gb = $("tf-grade-bar");
    if (gb) {
      var fc = waferGradeForecast(w);
      var fg = MARKET_GRADES[w.etching && w.lastGrade ? w.lastGrade : fc.grade];
      gb.className = "tf-grade-bar g-" + fg.id;
      gb.textContent = w.etching ? ("Minted: " + fg.sym + " " + fg.name + " · Earth spot " + (S.market ? S.market.prices[fg.id] : fg.base) + "¢") : ("Forecast: " + fg.sym + " " + fg.name + " · " + (fc.overshoot === 0 ? "optimal alignment" : (fc.overshoot + " extra turn" + (fc.overshoot > 1 ? "s" : ""))));
    }

    for (var i = 0; i < 3; i++) {
      var btn = $("tf-dial-" + i);
      var knob = $("tf-knob-" + i);
      if (btn) {
        btn.disabled = !!w.etching || !pwr;
        btn.classList.toggle("nopower", !pwr);
        btn.classList.toggle("aligned", pwr && w.rings[i] === 0);
        if (!pwr) btn.setAttribute("aria-disabled", "true"); else btn.removeAttribute("aria-disabled");
        if (!pwr) btn.setAttribute("data-tip", "NO POWER — CONNECT POWER LINE"); else btn.removeAttribute("data-tip");
      }
      if (knob) {
        knob.style.transform = "rotate(" + (w.rings[i] * 45) + "deg)";
      }
    }
    renderTfWafer();
  }

  // ---------- Earth Chip Market, Supply Rockets & Rovers ----------
  function effectiveBuildCost(type) {
    if (!B[type]) return 0;
    var base = B[type].cost;
    if (isBuildingTool(type) && S && S.supplies && S.supplies.prefabs > 0) {
      return Math.max(1, Math.round(base * (1 - PREFAB_DISCOUNT)));
    }
    return base;
  }

  function pickMarketEvent(avoidId) {
    var pool = MARKET_EVENTS.filter(function (e) { return e.id !== avoidId; });
    return pool[Math.floor(Math.random() * pool.length)] || MARKET_EVENTS[0];
  }

  function applyMarketEvent(ev, announce) {
    if (!S || !S.market) return;
    S.market.event = {
      id: ev.id,
      title: ev.title,
      mult: Object.assign({}, ev.mult),
      solsLeft: ev.duration || 2,
      tone: ev.tone || "flat"
    };
    if (announce && ev.tone !== "flat") {
      toast("Earth Market: " + ev.title);
    }
  }

  function stepMarketSol() {
    ensureMarketState(S);
    var m = S.market;
    // Advance active event
    if (m.event && m.event.solsLeft > 1) {
      m.event.solsLeft--;
    } else {
      var nextEv = m.nextForecast || (Math.random() < 0.72 ? pickMarketEvent(m.event ? m.event.id : "") : MARKET_EVENTS[MARKET_EVENTS.length - 1]);
      m.nextForecast = null;
      applyMarketEvent(nextEv, true);
    }
    // Pre-roll next event for Weather Array forecasts
    if (!m.nextForecast && m.event && m.event.solsLeft <= 1) {
      m.nextForecast = pickMarketEvent(m.event.id);
    }
    // Drift each grade's price smoothly toward base * eventMult + gentle noise
    CHIP_GRADES.forEach(function (g) {
      var spec = MARKET_GRADES[g];
      var prev = m.prices[g] || spec.base;
      m.prevPrices[g] = prev;
      var mult = (m.event && m.event.mult && m.event.mult[g]) || 1;
      var target = spec.base * mult;
      var noise = (Math.random() * 2 - 1) * spec.base * 0.10;
      var nextP = clampNum(Math.round(prev + (target - prev) * 0.42 + noise), spec.min, spec.max);
      m.prices[g] = nextP;
      if (!Array.isArray(m.history[g])) m.history[g] = [prev];
      m.history[g].push(nextP);
      if (m.history[g].length > 8) m.history[g].shift();
    });
    // Trigger any supply rockets whose arrival sol has been reached
    (S.supplyRockets || []).forEach(function (r) {
      if (r.state === "transit" && S.sol >= r.arrivalSol) {
        r.state = "descending";
        r.k = 0;
        toast("Supply rocket entering Mars atmosphere!");
      }
    });
    hud();
    if ($("orders") && !$("orders").hidden) renderOrders();
    save();
  }

  function sellChipGrade(grade, count) {
    ensureMarketState(S);
    if (!MARKET_GRADES[grade]) return false;
    var avail = S.chipStock[grade] || 0;
    var qty = Math.min(avail, Math.max(0, Math.floor(count || 0)));
    if (qty < 1) return false;
    var price = S.market.prices[grade] || MARKET_GRADES[grade].base;
    var payout = qty * price;
    S.chipStock[grade] -= qty;
    syncChipsTotal(S);
    S.credits += payout;
    S.market.totalSold = (S.market.totalSold || 0) + qty;
    S.market.revenue = (S.market.revenue || 0) + payout;
    toast("Sold " + qty + " " + MARKET_GRADES[grade].name + " chip" + (qty > 1 ? "s" : "") + " for +" + payout + "¢!");
    hud();
    renderOrders();
    if (ui.insp && ui.insp.kind === "terrafab") renderTf();
    save();
    return true;
  }

  function findSupplyLandingSpot() {
    var pb = padBld();
    if (pb) {
      if (S.rocket.state !== "landed") return { c: pb.c + 1, r: pb.r + 1 };
      var adj = [[pb.c - 2, pb.r + 1], [pb.c + 3, pb.r + 1], [pb.c + 1, pb.r - 2], [pb.c + 1, pb.r + 3]];
      for (var i = 0; i < adj.length; i++) {
        var ac = adj[i][0], ar = adj[i][1];
        if (inMap(ac, ar) && !bldAt(ac, ar)) return { c: ac, r: ar };
      }
      return { c: pb.c + 1, r: pb.r + 1 };
    }
    var cx = 12, cy = 8;
    for (var rad = 0; rad <= 8; rad++) {
      for (var dr = -rad; dr <= rad; dr++) {
        for (var dc = -rad; dc <= rad; dc++) {
          var tc = cx + dc, tr = cy + dr;
          if (!inMap(tc, tr) || tc < 1 || tr < 1 || tc >= MW - 1 || tr >= MH - 1) continue;
          if (!bldAt(tc, tr) && !onSetupRocket(tc, tr) && !S.roads[key(tc, tr)]) return { c: tc, r: tr };
        }
      }
    }
    return { c: 12, r: 8 };
  }

  function countPendingCatalog(itemKey) {
    var n = 0;
    (S.supplyRockets || []).forEach(function (r) {
      if (r.state === "landed") return;
      (r.items || []).forEach(function (it) { if (it.key === itemKey) n += (it.qty || 1); });
    });
    return n;
  }

  function catalogItemOwned(itemKey) {
    if (!S) return 0;
    if (itemKey === "rover") return (S.rovers ? S.rovers.length : 0) + countPendingCatalog("rover");
    if (itemKey === "optics") return (S.upgrades && S.upgrades.optics ? 1 : 0) + countPendingCatalog("optics");
    if (itemKey === "weather") return (S.upgrades && S.upgrades.weatherReady ? 1 : 0) + countPendingCatalog("weather");
    return 0;
  }

  function orderSupplyItem(itemKey, qty) {
    ensureMarketState(S);
    var item = MARKET_CATALOG.filter(function (x) { return x.key === itemKey; })[0];
    if (!item) return false;
    var q = item.stackable ? clampNum(Math.floor(qty || 1), 1, item.maxQty || 5) : 1;
    if (!item.stackable && item.maxOwned && catalogItemOwned(itemKey) >= item.maxOwned) {
      toast(item.name + " limit reached.");
      return false;
    }
    var totalCost = item.cost * q;
    if (S.credits < totalCost) {
      toast("Need " + totalCost + "¢ for " + item.name + ".");
      return false;
    }
    S.credits -= totalCost;
    var spot = findSupplyLandingSpot();
    var arrivalSol = S.sol + item.eta;
    S.supplyRockets.push({
      id: "sr-" + Date.now() + "-" + Math.floor(Math.random() * 999),
      items: [{ key: item.key, name: item.name, qty: q, grant: item.grant * q }],
      launchSol: S.sol,
      arrivalSol: arrivalSol,
      state: "transit",
      k: 0,
      landedT: 0,
      targetC: spot.c,
      targetR: spot.r
    });
    marketUi.openBuyKey = null;
    toast("Supply rocket launched! " + item.name + (q > 1 ? " ×" + q : "") + " · ETA Sol " + arrivalSol);
    hud();
    renderOrders();
    save();
    return true;
  }

  function spawnColonyRover(c, r) {
    var roadKeys = Object.keys(S.roads || {});
    var startC = c, startR = r;
    if (roadKeys.length > 0) {
      var pick = roadKeys[Math.floor(Math.random() * roadKeys.length)].split(",").map(Number);
      startC = pick[0]; startR = pick[1];
    }
    S.rovers.push({
      id: "rv-" + (S.rovers.length + 1),
      c: startC, r: startR,
      x: startC * T + 32, y: startR * T + 32,
      tx: startC * T + 32, ty: startR * T + 32,
      dir: "e", wait: 0
    });
  }

  function unpackSupplyRocket(rk) {
    var labels = [];
    (rk.items || []).forEach(function (it) {
      if (it.key === "seeds") {
        S.supplies.seeds += it.grant;
        labels.push("+" + it.grant + " Hybrid Seeds");
      } else if (it.key === "prefabs") {
        S.supplies.prefabs += it.grant;
        labels.push("+" + it.grant + " Prefab Kits");
      } else if (it.key === "rover") {
        for (var i = 0; i < it.grant; i++) spawnColonyRover(rk.targetC, rk.targetR);
        labels.push("Colony Rover deployed");
      } else if (it.key === "optics") {
        S.upgrades.optics = true;
        labels.push("UV Lithography Optics installed");
      } else if (it.key === "weather") {
        S.upgrades.weatherReady = true;
        computePower();
        labels.push("Orbital Weather Array online (+2⚡/Solar)");
      }
    });
    toast("Supply rocket landed! " + labels.join(", ") + ".");
    hud();
    if ($("orders") && !$("orders").hidden) renderOrders();
    if (ui.insp && ui.insp.kind === "greenhouse") renderGh();
    if (ui.insp && ui.insp.kind === "terrafab") renderTf();
    save();
  }

  function tickSupplyRockets(dt) {
    if (!S || !Array.isArray(S.supplyRockets) || !S.supplyRockets.length) return;
    var keep = [];
    S.supplyRockets.forEach(function (rk) {
      if (rk.state === "descending") {
        rk.k = Math.min(1, (rk.k || 0) + dt / 2400);
        if (rk.k >= 1) {
          rk.state = "landed";
          rk.landedT = 0;
          unpackSupplyRocket(rk);
        }
        keep.push(rk);
      } else if (rk.state === "landed") {
        rk.landedT = (rk.landedT || 0) + dt;
        if (rk.landedT < 4500) keep.push(rk);
      } else {
        keep.push(rk);
      }
    });
    S.supplyRockets = keep;
  }

  function tickRovers(dt) {
    if (!S || !Array.isArray(S.rovers) || !S.rovers.length) return;
    var speed = 46 * (dt / 1000);
    S.rovers.forEach(function (rv) {
      var dx = rv.tx - rv.x, dy = rv.ty - rv.y;
      var dist = Math.hypot(dx, dy);
      if (dist > speed) {
        rv.x += (dx / dist) * speed;
        rv.y += (dy / dist) * speed;
        if (Math.abs(dx) > Math.abs(dy)) rv.dir = dx > 0 ? "e" : "w";
        else rv.dir = dy > 0 ? "s" : "n";
      } else {
        rv.x = rv.tx; rv.y = rv.ty;
        rv.c = Math.floor(rv.x / T); rv.r = Math.floor(rv.y / T);
        var nb = neighbors4(rv.c, rv.r).filter(function (p) { return S.roads[key(p[0], p[1])]; });
        if (!nb.length) nb = neighbors4(rv.c, rv.r).filter(function (p) { return inMap(p[0], p[1]) && !bldAt(p[0], p[1]); });
        if (nb.length) {
          var next = nb[Math.floor(Math.random() * nb.length)];
          rv.tx = next[0] * T + 32;
          rv.ty = next[1] * T + 32;
        }
      }
    });
  }

  function drawRovers(g) {
    if (!S || !Array.isArray(S.rovers) || !S.rovers.length) return;
    S.rovers.forEach(function (rv) {
      g.save();
      g.translate(Math.round(rv.x), Math.round(rv.y));
      g.fillStyle = "rgba(10, 6, 4, 0.36)";
      g.beginPath(); g.ellipse(0, 5, 11, 6, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#1f1d1c";
      g.fillRect(-10, -7, 5, 3); g.fillRect(5, -7, 5, 3);
      g.fillRect(-10, 4, 5, 3); g.fillRect(5, 4, 5, 3);
      g.fillStyle = "#e6d8be";
      g.fillRect(-8, -5, 16, 10);
      g.strokeStyle = "#5c452a"; g.lineWidth = 1.2;
      g.strokeRect(-8, -5, 16, 10);
      g.fillStyle = "#2b4d78";
      g.fillRect(-5, -3, 7, 6);
      g.fillStyle = "#6fe8ff";
      g.fillRect(4, -2, 3, 4);
      g.restore();
    });
  }

  function drawSupplyRockets(g) {
    if (!S || !Array.isArray(S.supplyRockets) || !S.supplyRockets.length) return;
    S.supplyRockets.forEach(function (rk) {
      if (rk.state !== "descending" && rk.state !== "landed") return;
      var cx = (rk.targetC + 0.5) * T;
      var cy = (rk.targetR + 0.5) * T;
      var k = rk.state === "descending" ? clampNum(rk.k || 0, 0, 1) : 1;
      var off = rk.state === "descending" ? -(1 - k) * (1 - k) * 420 : 0;
      g.save();
      var pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.01);
      g.strokeStyle = rk.state === "landed" ? "rgba(240, 201, 117, 0.75)" : ("rgba(111, 232, 255, " + (0.45 + 0.35 * pulse) + ")");
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(cx, cy + 8, 28 + (1 - k) * 14, 14 + (1 - k) * 6, 0, 0, Math.PI * 2);
      g.stroke();
      if ((rk.state === "descending" && k > 0.55) || (rk.state === "landed" && (rk.landedT || 0) < 1600)) {
        var dustK = rk.state === "descending" ? (k - 0.55) / 0.45 : (1 - (rk.landedT || 0) / 1600);
        g.fillStyle = "rgba(218, 146, 94, " + (0.42 * dustK) + ")";
        g.beginPath();
        g.ellipse(cx, cy + 10, 22 + dustK * 36, 10 + dustK * 14, 0, 0, Math.PI * 2);
        g.fill();
      }
      if (rk.state === "descending") {
        var fl = 20 + (Math.floor(performance.now() / 65) % 2) * 8;
        g.fillStyle = "rgba(255, 145, 45, 0.85)";
        g.beginPath();
        g.moveTo(cx - 10, cy + off + 8);
        g.lineTo(cx + 10, cy + off + 8);
        g.lineTo(cx, cy + off + 8 + fl);
        g.closePath();
        g.fill();
        g.fillStyle = "rgba(255, 236, 150, 0.92)";
        g.beginPath();
        g.moveTo(cx - 5, cy + off + 8);
        g.lineTo(cx + 5, cy + off + 8);
        g.lineTo(cx, cy + off + 8 + fl * 0.62);
        g.closePath();
        g.fill();
      }
      var spr = A.get("prop_setup_rocket");
      var fade = rk.state === "landed" && (rk.landedT || 0) > 3200 ? Math.max(0, 1 - ((rk.landedT - 3200) / 1300)) : 1;
      g.globalAlpha = fade;
      if (spr) {
        g.drawImage(spr, Math.round(cx - 42), Math.round(cy + off - 72), 84, 84);
      } else {
        g.fillStyle = "#e8dfd2";
        g.fillRect(cx - 12, cy + off - 44, 24, 46);
      }
      if (rk.state === "landed") {
        g.fillStyle = "rgba(21, 18, 16, 0.88)";
        g.fillRect(cx - 46, cy - 86, 92, 18);
        g.strokeStyle = "#e5c68b"; g.lineWidth = 1;
        g.strokeRect(cx - 46, cy - 86, 92, 18);
        g.fillStyle = "#f4ece0";
        g.font = "bold 10px system-ui, sans-serif";
        g.textAlign = "center";
        g.fillText("SUPPLY LANDED", cx, cy - 73);
      }
      g.restore();
    });
  }

  function buildSparklineSvg(values, trendCls) {
    var arr = Array.isArray(values) && values.length >= 2 ? values : [1, 1];
    var minV = Math.min.apply(null, arr), maxV = Math.max.apply(null, arr);
    var span = Math.max(1, maxV - minV);
    var W = 58, H = 20, pad = 2;
    var pts = arr.map(function (v, idx) {
      var x = pad + (idx / (arr.length - 1)) * (W - pad * 2);
      var y = H - pad - ((v - minV) / span) * (H - pad * 2);
      return x.toFixed(1) + "," + y.toFixed(1);
    }).join(" ");
    var lastPt = pts.split(" ").pop().split(",");
    var stroke = trendCls === "up" ? "var(--mkt-up)" : trendCls === "down" ? "var(--mkt-down)" : "var(--mkt-flat)";
    return '<svg class="mkt-spark" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' +
      '<polyline fill="none" stroke="' + stroke + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" points="' + pts + '"/>' +
      '<circle cx="' + lastPt[0] + '" cy="' + lastPt[1] + '" r="2.2" fill="' + stroke + '"/>' +
      '</svg>';
  }

  function setMarketOpen(open, tab) {
    var el = $("orders");
    if (!el) return;
    if (tab === "sell" || tab === "buy") marketUi.tab = tab;
    el.hidden = !open;
    if ($("b-orders")) $("b-orders").setAttribute("aria-expanded", open ? "true" : "false");
    if (open) renderOrders();
  }

  function renderOrders() {
    if (!S) return;
    ensureMarketState(S);
    var m = S.market;
    var ev = m.event || { title: "Calm Earth markets: steady demand", solsLeft: 1, tone: "flat" };

    if ($("mkt-sol")) $("mkt-sol").textContent = "SOL " + S.sol + " · ORBITAL EXCHANGE";
    var newsEl = $("mkt-news");
    if (newsEl) newsEl.className = "mkt-news " + (ev.tone || "flat");
    if ($("mkt-news-tag")) $("mkt-news-tag").textContent = ev.tone === "up" ? "DEMAND SPIKE" : ev.tone === "down" ? "PRICE DIP" : "MARKET WIRE";
    if ($("mkt-news-dur")) $("mkt-news-dur").textContent = ev.tone === "flat" ? "Steady" : (ev.solsLeft + " sol" + (ev.solsLeft === 1 ? "" : "s") + " left");
    if ($("mkt-news-text")) $("mkt-news-text").textContent = ev.title;

    var fcEl = $("mkt-forecast");
    if (fcEl) {
      if (S.upgrades && S.upgrades.weatherReady) {
        var nextEv = m.nextForecast || pickMarketEvent(ev.id);
        m.nextForecast = nextEv;
        fcEl.hidden = false;
        fcEl.textContent = "Forecast (Weather Array): Next shift → " + nextEv.title;
      } else {
        fcEl.hidden = true;
      }
    }

    var inFlight = (S.supplyRockets || []).filter(function (r) { return r.state === "transit" || r.state === "descending"; });
    var tabSell = $("mkt-tab-sell"), tabBuy = $("mkt-tab-buy");
    var paneSell = $("mkt-pane-sell"), paneBuy = $("mkt-pane-buy");
    if (tabSell && tabBuy && paneSell && paneBuy) {
      var isSell = marketUi.tab !== "buy";
      tabSell.classList.toggle("on", isSell);
      tabSell.setAttribute("aria-selected", isSell ? "true" : "false");
      tabBuy.classList.toggle("on", !isSell);
      tabBuy.setAttribute("aria-selected", !isSell ? "true" : "false");
      paneSell.hidden = !isSell;
      paneBuy.hidden = isSell;
    }
    var ibBadge = $("mkt-inbound-badge");
    if (ibBadge) {
      ibBadge.hidden = inFlight.length < 1;
      ibBadge.textContent = String(inFlight.length);
    }

    if ($("mkt-total-stock")) $("mkt-total-stock").textContent = S.chips + " chip" + (S.chips === 1 ? "" : "s") + " in vault";
    var spotBox = $("mkt-spot-list");
    if (spotBox) {
      spotBox.innerHTML = "";
      CHIP_GRADES.forEach(function (g) {
        var spec = MARKET_GRADES[g];
        var qty = S.chipStock[g] || 0;
        var price = m.prices[g] || spec.base;
        var prev = m.prevPrices[g] || price;
        var pct = prev > 0 ? Math.round(((price - prev) / prev) * 100) : 0;
        var cls = pct > 0 ? "up" : pct < 0 ? "down" : "flat";
        var arrow = pct > 0 ? ("▲ +" + pct + "%") : pct < 0 ? ("▼ " + pct + "%") : "• 0%";

        var row = document.createElement("div");
        row.className = "mkt-grade-row g-" + g;
        row.innerHTML =
          '<div class="mkt-grade-top">' +
            '<div class="mkt-grade-id">' +
              '<span class="mkt-grade-sym" aria-hidden="true">' + spec.sym + '</span>' +
              '<div><span class="mkt-grade-name">' + spec.name + '</span><span class="mkt-grade-stock">' + qty + ' in vault</span></div>' +
            '</div>' +
            buildSparklineSvg(m.history[g], cls) +
            '<div class="mkt-price-col"><span class="mkt-price-val">' + price + '¢</span><span class="mkt-delta ' + cls + '">' + arrow + '</span></div>' +
          '</div>';

        var acts = document.createElement("div");
        acts.className = "mkt-grade-actions";
        if (qty < 1) {
          var emp = document.createElement("span");
          emp.className = "mkt-empty-stock";
          emp.textContent = g === "basic" ? "Produce in TerraFab to sell" : "Align wafer dials in TerraFab";
          acts.appendChild(emp);
        } else {
          var b1 = document.createElement("button");
          b1.type = "button";
          b1.className = "mkt-toggle-pill";
          b1.textContent = "Sell 1 (+" + price + "¢)";
          b1.addEventListener("click", function () { sellChipGrade(g, 1); });
          acts.appendChild(b1);
          if (qty >= 2) {
            var bAll = document.createElement("button");
            bAll.type = "button";
            bAll.className = "mkt-cta";
            bAll.textContent = "Sell All " + qty + " (+" + (qty * price) + "¢)";
            bAll.addEventListener("click", function () { sellChipGrade(g, qty); });
            acts.appendChild(bAll);
          }
        }
        row.appendChild(acts);
        spotBox.appendChild(row);
      });
    }

    var o = curOrder();
    var cToggle = $("mkt-contract-toggle"), cBody = $("mkt-contract-body");
    if (cToggle && cBody) {
      cToggle.setAttribute("aria-expanded", marketUi.contractOpen ? "true" : "false");
      cToggle.innerHTML = '<span class="tp-ico">' + (marketUi.contractOpen ? "−" : "+") + '</span> Contract';
      cBody.hidden = !marketUi.contractOpen;
    }
    $("ord-title").textContent = o.title;
    $("ord-text").innerHTML = o.text;
    $("ord-prog").textContent = Math.min(S.chips, o.chips) + " / " + o.chips + " chips";
    $("ord-reward").textContent = o.reward + " credits";
    var st = S.rocket.state;
    $("ord-rocket").textContent = st === "landed" ? (padBld() ? "Rocket on the pad" : "No landing pad") : st === "orbit" ? "In orbit — catch first rocket" : st === "launching" ? "Launching…" : st === "away" ? "On the way to Earth…" : "Descending…";
    var canShip = !!(st === "landed" && S.chips >= o.chips && padBld());
    $("ord-ship").hidden = !canShip;
    $("ord-ship").disabled = !canShip;
    $("ord-count").textContent = S.orderDone;

    var totEn = 0;
    S.blds.forEach(function (b) { if (b.type === "capacitor") totEn += Math.floor(b.energy || 0); });
    if ($("ord-energy")) $("ord-energy").textContent = totEn + "⚡";
    if ($("ord-sell-energy")) {
      var pay = totEn * CAP_CREDIT_RATE;
      $("ord-sell-energy").textContent = "Transmit energy to Earth (+" + pay + "¢)";
      $("ord-sell-energy").hidden = totEn < 1;
      $("ord-sell-energy").disabled = totEn < 1;
    }
    if ($("ord-energy-empty")) $("ord-energy-empty").hidden = totEn >= 1;

    var invBar = $("mkt-inv-bar");
    if (invBar) {
      invBar.innerHTML =
        '<span class="mkt-inv-chip">❀ Seeds: ' + (S.supplies.seeds || 0) + '</span>' +
        '<span class="mkt-inv-chip">▦ Prefabs: ' + (S.supplies.prefabs || 0) + '</span>' +
        '<span class="mkt-inv-chip">◈ Rovers: ' + (S.rovers ? S.rovers.length : 0) + '/3</span>' +
        (S.upgrades.optics ? '<span class="mkt-inv-chip">✦ Optics</span>' : '') +
        (S.upgrades.weatherReady ? '<span class="mkt-inv-chip">☀ Weather Array</span>' : '');
    }

    var rkWrap = $("mkt-rockets-wrap"), rkList = $("mkt-rockets-list"), rkCnt = $("mkt-rockets-count");
    if (rkWrap && rkList) {
      rkWrap.hidden = inFlight.length < 1;
      if (rkCnt) rkCnt.textContent = inFlight.length + " in flight";
      rkList.innerHTML = "";
      inFlight.forEach(function (rk) {
        var card = document.createElement("div");
        card.className = "mkt-rocket-card";
        var summary = (rk.items || []).map(function (it) { return it.name + (it.qty > 1 ? " ×" + it.qty : ""); }).join(", ");
        var left = Math.max(0, rk.arrivalSol - S.sol);
        var etaTxt = rk.state === "descending" ? "Landing now!" : ("Sol " + rk.arrivalSol + " · " + left + " sol" + (left === 1 ? "" : "s"));
        card.innerHTML = '<span>' + summary + '</span><span class="mkt-rocket-eta">' + etaTxt + '</span>';
        rkList.appendChild(card);
      });
    }

    if ($("mkt-credits-meta")) $("mkt-credits-meta").textContent = S.credits + "¢ available";
    var buyBox = $("mkt-buy-list");
    if (buyBox) {
      buyBox.innerHTML = "";
      MARKET_CATALOG.forEach(function (item) {
        var card = document.createElement("div");
        card.className = "mkt-buy-card";
        var owned = catalogItemOwned(item.key);
        var maxed = !item.stackable && item.maxOwned && owned >= item.maxOwned;
        var isOpen = marketUi.openBuyKey === item.key && !maxed;

        var head = document.createElement("div");
        head.className = "mkt-buy-head";
        var info = document.createElement("div");
        info.innerHTML = '<span class="mkt-buy-name">' + item.name + '</span><span class="mkt-buy-meta">' + item.meta + '</span>';
        head.appendChild(info);

        if (maxed) {
          var tag = document.createElement("span");
          tag.className = "mkt-owned-tag";
          tag.textContent = item.maxOwned > 1 ? ("Maxed (" + owned + "/" + item.maxOwned + ")") : "Installed";
          head.appendChild(tag);
        } else {
          var tog = document.createElement("button");
          tog.type = "button";
          tog.className = "mkt-toggle-pill";
          tog.setAttribute("aria-expanded", isOpen ? "true" : "false");
          tog.innerHTML = '<span class="tp-ico">' + (isOpen ? "−" : "+") + '</span> ' + (isOpen ? "Close" : "Order");
          tog.addEventListener("click", function () {
            marketUi.openBuyKey = isOpen ? null : item.key;
            if (!marketUi.buyQty[item.key]) marketUi.buyQty[item.key] = 1;
            renderOrders();
          });
          head.appendChild(tog);
        }
        card.appendChild(head);

        var desc = document.createElement("p");
        desc.className = "mkt-buy-desc";
        desc.textContent = item.desc;
        card.appendChild(desc);

        if (isOpen) {
          var qty = item.stackable ? clampNum(marketUi.buyQty[item.key] || 1, 1, item.maxQty || 5) : 1;
          var totalCost = item.cost * qty;
          var canBuy = S.credits >= totalCost;
          var form = document.createElement("div");
          form.className = "mkt-inline-form";

          if (item.stackable) {
            var qRow = document.createElement("div");
            qRow.className = "mkt-qty-row";
            qRow.innerHTML = '<span>Packs (+' + (item.grant * qty) + ' total)</span>';
            var step = document.createElement("div");
            step.className = "mkt-stepper";
            var bMinus = document.createElement("button");
            bMinus.type = "button"; bMinus.className = "mkt-step-btn"; bMinus.textContent = "−";
            bMinus.setAttribute("aria-label", "Decrease quantity");
            bMinus.addEventListener("click", function () { marketUi.buyQty[item.key] = Math.max(1, qty - 1); renderOrders(); });
            var qVal = document.createElement("span");
            qVal.className = "mkt-step-val"; qVal.textContent = String(qty);
            var bPlus = document.createElement("button");
            bPlus.type = "button"; bPlus.className = "mkt-step-btn"; bPlus.textContent = "+";
            bPlus.setAttribute("aria-label", "Increase quantity");
            bPlus.addEventListener("click", function () { marketUi.buyQty[item.key] = Math.min(item.maxQty || 5, qty + 1); renderOrders(); });
            step.appendChild(bMinus); step.appendChild(qVal); step.appendChild(bPlus);
            qRow.appendChild(step);
            form.appendChild(qRow);
          }

          var sum = document.createElement("div");
          sum.className = "mkt-form-summary";
          sum.innerHTML = '<span>Rocket ETA: <b>Sol ' + (S.sol + item.eta) + '</b> (' + item.eta + ' sol' + (item.eta > 1 ? 's' : '') + ')</span><span>Total: <b>' + totalCost + '¢</b></span>';
          form.appendChild(sum);

          if (canBuy) {
            var launchBtn = document.createElement("button");
            launchBtn.type = "button";
            launchBtn.className = "mkt-cta";
            launchBtn.textContent = "Launch Supply Rocket (−" + totalCost + "¢)";
            launchBtn.addEventListener("click", function () { orderSupplyItem(item.key, qty); });
            form.appendChild(launchBtn);
          } else {
            var shortEl = document.createElement("div");
            shortEl.className = "mkt-shortfall";
            shortEl.textContent = "Need " + (totalCost - S.credits) + "¢ more — sell chips on the Sell tab.";
            form.appendChild(shortEl);
          }
          card.appendChild(form);
        }
        buyBox.appendChild(card);
      });
    }
  }
  function sellCapacitorEnergy(b) {
    if (!b || b.type !== "capacitor") return false;
    var units = Math.floor(b.energy || 0);
    if (units < 1) { toast("Charge the Capacitor Silo first."); return false; }
    var payout = units * CAP_CREDIT_RATE;
    b.energy = Math.max(0, (b.energy || 0) - units);
    S.credits += payout;
    toast("Transmitted " + units + "⚡ to Earth! +" + payout + "¢");
    save(); hud(); renderInspector();
    if ($("orders") && !$("orders").hidden) renderOrders();
    return true;
  }
  function sellAllCapacitorEnergy() {
    var totalUnits = 0;
    S.blds.forEach(function (b) {
      if (b.type !== "capacitor") return;
      var u = Math.floor(b.energy || 0);
      if (u >= 1) { b.energy = Math.max(0, (b.energy || 0) - u); totalUnits += u; }
    });
    if (totalUnits < 1) { toast("No stored energy ready to transmit."); return false; }
    var payout = totalUnits * CAP_CREDIT_RATE;
    S.credits += payout;
    toast("Transmitted " + totalUnits + "⚡ to Earth! +" + payout + "¢");
    save(); hud(); renderInspector(); renderOrders();
    return true;
  }

  // ---------- save / load / title ----------
  function hasSave() {
    try { var j = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); return !!(j && j.S && (j.S.v === 1 || j.S.v === 2)); } catch (e) { return false; }
  }
  function save() {
    if (ui.titleOpen || !S) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ S: S, stats: stats, tutSkipped: ui.tutSkipped, ncTutSkipped: ui.ncTutSkipped })); } catch (e) {}
  }
  // Old saves may hold buildings turned with R / ROT. Put them back to the authored "s" orientation.
  //   Same-size footprints (Habitat, Solar) just reset. East/west Greenhouse & TerraFab were 2x3; they become
  //   3x2 again at their current anchor or at the nearest free 3x2 spot anywhere on the map.
  //   Only if the whole map has no room do they keep their old 2x3 tiles (legacyTiles), drawn upright and
  //   fitted inside those tiles. Every building's direction becomes "s".
  function settleFixedOrientation(s) {
    if (!FIXED_ORIENTATION || !s || !Array.isArray(s.blds)) return;
    var roads = s.roads || {};
    var needs = s.blds.some(function (b) { return b.legacyTiles || (b.dir && b.dir !== "s"); });
    if (!needs) return;
    var grid = [];
    for (var gy = 0; gy < MH; gy++) {
      grid.push([]);
      for (var gx = 0; gx < MW; gx++) {
        var sr = s.setupRocket;
        var blocked = !!roads[key(gx, gy)] || !!(sr && gx >= sr.c && gy >= sr.r && gx < sr.c + 2 && gy < sr.r + 2);
        grid[gy].push(blocked ? 1 : 0);
      }
    }
    function mark(b, delta) {
      var f = bldFootprint(b);
      for (var y = b.r; y < b.r + f[1]; y++) for (var x = b.c; x < b.c + f[0]; x++) {
        if (inMap(x, y)) grid[y][x] += delta;
      }
    }
    s.blds.forEach(function (b) { mark(b, 1); });

    function fits(c, r, nf) {
      if (c < 0 || r < 0 || c + nf[0] > MW || r + nf[1] > MH) return false;
      for (var y = r; y < r + nf[1]; y++) for (var x = c; x < c + nf[0]; x++) if (grid[y][x] > 0) return false;
      return true;
    }
    function nearest(b, of, nf) {
      if (fits(b.c, b.r, nf)) return [b.c, b.r];
      // Breadth-first over every anchor on the map. Occupied tiles do not stop the search, so a boxed-in
      //   building can still reach free ground beyond the buildings surrounding it.
      var sc = Math.max(0, Math.min(MW - 1, Math.round(b.c) || 0));
      var sr = Math.max(0, Math.min(MH - 1, Math.round(b.r) || 0));
      var queue = [[sc, sr]], seen = {};
      seen[key(sc, sr)] = 1;
      var best = null, bestDist = Infinity, bestOverlap = -1;
      for (var h = 0; h < queue.length; h++) {
        var c = queue[h][0], r = queue[h][1];
        if (fits(c, r, nf)) {
          var dx = (c + nf[0] / 2) - (b.c + of[0] / 2), dy = (r + nf[1] / 2) - (b.r + of[1] / 2);
          var dist = dx * dx + dy * dy;
          var overlap = Math.max(0, Math.min(c + nf[0], b.c + of[0]) - Math.max(c, b.c)) *
                        Math.max(0, Math.min(r + nf[1], b.r + of[1]) - Math.max(r, b.r));
          if (dist < bestDist || (dist === bestDist && overlap > bestOverlap)) {
            best = [c, r]; bestDist = dist; bestOverlap = overlap;
          }
        }
        var ns = neighbors4(c, r);
        for (var i = 0; i < ns.length; i++) {
          var n = ns[i], k = key(n[0], n[1]);
          if (inMap(n[0], n[1]) && !seen[k]) { seen[k] = 1; queue.push(n); }
        }
      }
      return best;
    }
    function migrate(b) {
      var of = bldFootprint(b), nf = footprint(b.type, "s");
      if (of[0] === nf[0] && of[1] === nf[1]) { b.dir = "s"; delete b.legacyTiles; return; }
      mark(b, -1);
      var spot = nearest(b, of, nf);
      if (spot) {
        b.c = spot[0]; b.r = spot[1];
        delete b.legacyTiles;
      } else {
        b.legacyTiles = true;
      }
      b.dir = "s";
      mark(b, 1);
    }
    var fallbacks = 0;
    s.blds.forEach(function (b) {
      if (!b.legacyTiles && (!b.dir || b.dir === "s")) { b.dir = "s"; return; }
      migrate(b);
      if (b.legacyTiles) fallbacks++;
    });
    // Moving a later building can free a spot for an earlier one that found none.
    if (fallbacks) s.blds.forEach(function (b) { if (b.legacyTiles) migrate(b); });
  }
  function load() {
    if (qs.get("reset") === "1") { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} return null; }
    try {
      var j = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (j && j.S && (j.S.v === 1 || j.S.v === 2)) {
        stats = Object.assign(stats, j.stats || {});
        ui.tutSkipped = !!j.tutSkipped;
        // Old New Colony saves stored the forced tutSkipped=true; the opening calls use their own flag.
        ui.ncTutSkipped = !!j.ncTutSkipped;
        if (!j.S.step1) j.S.step1 = { active: false, stage: "done", catcherId: null, rocketCaught: true, bannerDismissed: true };
        settleFixedOrientation(j.S);
        (j.S.blds || []).forEach(function (b) { if (ROT.indexOf(b.dir) < 0) b.dir = "s"; normalizeGhSlots(b); if (b.type === "capacitor") { b.energy = Math.max(0, Math.min(CAP_MAX, Number(b.energy) || 0)); } });
        return ensureMarketState(j.S);
      }
    } catch (e) {}
    return null;
  }

  function showTitleScreen() {
    ui.titleOpen = true;
    closeSkillCheck();
    closeBuilderBox();
    closeCatcherPanel();
    closeGh();
    $("app").classList.add("on-title");
    $("title-screen").hidden = false;
    $("t-continue").hidden = !hasSave();
    renderStep1Card();
  }
  function hideTitleScreen() {
    ui.titleOpen = false;
    $("app").classList.remove("on-title");
    $("title-screen").hidden = true;
  }

  function startNewColony() {
    hideTitleScreen();
    $("newdlg").hidden = true;
    $("grok").hidden = true; $("grok-chip").hidden = true; $("orders").hidden = true;
    stats = { roadsBuilt: 0, planted: 0, harvested: 0, chipsMade: 0, shipped: 0, conduits: 0 };
    ui.tutSkipped = true; ui.ncTutSkipped = false; ui.tool = null; tutShown = -1;
    S = freshBlank();
    closeBuilderBox(); closeCatcherPanel(); closeGh();
    syncCrew(); computePower();
    openInspector("setup_touchdown", null, { kicker: "LANDING TELEMETRY", title: "SETUP ROCKET TOUCHDOWN", iconId: "setup_rocket" });
    fitCam(); renderStep1Card(); hud(); save();
  }

  function startSampleColony() {
    hideTitleScreen();
    $("newdlg").hidden = true;
    $("orders").hidden = false;
    stats = { roadsBuilt: 0, planted: 0, harvested: 0, chipsMade: 0, shipped: 0, conduits: 0 };
    ui.tutSkipped = false; ui.tool = null; tutShown = -1;
    S = freshSample();
    syncCrew(); computePower(); closeGh(); fitCam(); renderStep1Card(); hud(); save();
  }

  // ---------- rendering (crispy pixel scaling preserved!) ----------
  var cv = $("world"), ctx = cv.getContext("2d");
  // ---------- Martian ground (pass 3) ----------
  // Procedural, deterministic pixel-art regolith painted once per world pixel from continuous
  // noise in world coordinates, so the playable zone and the land beyond it are one surface
  // with no tile seams or repeats. Cached: the zone at 64 px and 32 px per tile, the surround
  // in 4x4-tile chunks at both scales.
  var soilCache = null;
  var soilCache1x = null;
  var MARS_CHUNK = T * 4;
  var marsChunks = {};
  var marsChunks1x = {};

  function marsHash(ix, iy, s) {
    var h = Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function marsNoise(x, y, s) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    var a = marsHash(ix, iy, s), b = marsHash(ix + 1, iy, s), c = marsHash(ix, iy + 1, s), d = marsHash(ix + 1, iy + 1, s);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function marsFbm(x, y, s) {
    return marsNoise(x, y, s) * 0.56 + marsNoise(x * 2.03 + 17.3, y * 2.03 + 9.1, s + 1) * 0.29 + marsNoise(x * 4.11 + 3.7, y * 4.11 + 5.9, s + 2) * 0.15;
  }
  function marsSmooth(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function marsMix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  // Palette: rust, ochre, dusty sand, dark basalt.
  var MARS_DEEP = [138, 62, 32];
  var MARS_RUST = [176, 84, 42];
  var MARS_OCHRE = [196, 112, 58];
  var MARS_SAND = [208, 136, 80];
  var MARS_BASALT = [104, 56, 40];
  var MARS_HAZE = [58, 32, 24];

  // Craters: a few larger ones out in the surround, small ones and pits scattered over the zone.
  var marsCraters = null;
  function marsCraterList() {
    if (marsCraters) return marsCraters;
    marsCraters = [];
    var W = MW * T, H = MH * T;
    // hand-placed surround craters (tile coords, radius px)
    [[-3.2, 2.5, 58], [27.4, 12.8, 70], [6.5, -3.4, 46], [18.2, 19.1, 64], [-4.5, 14.2, 40], [28.6, 3.1, 36], [11.5, 18.6, 30], [25.8, -2.6, 28]].forEach(function (c) {
      marsCraters.push({ x: c[0] * T, y: c[1] * T, r: c[2] });
    });
    // scattered small craters across zone + surround, on a jittered coarse lattice
    for (var gy = -6; gy < MH / 3 + 6; gy++) for (var gx = -6; gx < MW / 3 + 6; gx++) {
      if (marsHash(gx, gy, 71) < 0.42) continue;
      var cx = (gx + 0.15 + 0.7 * marsHash(gx, gy, 72)) * 3 * T;
      var cy = (gy + 0.15 + 0.7 * marsHash(gx, gy, 73)) * 3 * T;
      var rr = 9 + marsHash(gx, gy, 74) * 15;
      marsCraters.push({ x: cx, y: cy, r: rr });
    }
    return marsCraters;
  }

  // Base colour of the Martian surface at world pixel (x, y), before outside fade.
  function marsColor(x, y) {
    // broad tonal regions: rust <-> ochre
    var broad = marsFbm(x / 420, y / 420, 3);
    var mid = marsFbm(x / 150 + 11, y / 150 + 5, 9);
    var col = marsMix(MARS_DEEP, MARS_RUST, marsSmooth(0.25, 0.6, broad));
    col = marsMix(col, MARS_OCHRE, marsSmooth(0.45, 0.8, broad) * 0.85);
    col = marsMix(col, mid > 0.5 ? MARS_SAND : MARS_DEEP, Math.abs(mid - 0.5) * 0.5);

    // darker basalt patches
    var bas = marsFbm(x / 260 + 31, y / 260 + 23, 21);
    var basT = marsSmooth(0.60, 0.76, bas);
    if (basT > 0) col = marsMix(col, MARS_BASALT, basT * 0.46);

    // dust / sand drift: soft pale streaks stretched along the prevailing wind (x axis, slight slope)
    var wx = x + y * 0.22;
    var drift = marsFbm(wx / 300, y / 70, 33);
    var driftT = marsSmooth(0.56, 0.78, drift) * (1 - basT * 0.7);
    if (driftT > 0) col = marsMix(col, MARS_SAND, driftT * 0.38);

    // dune / ripple texture: faint wind ripples, warped by noise, running across the drift
    var warp = marsFbm(x / 190, y / 190, 41) * 26;
    var rip = Math.sin((y * 0.92 + x * 0.18 + warp) * 0.21);
    var ripMask = marsSmooth(0.35, 0.7, marsFbm(x / 230 + 7, y / 230 + 2, 45));
    var ripAmt = rip * ripMask * 0.045;
    col = [col[0] * (1 + ripAmt), col[1] * (1 + ripAmt), col[2] * (1 + ripAmt * 0.8)];

    // fine regolith grain (per 2px pixel block)
    var bx = Math.floor(x / 2), by = Math.floor(y / 2);
    var grain = marsHash(bx, by, 51);
    var g2 = (grain - 0.5) * 0.075;
    if (grain > 0.975) g2 += 0.05;        // occasional pale grit
    else if (grain < 0.025) g2 -= 0.06;   // occasional dark grit
    col = [col[0] * (1 + g2), col[1] * (1 + g2), col[2] * (1 + g2)];
    return col;
  }

  // Pebbles and rocks: jittered lattice of small stones with a lit top-left and a shadow to the bottom-right.
  var MARS_ROCK_CELL = 22;
  function marsRocks(x, y, col) {
    var cx0 = Math.floor(x / MARS_ROCK_CELL), cy0 = Math.floor(y / MARS_ROCK_CELL);
    for (var gy = cy0 - 1; gy <= cy0 + 1; gy++) for (var gx = cx0 - 1; gx <= cx0 + 1; gx++) {
      var h = marsHash(gx, gy, 61);
      if (h < 0.62) continue;
      var rx = (gx + 0.2 + 0.6 * marsHash(gx, gy, 62)) * MARS_ROCK_CELL;
      var ry = (gy + 0.2 + 0.6 * marsHash(gx, gy, 63)) * MARS_ROCK_CELL;
      var size = h > 0.93 ? 4 : h > 0.8 ? 3 : 2; // px radius-ish
      var dx = x - rx, dy = y - ry;
      // shadow
      var sx = dx - size * 0.7, sy = dy - size * 0.6;
      if (sx * sx + sy * sy * 1.6 < size * size * 0.9) col = marsMix(col, [60, 26, 14], 0.32);
      var d = dx * dx + dy * dy * 1.35;
      if (d < size * size) {
        var lit = (dx + dy) < -size * 0.35;
        col = lit ? marsMix(col, [214, 140, 92], 0.7) : marsMix(col, size >= 4 ? [92, 46, 30] : [112, 56, 34], 0.72);
      }
    }
    return col;
  }

  function marsCratersAt(x, y, col) {
    var list = marsCraterList();
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      var dx = x - c.x, dy = y - c.y;
      if (Math.abs(dx) > c.r * 1.35 || Math.abs(dy) > c.r * 1.35) continue;
      // slightly irregular rim
      var ang = Math.atan2(dy, dx);
      var rr = c.r * (1 + 0.06 * Math.sin(ang * 3 + c.x) + 0.04 * Math.sin(ang * 5 + c.y));
      var d = Math.sqrt(dx * dx + dy * dy * 1.08) / rr;
      if (d > 1.3) continue;
      var big = c.r >= 28;
      var strength = big ? 1 : 0.7;
      var lightSide = (dx + dy) < 0; // light from top-left
      if (d > 1.0) {
        // outer ejecta / rim lip
        var lip = 1 - (d - 1.0) / 0.3;
        col = lightSide ? marsMix(col, [222, 146, 92], 0.22 * lip * strength) : marsMix(col, [70, 30, 16], 0.18 * lip * strength);
      } else if (d > 0.72) {
        // rim wall: lit on the far side, shadowed on the near side
        col = lightSide ? marsMix(col, [60, 26, 14], 0.26 * strength) : marsMix(col, [214, 136, 84], 0.24 * strength);
      } else {
        // bowl floor
        var f = 1 - d / 0.72;
        col = marsMix(col, [92, 40, 22], (0.16 + 0.14 * f) * strength);
        if (!lightSide && d > 0.45) col = marsMix(col, [214, 136, 84], 0.08 * strength);
      }
    }
    return col;
  }

  // Fade for land outside the buildable zone: same terrain, gently darker, settling into a haze.
  function marsOutsideFade(x, y) {
    var W = MW * T, H = MH * T;
    var dx = x < 0 ? -x : x > W ? x - W : 0;
    var dy = y < 0 ? -y : y > H ? y - H : 0;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d <= 0) return 0;
    return 0.10 + 0.40 * marsSmooth(0, 620, d);
  }

  function marsPixel(x, y) {
    var col = marsColor(x, y);
    col = marsCratersAt(x, y, col);
    col = marsRocks(x, y, col);
    var f = marsOutsideFade(x + 1, y + 1);
    if (f > 0) col = marsMix(col, MARS_HAZE, f);
    return col;
  }

  // Paint world rect [wx0, wy0, w, h] into canvas context g at pixel scale s (canvas px per world px), 2px blocks.
  function paintMars(g, wx0, wy0, w, h, s) {
    var cw = Math.round(w * s), ch = Math.round(h * s);
    var im = g.createImageData(cw, ch), d = im.data;
    var blk = Math.max(1, Math.round(2 * s)) ; // block size in canvas px
    var step = blk / s; // world px per block
    for (var py = 0; py < ch; py += blk) {
      var wy = wy0 + (py + blk / 2) / s;
      wy = Math.floor(wy / 2) * 2;
      for (var px = 0; px < cw; px += blk) {
        var wx = wx0 + (px + blk / 2) / s;
        wx = Math.floor(wx / 2) * 2;
        var col = marsPixel(wx, wy);
        var r = Math.max(0, Math.min(255, Math.round(col[0]))), gg = Math.max(0, Math.min(255, Math.round(col[1]))), b = Math.max(0, Math.min(255, Math.round(col[2])));
        for (var yy = py; yy < Math.min(ch, py + blk); yy++) {
          var o = (yy * cw + px) * 4;
          for (var xx = 0; xx < blk && px + xx < cw; xx++, o += 4) { d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255; }
        }
      }
    }
    g.putImageData(im, Math.round(wx0 * s) - Math.round(wx0 * s), Math.round(wy0 * s) - Math.round(wy0 * s));
  }

  function buildSoil() {
    soilCache = document.createElement("canvas"); soilCache.width = MW * T; soilCache.height = MH * T;
    var g = soilCache.getContext("2d"); g.imageSmoothingEnabled = false;
    paintMars(g, 0, 0, MW * T, MH * T, 1);
    soilCache1x = document.createElement("canvas"); soilCache1x.width = MW * 32; soilCache1x.height = MH * 32;
    var g1 = soilCache1x.getContext("2d"); g1.imageSmoothingEnabled = false;
    paintMars(g1, 0, 0, MW * T, MH * T, 0.5);
    marsChunks = {}; marsChunks1x = {};
  }

  function marsChunk(ci, cj, half) {
    var store = half ? marsChunks1x : marsChunks, k = ci + "," + cj;
    if (store[k]) return store[k];
    var s = half ? 0.5 : 1;
    var c = document.createElement("canvas"); c.width = Math.round(MARS_CHUNK * s); c.height = Math.round(MARS_CHUNK * s);
    var g = c.getContext("2d");
    paintMars(g, ci * MARS_CHUNK, cj * MARS_CHUNK, MARS_CHUNK, MARS_CHUNK, s);
    store[k] = c;
    return c;
  }

  function drawOutsideMars(g, v) {
    var half = zoomTier() === 0;
    var wx0 = -cam.x / cam.z, wy0 = -cam.y / cam.z, wx1 = (v[0] - cam.x) / cam.z, wy1 = (v[1] - cam.y) / cam.z;
    var i0 = Math.floor(wx0 / MARS_CHUNK), i1 = Math.floor(wx1 / MARS_CHUNK), j0 = Math.floor(wy0 / MARS_CHUNK), j1 = Math.floor(wy1 / MARS_CHUNK);
    var W = MW * T, H = MH * T;
    for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) {
      var x = i * MARS_CHUNK, y = j * MARS_CHUNK;
      // chunks fully inside the zone are covered by the soil cache
      if (x >= 0 && y >= 0 && x + MARS_CHUNK <= W && y + MARS_CHUNK <= H) continue;
      g.drawImage(marsChunk(i, j, half), x, y, MARS_CHUNK, MARS_CHUNK);
    }
    drawMapEdge(g);
  }

  // Intentional edge of the surveyed build zone: a shallow graded lip with a lit rim and a soft
  // shadow falling outward, slightly uneven, like a cleared landing field rather than a frame.
  function drawMapEdge(g) {
    var W = MW * T, H = MH * T;
    g.save();
    // outward shadow, fading
    for (var i = 7; i >= 0; i--) {
      var o = 2 + i * 3;
      g.fillStyle = "rgba(46, 20, 11," + (0.018 + 0.016 * (7 - i)).toFixed(3) + ")";
      g.fillRect(-o, -o, W + 2 * o, o);                 // top
      g.fillRect(-o, H, W + 2 * o, o);                  // bottom
      g.fillRect(-o, 0, o, H);                          // left
      g.fillRect(W, 0, o, H);                           // right
    }
    // rim: warm lit lip on the top and left, shaded lip on the bottom and right
    g.fillStyle = "rgba(226, 150, 96, 0.42)";
    g.fillRect(0, 0, W, 2); g.fillRect(0, 0, 2, H);
    g.fillStyle = "rgba(62, 26, 13, 0.46)";
    g.fillRect(0, H - 2, W, 2); g.fillRect(W - 2, 0, 2, H);
    // inner graded band, faint
    g.fillStyle = "rgba(70, 30, 15, 0.07)";
    g.fillRect(2, 2, W - 4, 3); g.fillRect(2, H - 5, W - 4, 3);
    g.fillRect(2, 2, 3, H - 4); g.fillRect(W - 5, 2, 3, H - 4);
    // small survey stakes at the four corners
    [[0, 0], [W, 0], [0, H], [W, H]].forEach(function (p) {
      g.fillStyle = "rgba(40, 18, 10, 0.55)"; g.fillRect(p[0] - 4, p[1] - 4, 9, 9);
      g.fillStyle = "#d9b27a"; g.fillRect(p[0] - 3, p[1] - 3, 6, 6);
      g.fillStyle = "#8a5a2c"; g.fillRect(p[0] - 1, p[1] - 1, 3, 3);
    });
    g.restore();
  }

  function resize() {
    var dpr = window.devicePixelRatio || 1;
    cv.width = Math.max(1, Math.round(cv.clientWidth * dpr)); cv.height = Math.max(1, Math.round(cv.clientHeight * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false;
  }
  function viewSize() { return [cv.clientWidth, cv.clientHeight]; }
  // Crisp pixel-grid zoom (Dec 23): every zoom tier draws Lilah's sprites at an exact integer
  // device-pixel multiple of their native pixel grid, so 1x MAP is as sharp as 2x INTERIOR.
  //   1x MAP      -> 32 * k device px per tile (k = largest integer that fits the whole 24x16 board; >= 1)
  //   2x INTERIOR -> 64 * k device px per tile, k chosen near 2x DPR (128 CSS px tiles at DPR 1)
  //   4x DETAIL   -> 128 * k device px per tile, twice the 2x tile size
  // cam.z is derived from the device tile size, and cam.x/cam.y snap to whole device pixels.
  var zoomTierCur = 0;
  function dprOf() { return window.devicePixelRatio || 1; }
  function tileDevForTier(tier) {
    var dpr = dprOf(), v = viewSize();
    if (tier <= 0) {
      var aw = v[0] * dpr, ah = v[1] * dpr;
      var k = Math.floor(Math.min(aw / (MW * 32), ah / (MH * 32)));
      return 32 * Math.max(1, k);
    }
    var k2 = Math.max(1, Math.round(2 * dpr));
    return tier >= 2 ? 128 * k2 : 64 * k2;
  }
  function applyTierScale(tier) {
    zoomTierCur = Math.max(0, Math.min(2, tier | 0));
    cam.z = tileDevForTier(zoomTierCur) / (T * dprOf());
  }
  function snapCam() {
    var dpr = dprOf();
    cam.x = Math.round(cam.x * dpr) / dpr;
    cam.y = Math.round(cam.y * dpr) / dpr;
  }
  function fitCam() {
    wcCamLoose = null; wcPan = null;
    if (ui.insp) { wcFit = null; wcFitPending = true; }
    applyTierScale(0);
    var v = viewSize();
    var leftPad = 12, rightPad = 12, topPad = 8, botPad = 8;
    var aw = v[0] - leftPad - rightPad, ah = v[1] - topPad - botPad;
    // Pass 3: on a small window the 1x tier can be wider than the view; shrink just enough to fit.
    var fitZ = Math.min(aw / (MW * T), ah / (MH * T));
    if (fitZ > 0 && cam.z > fitZ) cam.z = fitZ;
    cam.x = leftPad + (aw - MW * T * cam.z) / 2;
    cam.y = topPad + (ah - MH * T * cam.z) / 2;
    snapCam();
    updateZoomPill();
  }
  // Pass 3 pan limits. The build zone can never be flung off-screen or pinned against an edge:
  //  - zone smaller than the view: it stays fully on screen, and can slide within the spare room
  //    (kept at least CAM_INSET px from the window edge when there is room);
  //  - zone larger than the view: an edge can be pulled in far enough to see a margin of the
  //    surrounding terrain, but a generous part of the zone always stays on screen.
  var CAM_INSET = 12;
  function clampCamAxis(pos, view, size) {
    var lo, hi;
    if (size <= view) {
      var inset = Math.min(CAM_INSET, (view - size) / 2);
      lo = inset; hi = view - size - inset;
    } else {
      var margin = Math.round(Math.min(220, Math.max(72, view * 0.18)));
      var keep = Math.min(size, Math.max(160, view * 0.45));
      hi = Math.max(margin, view - keep);
      lo = Math.min(view - size - margin, keep - size);
      if (lo > hi) return (view - size) / 2;
    }
    return Math.min(hi, Math.max(lo, pos));
  }
  function clampCam() {
    var v = viewSize(), w = MW * T * cam.z, h = MH * T * cam.z;
    var nx = clampCamAxis(cam.x, v[0], w), ny = clampCamAxis(cam.y, v[1], h);
    // Preserve a camera position chosen to uncover a building; don't snap back when closing its card.
    function keep(pos, normal, allowed) {
      if (!allowed || pos === normal) return normal;
      if (pos >= allowed[0] && pos <= allowed[1]) return pos;
      var edge = pos < allowed[0] ? allowed[0] : allowed[1];
      return Math.abs(edge - pos) < Math.abs(normal - pos) ? edge : normal;
    }
    cam.x = keep(cam.x, nx, wcCamLoose && wcCamLoose.x);
    cam.y = keep(cam.y, ny, wcCamLoose && wcCamLoose.y);
    snapCam();
  }
  function screenToTile(sx, sy) { return [Math.floor((sx - cam.x) / (T * cam.z)), Math.floor((sy - cam.y) / (T * cam.z))]; }
  function zoomTier() { return zoomTierCur; }
  function updateZoomPill() {
    var pill = $("zoom-pill"), txt = $("zoom-tier-txt");
    var zt = zoomTier();
    if (pill && txt) {
      txt.textContent = zt === 2 ? "4× DETAIL" : zt === 1 ? "2× INTERIOR" : "1× MAP";
      pill.classList.toggle("z1", zt === 1);
      pill.classList.toggle("z2", zt === 2);
    }
    if ($("b-zout")) $("b-zout").disabled = (zt <= 0);
    if ($("b-zin")) $("b-zin").disabled = (zt >= 2);
  }
  function setZoomTier(tier, focusTile) {
    wcCamLoose = null; wcPan = null;
    if (ui.insp) { wcFit = null; wcFitPending = true; }
    var v = viewSize();
    if (tier <= 0) { fitCam(); updateZoomPill(); return; }
    var wx = (v[0] / 2 - cam.x) / cam.z, wy = (v[1] / 2 - cam.y) / cam.z;
    applyTierScale(tier >= 2 ? 2 : 1);
    if (focusTile) {
      cam.x = v[0] / 2 - focusTile[0] * T * cam.z;
      cam.y = v[1] / 2 - focusTile[1] * T * cam.z;
    } else {
      cam.x = v[0] / 2 - wx * cam.z; cam.y = v[1] / 2 - wy * cam.z;
    }
    clampCam();
    updateZoomPill();
  }
  function stepZoomTier(delta, sx, sy) {
    wcCamLoose = null; wcPan = null;
    if (ui.insp) { wcFit = null; wcFitPending = true; }
    var cur = zoomTier();
    var next = Math.max(0, Math.min(2, cur + (delta > 0 ? 1 : -1)));
    if (next === cur) return false;
    if (next <= 0) { fitCam(); return true; }
    if (sx != null && sy != null) {
      var wx = (sx - cam.x) / cam.z, wy = (sy - cam.y) / cam.z;
      applyTierScale(next);
      cam.x = sx - wx * cam.z; cam.y = sy - wy * cam.z; clampCam();
      updateZoomPill();
    } else {
      var focus = null;
      if (ui.insp && ui.insp.id != null) {
        var ib = S.blds.filter(function (x) { return x.id === ui.insp.id; })[0];
        if (ib) { var fi = bldFootprint(ib); focus = [ib.c + fi[0] / 2, ib.r + fi[1] / 2]; }
      }
      setZoomTier(next, focus);
    }
    return true;
  }

  function drawSetupRocket(g) {
    if (!S.setupRocket) return;
    var sr = S.setupRocket;
    var x = sr.c * T, y = sr.r * T, w = 2 * T, h = 2 * T;
    if (sr.state === "descending") {
      // Pure top-down landing zone indicator on the main map (angled descent plays in right side panel)
      var k = Math.max(0, Math.min(1, sr.k || 0));
      var pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.01);
      var cx = x + T, cy = y + T;
      g.save();
      g.fillStyle = "rgba(111, 232, 255, " + (0.08 + 0.08 * pulse) + ")";
      g.fillRect(x + 4, y + 4, w - 8, h - 8);
      drawCornerBrackets(g, x + 4, y + 4, w - 8, h - 8, "#6fe8ff");
      // Converging radar lock ring
      var rOuter = Math.max(12, Math.round((1 - k) * 52 + 12));
      g.strokeStyle = "rgba(255, 200, 102, " + (0.55 + 0.35 * pulse) + ")";
      g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy, rOuter, 0, Math.PI * 2); g.stroke();
      // Top-down retro-thruster wash glow as lander nears surface
      if (k > 0.45) {
        var wash = (k - 0.45) / 0.55;
        g.fillStyle = "rgba(255, 165, 74, " + (0.32 * wash) + ")";
        g.beginPath(); g.arc(cx, cy, Math.round(14 + wash * 32), 0, Math.PI * 2); g.fill();
      }
      // Center crosshair dot
      g.fillStyle = "#ffe58a";
      g.fillRect(cx - 3, cy - 3, 6, 6);
      g.restore();
      return;
    }
    // Landed: pure top-down motherboard sprite centered in the 2x2 landing zone
    var tdImg = A.tdBuilding("setup_rocket", zoomTier());
    g.drawImage(tdImg, Math.round(x + T * 0.5), Math.round(y + T * 0.5), T, T);
  }

  function rocketAnimState() {
    var rk = S.rocket;
    if (rk.state === "away" || rk.state === "orbit") return { visible: false, off: 0, flame: false, fade: 0 };
    var off = 0, flame = false, fade = 1;
    if (rk.state === "launching") { off = -rk.k * rk.k * 640; flame = true; fade = 1 - Math.max(0, rk.k - 0.65) / 0.35; }
    else if (rk.state === "launch_hold") { off = Math.sin(performance.now() * 0.04) * 1.5; flame = true; fade = 1; }
    else if (rk.state === "landing") { off = -(1 - rk.k) * (1 - rk.k) * 640; flame = true; fade = Math.min(1, rk.k / 0.35); }
    else if (rk.state === "approaching") { off = -(1 - rk.k) * (1 - rk.k) * 520; flame = true; fade = Math.min(1, rk.k / 0.25); }
    else if (rk.state === "catch_hover") { off = -56 + Math.sin(S.t * 0.009) * 5; flame = true; fade = 1; }
    else if (rk.state === "catching") { off = -(1 - rk.k) * 56; flame = rk.k < 0.55; fade = 1; }
    return { visible: true, off: off, flame: flame, fade: Math.max(0, fade) };
  }

  function drawStarshipWithFlame(g, rx, ry, anim) {
    if (!anim.visible) return;
    var starshipKey = !A.isFallback("rocket_starship") ? "rocket_starship" : "prop_rocket";
    var flameFrame = (Math.floor(performance.now() / 90) % 2) === 0 ? "fx_launch_flame_01" : "fx_launch_flame_02";
    g.save();
    g.globalAlpha *= anim.fade;
    // Launch / retro-burn flame BEHIND rocket at exact alignment (rocket_x, rocket_y + 136)
    if (anim.flame) {
      if (!A.isFallback(flameFrame)) {
        g.drawImage(A.get(flameFrame), Math.round(rx), Math.round(ry + 136), 96, 96);
      } else {
        g.fillStyle = "rgba(255, 145, 45, 0.85)";
        g.fillRect(Math.round(rx + 34), Math.round(ry + 140), 28, 34);
        g.fillStyle = "rgba(255, 232, 140, 0.92)";
        g.fillRect(Math.round(rx + 40), Math.round(ry + 140), 16, 22);
      }
    }
    g.drawImage(A.get(starshipKey), Math.round(rx), Math.round(ry), 96, 160);
    g.restore();
  }

  function drawCatcherAndStarship(g, b) {
    var padX = b.c * T, padY = b.r * T;
    var anim = rocketAnimState();
    var rocketX = padX + 48;
    var rocketY = padY - 42 + anim.off;
    var armsVal = b.arms == null ? 0 : b.arms;
    var closed = armsVal >= 0.45;
    var useLilah = !A.isFallback("catcher_tower_base");

    if (useLilah) {
      // Exact Lilah sprite alignment & sandwich draw order:
      // bldg_landing_pad (drawn before this) -> catcher_tower_base ->
      //   [if open]   catcher_arm_back_open -> flame -> rocket_starship -> catcher_arm_front_open
      //   [if closed] catcher_arm_back_closed -> flame -> rocket_starship -> catcher_arm_front_closed
      // -> fx_catch_sparks_01/02
      // The near (lower, camera-side) chopstick is always drawn above the rocket and flame.
      g.drawImage(A.get("catcher_tower_base"), Math.round(padX), Math.round(padY - 64), 192, 256);

      if (!closed) {
        // Open / opening / closing (arms < 0.45): far (upper) arm behind the rocket,
        // near (lower, camera-side) arm in front of the rocket AND its flame.
        var splitOpen = !A.isFallback("catcher_arm_back_open") && !A.isFallback("catcher_arm_front_open");
        if (splitOpen) {
          g.drawImage(A.get("catcher_arm_back_open"), Math.round(padX), Math.round(padY - 64), 192, 256);
        } else if (!A.isFallback("catcher_arms_open")) {
          g.drawImage(A.get("catcher_arms_open"), Math.round(padX), Math.round(padY - 64), 192, 256);
        }
        drawStarshipWithFlame(g, rocketX, rocketY, anim);
        if (splitOpen) {
          g.drawImage(A.get("catcher_arm_front_open"), Math.round(padX), Math.round(padY - 64), 192, 256);
        }
      } else {
        if (!A.isFallback("catcher_arm_back_closed")) {
          g.drawImage(A.get("catcher_arm_back_closed"), Math.round(padX), Math.round(padY - 64), 192, 256);
        }
        drawStarshipWithFlame(g, rocketX, rocketY, anim);
        if (!A.isFallback("catcher_arm_front_closed")) {
          g.drawImage(A.get("catcher_arm_front_closed"), Math.round(padX), Math.round(padY - 64), 192, 256);
        } else if (!A.isFallback("catcher_arms_closed")) {
          g.drawImage(A.get("catcher_arms_closed"), Math.round(padX), Math.round(padY - 64), 192, 256);
        }
      }

      // Catch sparks (128x64) at exact alignment (pad_x + 32, pad_y - 20)
      if (towerSparks > 0 || catchFlash > 0) {
        var sparkFrame = (Math.floor(performance.now() / 80) % 2) === 0 ? "fx_catch_sparks_01" : "fx_catch_sparks_02";
        if (!A.isFallback(sparkFrame)) {
          g.drawImage(A.get(sparkFrame), Math.round(padX + 32), Math.round(padY - 20), 128, 64);
        }
      }
      return;
    }

    // Procedural crisp pixel fallback if Lilah's PNGs are not present
    var powered = isPowered(b);
    var tx = padX + 10, ty = padY - 34, tw = 30, th = 196;
    g.fillStyle = "rgba(35, 15, 7, 0.45)"; g.fillRect(tx + 8, ty + 14, tw, th - 6);
    g.fillStyle = "#2a1a14"; g.fillRect(tx - 2, ty - 2, tw + 4, th + 4);
    g.fillStyle = "#5a616a"; g.fillRect(tx, ty, tw, th);
    g.fillStyle = "#8d959e";
    for (var sy = ty + 6; sy < ty + th - 10; sy += 18) {
      g.fillRect(tx + 2, sy, tw - 4, 3); g.fillRect(tx + 4, sy + 6, 4, 8); g.fillRect(tx + tw - 8, sy + 6, 4, 8);
    }
    var beaconCol = powered ? "#6fe8ff" : "#ff5a3a";
    g.fillStyle = "#2a1a14"; g.fillRect(tx + 10, ty - 12, 10, 12);
    g.fillStyle = beaconCol; g.fillRect(tx + 12, ty - 10, 6, 6);

    var armY = padY + 36;
    var spread = Math.round(40 - armsVal * 24);
    // Upper arm behind rocket
    g.fillStyle = "#2a1a14"; g.fillRect(tx + tw - 2, armY - spread, 106, 12);
    g.fillStyle = "#c9ced4"; g.fillRect(tx + tw, armY - spread + 2, 102, 8);
    g.fillStyle = powered ? "#6fe8ff" : "#a06040"; g.fillRect(tx + tw + 88, armY - spread + 3, 10, 6);
    drawStarshipWithFlame(g, rocketX, rocketY, anim);
    // Lower arm in front of rocket
    g.fillStyle = "#2a1a14"; g.fillRect(tx + tw - 2, armY + spread + 18, 106, 12);
    g.fillStyle = "#c9ced4"; g.fillRect(tx + tw, armY + spread + 20, 102, 8);
    g.fillStyle = powered ? "#6fe8ff" : "#a06040"; g.fillRect(tx + tw + 88, armY + spread + 21, 10, 6);
  }

  // Dynamic port plugs (Dec 23): draw port_plug_<dir> underlays on a building footprint's perimeter
  //   tiles, one per outward edge that faces a copper conduit or another building/setup rocket tile
  //   (same adjacency rule conduits use in conduitKey). Call BEFORE the building sprite so the plug
  //   sits under it. setup_rocket itself never gets plugs.
  // Playtest fix 5: plugs only on declared port edges of the building.
  function portNeighborLinks(nx, ny, edge, b, tx_, ty_) {
    if (b && PORT_DEFS[b.type] && !bldHasPort(b, tx_, ty_, edge)) return false;
    if (S.conduits[key(nx, ny)]) return true;
    var nb = bldAt(nx, ny);
    if (nb && nb.type !== "conduit") return true;
    if (onSetupRocket(nx, ny)) return true;
    return false;
  }
  function drawPortPlugs(g, bc, br, bw, bh, kind, zt, dir) {
    if (kind === "setup_rocket" || kind === "conduit") return;
    var dirs = [["n", 0, -1], ["e", 1, 0], ["s", 0, 1], ["w", -1, 0]];
    for (var ty = br; ty < br + bh; ty++) for (var tx = bc; tx < bc + bw; tx++) {
      for (var i = 0; i < 4; i++) {
        var d = dirs[i][0];
        var outward = (d === "n" && ty === br) || (d === "s" && ty === br + bh - 1) || (d === "w" && tx === bc) || (d === "e" && tx === bc + bw - 1);
        if (!outward) continue;
        if (!portNeighborLinks(tx + dirs[i][1], ty + dirs[i][2], d, { type: kind, c: bc, r: br, dir: dir || "s" }, tx, ty)) continue;
        var plug = A.tdPortPlug(d, zt);
        if (plug) g.drawImage(plug, tx * T, ty * T, T, T);
      }
    }
  }

  // ---------- Pass 2: Living Greenhouse (empty base + per-bed crop overlays) ----------
  // The Greenhouse panel has 5 beds, 1-to-1 with the 5 planter boxes in the Living Greenhouse v2 sprite.
  //   Slot/bed: 0 top-left, 1 bottom-left, 2 top-center, 3 top-right, 4 bottom-right.
  // Bed rects [x, y, w, h] in sprite pixels of the matching overlay (padded a little past the crop pixels).
  var GH_BEDS = {
    0: { w: 96, h: 64, beds: [[19, 14, 14, 14], [19, 33, 14, 18], [39, 14, 17, 14], [62, 14, 14, 14], [62, 33, 14, 18]] },
    1: { w: 192, h: 128, beds: [[33, 21, 33, 34], [33, 67, 33, 34], [78, 23, 34, 32], [124, 21, 34, 34], [124, 67, 34, 34]] },
    2: { w: 384, h: 256, beds: [[67, 44, 63, 64], [67, 136, 63, 64], [158, 48, 64, 60], [251, 44, 63, 64], [251, 136, 63, 64]] }
  };
  // Slot stage -> overlay stage: null = empty, 1 = sprouts, 2 = leafy, 3 or 4 (ripe) = harvest-ready.
  function ghSlotOverlayStage(s) {
    if (!s) return 0;
    if (s.stage <= 1) return 1;
    if (s.stage === 2) return 2;
    return 3;
  }
  function ghBedStages(b) {
    var out = [0, 0, 0, 0, 0];
    if (!b || !b.slots) return out;
    normalizeGhSlots(b);
    b.slots.forEach(function (s, i) {
      if (i > 4) return;
      out[i] = Math.max(out[i], ghSlotOverlayStage(s));
    });
    return out;
  }
  // Playtest fix 2: Stage 3 (harvest-ready) foliage may spill over the planter rims. For each bed, the
  //   spillover source rect reaches the midpoint of the gap to each neighbouring bed (so two neighbouring
  //   beds never draw each other's spillover) and a generous margin on outer / vestibule edges.
  var GH_BED_NB = [
    { r: 2, b: 1 },
    { t: 0, r: 4 },
    { l: 0, r: 3 },
    { l: 2, b: 4 },
    { t: 3, l: 1 }
  ];
  function ghSpillRect(spec, k) {
    var beds = spec.beds, bd = beds[k], nb = GH_BED_NB[k];
    var x0 = bd[0], y0 = bd[1], x1 = bd[0] + bd[2], y1 = bd[1] + bd[3];
    var mx = bd[2] * 0.5, my = bd[3] * 0.5;
    var L = nb.l != null ? (beds[nb.l][0] + beds[nb.l][2] + x0) / 2 : x0 - mx;
    var R = nb.r != null ? (x1 + beds[nb.r][0]) / 2 : x1 + mx;
    var Tp = nb.t != null ? (beds[nb.t][1] + beds[nb.t][3] + y0) / 2 : y0 - my;
    var Bt = nb.b != null ? (y1 + beds[nb.b][1]) / 2 : y1 + my;
    L = Math.max(0, L); Tp = Math.max(0, Tp); R = Math.min(spec.w, R); Bt = Math.min(spec.h, Bt);
    return [L, Tp, R - L, Bt - Tp];
  }
  // Draw AFTER the bldg_greenhouse_empty base sprite, same footprint rect, clipped per bed.
  function drawGreenhouseCrops(g, b, zt, alpha, fullSize) {
    if (!b || b.type !== "greenhouse") return;
    var stages = ghBedStages(b);
    if (!stages.some(function (s) { return s > 0; })) return;
    var tier = zt >= 2 ? 2 : zt >= 1 ? 1 : 0;
    // Crops are laid out in the unrotated "s" frame; drawBuilding rotates the canvas with the sprite.
    var spec = GH_BEDS[tier], base = baseFootprint("greenhouse");
    var dx = b.c * T, dy = b.r * T, dw = base[0] * T, dh = base[1] * T;
    g.save();
    if (!fullSize && isFittedFallback(b)) {
      var d = bldDrawRect(b);
      dx = d[0]; dy = d[1]; dw = d[2]; dh = d[3];
      g.beginPath(); g.rect(dx, dy, dw, dh); g.clip();
    }
    if (alpha != null) g.globalAlpha = alpha;
    g.imageSmoothingEnabled = false;
    for (var k = 0; k < 5; k++) {
      if (!stages[k]) continue;
      var img = A.tdGreenhouseCrops(stages[k], zt);
      if (!img) continue;
      var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
      var bd = stages[k] >= 3 ? ghSpillRect(spec, k) : spec.beds[k];
      var fx = iw / spec.w, fy = ih / spec.h;   // 1 if the overlay is the tier's own size, else fallback rescale
      var sx = bd[0] * fx, sy = bd[1] * fy, sw = bd[2] * fx, sh = bd[3] * fy;
      g.drawImage(img, sx, sy, sw, sh, dx + sx / iw * dw, dy + sy / ih * dh, sw / iw * dw, sh / ih * dh);
    }
    g.restore();
  }

  // ---------- Top-Down Starship v3 on the main-map Rocket Catcher ----------
  // Anchor (dx, dy) from the 3x3 catcher top-left, in 1x sprite px (32 px per tile): (42, 32).
  // The same point is (84, 64) at 2x and (168, 128) at 4x, so in world px it is always
  // (42 / 32) * T, (32 / 32) * T = (84, 64) with T = 64, at every zoom tier.
  var STARSHIP_ANCHOR = [42, 32];
  // Which top-down Starship (if any) sits on this pad right now, following S.rocket.state.
  function topdownStarshipFor(b) {
    if (!S || !S.rocket) return null;
    var host = catcherBld() || padBld();
    if (!host || host.id !== b.id) return null;
    var st = S.rocket.state, anim = rocketAnimState();
    if (st === "landed") return { burn: false, fade: 1 };
    if (st === "catching") return anim.flame ? { burn: true, fade: 1 } : { burn: false, fade: 1 };
    if (st === "approaching" || st === "catch_hover" || st === "launch_hold" || st === "launching" || st === "landing") {
      return anim.fade > 0.02 ? { burn: true, fade: anim.fade } : null;
    }
    return null; // away / orbit
  }
  function drawTopdownStarship(g, b, zt) {
    var s = topdownStarshipFor(b);
    if (!s) return;
    var img = A.tdStarship(s.burn, zt);
    if (!img) return;
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    // Starship is 1 tile wide: 32 px at 1x, 64 at 2x, 128 at 4x. Use the image's own tier so a
    // lower-tier stand-in still draws exactly 1 tile: (img px / tilePxForTier) * T.
    var own = iw >= 128 ? 128 : iw >= 64 ? 64 : 32;
    var dw = (iw / own) * T, dh = (ih / own) * T;
    var dx = b.c * T + (STARSHIP_ANCHOR[0] / 32) * T, dy = b.r * T + (STARSHIP_ANCHOR[1] / 32) * T;
    g.save();
    g.imageSmoothingEnabled = false;
    if (s.fade < 1) g.globalAlpha *= s.fade;
    g.drawImage(img, Math.round(dx), Math.round(dy), dw, dh);
    g.restore();
  }

  function drawBuilding(g, b, alpha) {
    var f = bldFootprint(b), zt = zoomTier();
    g.save(); if (alpha != null) g.globalAlpha = alpha;
    if (b.type === "conduit") {
      drawConduit(g, b.c, b.r);
    } else {
      drawPortPlugs(g, b.c, b.r, f[0], f[1], b.type, zt, b.dir);
      var fitted = isFittedFallback(b);
      g.save();
      if (fitted) {
        var fr = bldDrawRect(b);
        g.beginPath(); g.rect(fr[0], fr[1], fr[2], fr[3]); g.clip();
        g.translate(fr[0], fr[1]); g.scale(fr[2] / (baseFootprint(b.type)[0] * T), fr[3] / (baseFootprint(b.type)[1] * T));
        g.translate(-b.c * T, -b.r * T);
      }
      drawEntranceAprons(g, b);
      g.restore();
      var tdImg = A.tdBuilding(tdBaseIdForType(b.type, b), zt);
      // Rotate the top-down sprite (and greenhouse crops) with b.dir around the footprint center.
      var rotated = beginBldRotation(g, b);
      drawTdSprite(g, tdImg, b);
      if (b.type === "greenhouse") drawGreenhouseCrops(g, b, zt, alpha);
      if (rotated) g.restore();
      if (alpha == null && zt >= 1 && (b.type === "habitat" || b.type === "greenhouse")) {
        g.save();
        if (fitted) {
          var ir = bldDrawRect(b);
          g.beginPath(); g.rect(ir[0], ir[1], ir[2], ir[3]); g.clip();
          g.translate(ir[0], ir[1]); g.scale(ir[2] / (baseFootprint(b.type)[0] * T), ir[3] / (baseFootprint(b.type)[1] * T));
          g.translate(-b.c * T, -b.r * T);
        }
        astroInterior.forEach(function (a) {
          if (a.bldId === b.id) drawAstronautSprite(g, a, zt);
        });
        g.restore();
      }
      if (b.type === "capacitor" && (b.energy || 0) > 0) {
        var frac = Math.max(0, Math.min(1, (b.energy || 0) / CAP_MAX));
        var bw = T - 12, bx = b.c * T + 6, by = (b.r + 1) * T - 8;
        g.fillStyle = "rgba(14, 10, 8, 0.85)"; g.fillRect(bx - 1, by - 1, bw + 2, 6);
        g.fillStyle = frac >= 1 ? "#7ef0a2" : "#6fe8ff";
        g.fillRect(bx, by, Math.max(2, Math.round(bw * frac)), 4);
      }
    }
    // Pure top-down pad beacon / activity indicator on main map (angled rocket cinematics play in right side panel)
    if ((b.type === "catcher" || b.type === "pad") && S && S.rocket) {
      var rks = S.rocket.state;
      var activeManeuver = rks === "approaching" || rks === "catch_hover" || rks === "catching" || rks === "launching" || rks === "launch_hold" || rks === "landing";
      if (activeManeuver) {
        var rcx = (b.c + f[0] / 2) * T, rcy = (b.r + f[1] / 2) * T;
        var rp = 0.5 + 0.5 * Math.sin(performance.now() * 0.012);
        var hot = rks === "launching" || rks === "launch_hold" || rks === "catching";
        g.save();
        drawCornerBrackets(g, b.c * T + 4, b.r * T + 4, f[0] * T - 8, f[1] * T - 8, hot ? "#ffb347" : "#6fe8ff");
        g.strokeStyle = hot ? ("rgba(255, 179, 71, " + (0.55 + 0.35 * rp) + ")") : ("rgba(111, 232, 255, " + (0.55 + 0.35 * rp) + ")");
        g.lineWidth = 2.5;
        g.beginPath(); g.arc(rcx, rcy, Math.round(20 + rp * 18), 0, Math.PI * 2); g.stroke();
        if (hot || rks === "catch_hover") {
          g.fillStyle = "rgba(255, 152, 62, " + (0.18 + 0.14 * rp) + ")";
          g.beginPath(); g.arc(rcx, rcy, 22, 0, Math.PI * 2); g.fill();
        }
        g.restore();
      }
    }
    // Starship v3 drawn right on top of the catcher sprite and its activity beacon
    // (closed chopsticks = cradled, open = burning descent/ascent)
    if ((b.type === "catcher" || b.type === "pad") && alpha == null) drawTopdownStarship(g, b, zt);
    g.restore();
    if (ui.slice !== "power" && b.type !== "solar" && b.type !== "conduit" && !isPowered(b)) {
      var bx = (b.c + f[0]) * T - 22, by = b.r * T + 6;
      g.fillStyle = "#2a1a14"; g.fillRect(bx, by, 16, 16); g.fillStyle = "#ff5a3a"; g.fillRect(bx + 2, by + 2, 12, 12);
      g.fillStyle = "#fff"; g.beginPath(); g.moveTo(bx + 9, by + 3); g.lineTo(bx + 5, by + 9); g.lineTo(bx + 8, by + 9); g.lineTo(bx + 7, by + 13); g.lineTo(bx + 11, by + 7); g.lineTo(bx + 8, by + 7); g.closePath(); g.fill();
    }
  }
  // Playtest fix 5: declared power ports per building, [dc, dr, outward edge] from the footprint origin.
  //   Listed for the default "s" facing; bldHasPort() rotates them with b.dir. Chamfered corner tiles / portless walls are not listed, so a conduit
  //   running past them stays a clean straight / bend / endcap. Read from Lilah's port sprites:
  //   Rocket Catcher & Landing Pad: middle tile of each side. Habitat: N-middle, W-middle, E-middle (south = airlock stairs).
  //   Solar: every outer edge. Greenhouse: N-middle + both west and east tiles. TerraFab: all north tiles, S-left, S-right, both west and east tiles.
  var PORT_DEFS = {
    catcher: [[1, 0, "n"], [2, 1, "e"], [1, 2, "s"], [0, 1, "w"]],
    pad: [[1, 0, "n"], [2, 1, "e"], [1, 2, "s"], [0, 1, "w"]],
    habitat: [[1, 0, "n"], [2, 1, "e"], [0, 1, "w"]],
    solar: [[0, 0, "n"], [1, 0, "n"], [0, 1, "s"], [1, 1, "s"], [0, 0, "w"], [0, 1, "w"], [1, 0, "e"], [1, 1, "e"]],
    capacitor: [[0, 0, "n"], [0, 0, "e"], [0, 0, "s"], [0, 0, "w"]],
    greenhouse: [[1, 0, "n"], [0, 0, "w"], [0, 1, "w"], [2, 0, "e"], [2, 1, "e"]],
    terrafab: [[0, 0, "n"], [1, 0, "n"], [2, 0, "n"], [0, 1, "s"], [2, 1, "s"], [0, 0, "w"], [0, 1, "w"], [2, 0, "e"], [2, 1, "e"]]
  };
  function bldHasPort(b, tc, tr, edge) {
    var defs = PORT_DEFS[b.type];
    if (!defs) return true;
    var base = baseFootprint(b.type);
    for (var i = 0; i < defs.length; i++) {
      var p = rotateLocalTile(defs[i][0], defs[i][1], defs[i][2], base[0], base[1], b.dir || "s");
      if (b.c + p[0] === tc && b.r + p[1] === tr && p[2] === edge) return true;
    }
    return false;
  }
  // Does the neighbouring tile (nc, nr) link back toward the conduit on its "edge" side?
  function portEdgeLinks(nc, nr, edge) {
    if (S.conduits[key(nc, nr)]) return true;
    if (onSetupRocket(nc, nr)) return true;
    var b = bldAt(nc, nr);
    return !!(b && b.type !== "conduit" && bldHasPort(b, nc, nr, edge));
  }
  function conduitAt(c, r) { if (S.conduits[key(c, r)]) return true; var b = bldAt(c, r); return !!(b && b.type === "solar"); }
  function isBldEdge(c, r) { var b = bldAt(c, r); return !!(b && b.type !== "solar") || onSetupRocket(c, r); }
  function conduitKey(c, r) {
    var n = portEdgeLinks(c, r - 1, "s");
    var e = portEdgeLinks(c + 1, r, "w");
    var s = portEdgeLinks(c, r + 1, "n");
    var w = portEdgeLinks(c - 1, r, "e");
    return mask4ToKey(n, e, s, w);
  }
  function drawConduit(g, c, r) {
    var x = c * T, y = r * T;
    var mk = conduitKey(c, r);
    g.drawImage(A.tdConduit(mk, zoomTier()), x, y, T, T);
  }
  var ART_BEDS = { s: [26, 74, 118], n: [30, 78, 122], e: [34, 82, 124], w: [28, 76, 118] };
  function artBeds(dir) {
    var xs = ART_BEDS[dir] || ART_BEDS.s, out = [];
    [19, 48].forEach(function (y) { xs.forEach(function (x) { out.push([x, y, 42, 27]); }); });
    return out;
  }
  function drawGhCrops(g, b) {
    if (!isFittedFallback(b)) { drawGhCropBeds(g, b); return; }
    var d = bldDrawRect(b), base = baseFootprint(b.type);
    g.save();
    g.beginPath(); g.rect(d[0], d[1], d[2], d[3]); g.clip();
    g.translate(d[0], d[1]); g.scale(d[2] / (base[0] * T), d[3] / (base[1] * T)); g.translate(-b.c * T, -b.r * T);
    var normal = Object.assign({}, b, { dir: "s" });
    delete normal.legacyTiles;
    drawGhCropBeds(g, normal);
    g.restore();
  }
  function drawGhCropBeds(g, b) {
    var name = spriteName(b.type, b.dir), real = !A.isFallback(name);
    var beds = real ? artBeds(b.dir) : A.greenhouseBeds(b.dir), f = bldFootprint(b);
    var img = A.get(name);
    var sx = f[0] * T / (img.naturalWidth || img.width), sy = f[1] * T / (img.naturalHeight || img.height);
    b.slots.forEach(function (s, i) {
      var bd = beds[i];
      var x = b.c * T + bd[0] * sx, y = b.r * T + bd[1] * sy, w = bd[2] * sx, h = bd[3] * sy;
      if (real) {
        g.fillStyle = "#4a3118"; g.fillRect(x, y, w, h);
        g.fillStyle = "#5a3d1e"; for (var fy = y + 3; fy < y + h - 2; fy += 6) g.fillRect(x + 1, fy, w - 2, 1);
        g.fillStyle = "#3a2612"; g.fillRect(x, y + h - 1, w, 1);
      }
      if (!s) return;
      var crop = A.get("crop_stage_" + s.stage);
      var k = real ? Math.min((w + 4) / 64, (h + 6) / 64) : Math.min(w / 64, h / 64) * 0.95;
      g.drawImage(crop, x + (w - 64 * k) / 2, y + (h - 64 * k) / 2, 64 * k, 64 * k);
    });
  }
  function drawRocket(g, b) {
    var rk = S.rocket, cx = (b.c + 1.5) * T, cy = (b.r + 1.5) * T;
    if (rk.state === "away" || rk.state === "orbit") return;
    var off = 0, flame = 0, fade = 1;
    if (rk.state === "launching") { off = -rk.k * rk.k * 900; flame = 1; fade = 1 - Math.max(0, rk.k - 0.6) / 0.4; }
    else if (rk.state === "landing") { off = -(1 - rk.k) * (1 - rk.k) * 900; flame = 1; fade = Math.min(1, rk.k / 0.4); }
    else if (rk.state === "approaching") { off = -(1 - rk.k) * (1 - rk.k) * 760; flame = 1; fade = Math.min(1, rk.k / 0.25); }
    else if (rk.state === "catch_hover") { off = -110 + Math.sin(S.t * 0.008) * 6; flame = 1; fade = 1; }
    else if (rk.state === "catching") { off = -(1 - rk.k) * 110; flame = rk.k < 0.7 ? 1 : 0; fade = 1; }
    var img = A.get("prop_rocket");
    g.save(); g.globalAlpha = Math.max(0, fade);
    if (!A.isFallback("prop_rocket")) {
      if (flame) {
        g.fillStyle = "rgba(255, 145, 45, 0.75)";
        g.fillRect(Math.round(cx - 14), Math.round(cy + off + 30), 28, 34);
        g.fillStyle = "rgba(255, 232, 140, 0.85)";
        g.fillRect(Math.round(cx - 8), Math.round(cy + off + 30), 16, 22);
      }
      g.drawImage(img, Math.round(b.c * T), Math.round(b.r * T + off), 3 * T, 3 * T);
    } else {
      var w = 72, h = 120;
      if (flame) { g.fillStyle = "rgba(255,170,60,0.85)"; g.beginPath(); g.moveTo(cx - 10, cy + off + h * 0.36); g.lineTo(cx + 10, cy + off + h * 0.36); g.lineTo(cx, cy + off + h * 0.36 + 34); g.closePath(); g.fill(); }
      g.drawImage(img, cx - w / 2, cy + off - h * 0.58, w, h);
    }
    g.restore();
  }

  function drawGhost(g) {
    var zt = zoomTier();
    if (BB.active && BB.pending) {
      var p = BB.pending, pf = bldFootprint(p);
      g.save();
      g.imageSmoothingEnabled = false;
      var pImg = A.tdBuilding(tdBaseIdForType(p.type, null), zt);
      drawPortPlugs(g, p.c, p.r, pf[0], pf[1], p.type, zt, p.dir);
      drawEntranceAprons(g, p);
      if (pImg) {
        g.globalAlpha = 0.78;
        var pRot = beginBldRotation(g, p);
        drawTdSprite(g, pImg, p);
        if (pRot) g.restore();
        g.globalAlpha = 1;
      }
      g.fillStyle = "rgba(111, 232, 255, 0.16)";
      g.fillRect(p.c * T, p.r * T, pf[0] * T, pf[1] * T);
      g.strokeStyle = "#6fe8ff"; g.lineWidth = 3;
      g.strokeRect(p.c * T + 2, p.r * T + 2, pf[0] * T - 4, pf[1] * T - 4);
      drawCornerBrackets(g, p.c * T - 2, p.r * T - 2, pf[0] * T + 4, pf[1] * T + 4, "#6fe8ff");
      g.restore();
      return;
    }
    if (!ui.tool || !ui.hover || ui.tool === "inspect") return;
    var c = ui.hover[0], r = ui.hover[1];
    if (!inMap(c, r)) return;
    if (ui.tool === "demolish") {
      // Clear red outline around exactly what a click would demolish; nothing on empty ground.
      var dt_ = demolishTarget(c, r);
      if (!dt_) return;
      var dx0 = dt_.c * T, dy0 = dt_.r * T, dw0 = dt_.w * T, dh0 = dt_.h * T;
      g.save();
      g.fillStyle = "rgba(235, 40, 30, 0.20)";
      g.fillRect(dx0, dy0, dw0, dh0);
      g.strokeStyle = "#2a0a06"; g.lineWidth = 6;
      g.strokeRect(dx0 + 1, dy0 + 1, dw0 - 2, dh0 - 2);
      g.strokeStyle = "#ff2a1f"; g.lineWidth = 3;
      g.strokeRect(dx0 + 1, dy0 + 1, dw0 - 2, dh0 - 2);
      drawCornerBrackets(g, dx0 - 2, dy0 - 2, dw0 + 4, dh0 + 4, "#ff3b2f");
      g.restore();
      return;
    }
    var type = ui.tool, dir = ui.dir;
    var fp = footprint(type, dir);
    var ac = c - Math.floor((fp[0] - 1) / 2), ar = r - Math.floor((fp[1] - 1) / 2);
    if (isRoadTool(type) || type === "conduit") { ac = c; ar = r; }
    ui.anchor = [ac, ar];
    var chk = canPlace(type, ac, ar, dir);
    // Show subtle Solar power coverage when placing Rocket Catcher or powered buildings
    if (type === "catcher" || type === "greenhouse" || type === "terrafab" || type === "habitat") {
      Object.keys(power.tiles).forEach(function (pk) {
        var xy = pk.split(",").map(Number);
        g.fillStyle = "rgba(111, 232, 255, 0.16)";
        g.fillRect(xy[0] * T, xy[1] * T, T, T);
      });
    }
    // Render crisp top-down chip sprite ghost at actual tile footprint (never angled build-bar art)
    g.save();
    g.imageSmoothingEnabled = false;
    g.globalAlpha = chk.ok ? (isRoadTool(type) ? 0.92 : 0.82) : 0.56;
    if (isRoadTool(type)) {
      var rn = !!S.roads[key(ac, ar - 1)] || entranceLinksRoad(ac, ar - 1, ac, ar), re = !!S.roads[key(ac + 1, ar)] || entranceLinksRoad(ac + 1, ar, ac, ar), rs = !!S.roads[key(ac, ar + 1)] || entranceLinksRoad(ac, ar + 1, ac, ar), rw = !!S.roads[key(ac - 1, ar)] || entranceLinksRoad(ac - 1, ar, ac, ar);
      g.drawImage(A.tdRoad(type === "paved" ? "paved" : "dirt", mask4ToKey(rn, re, rs, rw), zt), ac * T, ar * T, T, T);
    } else if (type === "conduit") {
      g.drawImage(A.tdConduit(conduitKey(ac, ar), zt), ac * T, ar * T, T, T);
    } else {
      if (chk.ok) { drawPortPlugs(g, ac, ar, fp[0], fp[1], type, zt, dir); drawEntranceAprons(g, { type: type, c: ac, r: ar, dir: dir }); }
      var tdGhost = A.tdBuilding(tdBaseIdForType(type, null), zt);
      if (tdGhost) {
        var gRot = beginBldRotation(g, { type: type, c: ac, r: ar, dir: dir });
        drawTdSprite(g, tdGhost, { type: type, c: ac, r: ar, dir: dir });
        if (gRot) g.restore();
      }
    }
    g.restore();
    // Clear valid/invalid footprint tint + crisp border & corner brackets
    var roadHover = isRoadTool(type);
    if (!roadHover) {
      for (var y = ar; y < ar + fp[1]; y++) for (var x = ac; x < ac + fp[0]; x++) {
        g.fillStyle = chk.ok ? "rgba(96, 236, 158, 0.16)" : "rgba(245, 72, 54, 0.28)";
        g.fillRect(x * T, y * T, T, T);
        g.strokeStyle = chk.ok ? "rgba(124, 240, 162, 0.5)" : "rgba(255, 106, 85, 0.6)";
        g.lineWidth = 1.5; g.strokeRect(x * T + 1, y * T + 1, T - 2, T - 2);
      }
      g.strokeStyle = chk.ok ? "#7cf0a2" : "#ff6a55";
      g.lineWidth = 2.5;
      g.strokeRect(ac * T + 1.5, ar * T + 1.5, fp[0] * T - 3, fp[1] * T - 3);
    }
    // Road hover: corner L-ticks only, so the preview road runs unbroken into an entrance apron or neighbouring road.
    drawCornerBrackets(g, ac * T - 1, ar * T - 1, fp[0] * T + 2, fp[1] * T + 2, chk.ok ? "#8dffb0" : "#ff705c");
    if (B[type].rot) {
      for (y = ar - 1; y <= ar + fp[1]; y++) for (x = ac - 1; x <= ac + fp[0]; x++) {
        var inside = x >= ac && x < ac + fp[0] && y >= ar && y < ar + fp[1];
        if (!inside && S.roads[key(x, y)]) { g.strokeStyle = "#ffe08a"; g.lineWidth = 3; g.strokeRect(x * T + 3, y * T + 3, T - 6, T - 6); }
      }
      var d = doorTile({ type: type, c: ac, r: ar, dir: dir });
      var cx = d[0] * T + 32, cy = d[1] * T + 32, v = DIRV[dir];
      var onRoad = !!S.roads[key(d[0], d[1])];
      g.fillStyle = onRoad ? "#8dff9a" : "#ffd24a";
      g.save(); g.translate(cx, cy); g.rotate(Math.atan2(v[1], v[0]));
      g.beginPath(); g.moveTo(18, 0); g.lineTo(-6, -14); g.lineTo(-6, 14); g.closePath(); g.fill();
      g.strokeStyle = "#2a1a14"; g.lineWidth = 2; g.stroke();
      g.restore();
      var dr = A.doorRect(dir, fp[0] * T, fp[1] * T, 26);
      g.strokeStyle = onRoad ? "#8dff9a" : "#ffd24a"; g.lineWidth = 3; g.strokeRect(ac * T + dr[0], ar * T + dr[1], dr[2], dr[3]);
    }
  }

  // ---------- Map Slice System (Power Grid slice + extensible hooks) ----------
  function setSlice(id) {
    if (!MAP_SLICES[id]) id = "normal";
    ui.slice = id;
    ui.overlay = (id === "power");
    renderSliceBar();
    hud();
  }
  function toggleSlice(id) { setSlice(ui.slice === id ? "normal" : id); }
  function renderSliceBar() {
    var bar = $("slice-bar"); if (!bar) return;
    if (ui.slice === "normal" || !S || ui.titleOpen) { bar.hidden = true; return; }
    bar.hidden = false;
    var strip = $("step1-card");
    bar.classList.toggle("no-strip", !strip || strip.hidden);
    if (ui.slice === "power") {
      var consumers = S.blds.filter(function (b) { return b.type !== "solar" && b.type !== "conduit"; });
      var nPow = consumers.filter(function (b) { return isPowered(b); }).length;
      var nUnpow = consumers.length - nPow;
      var avail = Math.max(0, power.produced - power.used);
      $("sb-badge").textContent = "⚡ POWER GRID SLICE";
      $("sb-stat").textContent = avail + "/" + power.produced + "⚡ AVAILABLE · " + nPow + " POWERED · " + nUnpow + " UNPOWERED";
    }
  }
  function drawCornerBrackets(g, x, y, w, h, col) {
    var len = 14;
    g.strokeStyle = col; g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x, y + len); g.lineTo(x, y); g.lineTo(x + len, y);
    g.moveTo(x + w - len, y); g.lineTo(x + w, y); g.lineTo(x + w, y + len);
    g.moveTo(x, y + h - len); g.lineTo(x, y + h); g.lineTo(x + len, y + h);
    g.moveTo(x + w - len, y + h); g.lineTo(x + w, y + h); g.lineTo(x + w, y + h - len);
    g.stroke();
  }
  function drawPowerBadge(g, cx, cy, text, bg, fg, border) {
    g.save();
    g.font = "bold 12px 'Segoe UI', system-ui, sans-serif";
    var tw = Math.ceil(g.measureText(text).width) + 14;
    var bx = Math.round(cx - tw / 2), by = Math.round(cy - 10);
    g.fillStyle = bg; g.fillRect(bx, by, tw, 20);
    g.strokeStyle = border; g.lineWidth = 2; g.strokeRect(bx, by, tw, 20);
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, Math.round(cx), Math.round(cy));
    g.restore();
  }
  function drawPowerSliceConduit(g, c, r, pulse) {
    var x = c * T, y = r * T;
    var live = !!power.tiles[key(c, r)];
    var n = conduitAt(c, r - 1) || isBldEdge(c, r - 1);
    var e = conduitAt(c + 1, r) || isBldEdge(c + 1, r);
    var s = conduitAt(c, r + 1) || isBldEdge(c, r + 1);
    var w = conduitAt(c - 1, r) || isBldEdge(c - 1, r);
    g.save();
    if (!live) {
      g.globalAlpha = 0.42;
      drawConduit(g, c, r);
      g.globalAlpha = 0.9;
      g.strokeStyle = "#8a5a4e"; g.lineWidth = 3; g.setLineDash([5, 5]);
      g.beginPath();
      if (n) { g.moveTo(x + 32, y); g.lineTo(x + 32, y + 32); }
      if (s) { g.moveTo(x + 32, y + 32); g.lineTo(x + 32, y + 64); }
      if (w) { g.moveTo(x, y + 32); g.lineTo(x + 32, y + 32); }
      if (e) { g.moveTo(x + 32, y + 32); g.lineTo(x + 64, y + 32); }
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = "#5c3b36"; g.fillRect(x + 28, y + 28, 8, 8);
      g.restore();
      return;
    }
    drawConduit(g, c, r);
    // Glowing pulsing copper-gold + cyan power flow overlay
    var glowA = 0.42 + 0.32 * pulse;
    g.fillStyle = "rgba(255, 206, 86, " + glowA.toFixed(2) + ")";
    g.fillRect(x + 24, y + 24, 16, 16);
    if (n) g.fillRect(x + 25, y, 14, 32);
    if (s) g.fillRect(x + 25, y + 32, 14, 32);
    if (w) g.fillRect(x, y + 25, 32, 14);
    if (e) g.fillRect(x + 32, y + 25, 32, 14);
    g.fillStyle = "rgba(255, 246, 186, " + (0.72 + 0.25 * pulse).toFixed(2) + ")";
    g.fillRect(x + 29, y + 29, 6, 6);
    if (n) g.fillRect(x + 30, y, 4, 32);
    if (s) g.fillRect(x + 30, y + 32, 4, 32);
    if (w) g.fillRect(x, y + 30, 32, 4);
    if (e) g.fillRect(x + 32, y + 30, 32, 4);
    g.restore();
  }
  function drawPowerSliceBackdrop(g) {
    // Dark PCB schematic backdrop over Mars terrain
    g.fillStyle = "rgba(10, 15, 24, 0.64)";
    g.fillRect(0, 0, MW * T, MH * T);
    g.strokeStyle = "rgba(75, 175, 210, 0.11)"; g.lineWidth = 1;
    for (var c = 0; c <= MW; c++) { g.beginPath(); g.moveTo(c * T + 0.5, 0); g.lineTo(c * T + 0.5, MH * T); g.stroke(); }
    for (var r = 0; r <= MH; r++) { g.beginPath(); g.moveTo(0, r * T + 0.5); g.lineTo(MW * T, r * T + 0.5); g.stroke(); }
    // Powered coverage aura + crisp outer boundary
    for (var rr = 0; rr < MH; rr++) for (var cc = 0; cc < MW; cc++) {
      var p = power.tiles[key(cc, rr)];
      if (!p) continue;
      g.fillStyle = p === 2 ? "rgba(245, 192, 68, 0.16)" : "rgba(95, 220, 255, 0.14)";
      g.fillRect(cc * T, rr * T, T, T);
      g.fillStyle = "rgba(255, 214, 102, 0.55)";
      if (!power.tiles[key(cc, rr - 1)]) g.fillRect(cc * T, rr * T, T, 2);
      if (!power.tiles[key(cc, rr + 1)]) g.fillRect(cc * T, (rr + 1) * T - 2, T, 2);
      if (!power.tiles[key(cc - 1, rr)]) g.fillRect(cc * T, rr * T, 2, T);
      if (!power.tiles[key(cc + 1, rr)]) g.fillRect((cc + 1) * T - 2, rr * T, 2, T);
    }
  }
  function drawPowerSliceNodes(g, pulse) {
    S.blds.forEach(function (b) {
      if (b.type === "conduit") return;
      var f = bldFootprint(b);
      var x = b.c * T, y = b.r * T, w = f[0] * T, h = f[1] * T;
      var cx = x + w / 2, cy = y + h / 2;
      if (b.type === "solar") {
        g.strokeStyle = "rgba(255, 206, 82, " + (0.75 + 0.25 * pulse).toFixed(2) + ")";
        g.lineWidth = 4; g.strokeRect(x + 2, y + 2, w - 4, h - 4);
        drawPowerBadge(g, cx, y + 14, "+10⚡", "#261a08", "#ffe078", "#f5b83d");
      } else {
        var ok = isPowered(b), need = B[b.type].power;
        if (ok) {
          g.strokeStyle = "#62f09a"; g.lineWidth = 3; g.strokeRect(x + 2, y + 2, w - 4, h - 4);
          drawPowerBadge(g, cx, y + 14, "✓ -" + need + "⚡", "#0e2216", "#86ffb2", "#4cd882");
        } else {
          g.strokeStyle = "rgba(255, 92, 74, " + (0.65 + 0.35 * pulse).toFixed(2) + ")";
          g.lineWidth = 4; g.strokeRect(x + 2, y + 2, w - 4, h - 4);
          drawPowerBadge(g, cx, y + 14, "✗ NO POWER", "#2a0d0a", "#ff9e92", "#ff5a4a");
        }
      }
    });
  }

  // "BUILD HERE" badge over the plot while the Builder Box mini-game card is open beside it.
  // Positioned in screen pixels (not map units) so the type stays sharp at 1x/2x/4x; clamped inside the map pane
  // and above the bottom build console; hidden as soon as the Builder Box completes or is cancelled.
  var BB_CALLOUT_PANELS = ["orders", "goal", "step1-card", "tools", "map-hud-right", "slice-bar", "hint", "toast"];
  function bbCalloutPanelRects(pane) {
    var out = [];
    BB_CALLOUT_PANELS.forEach(function (id) {
      var p = $(id);
      if (!p || p.hidden) return;
      var cs = getComputedStyle(p);
      if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return;
      var r = p.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      out.push({ l: r.left - pane.left - 6, t: r.top - pane.top - 6, r: r.right - pane.left + 6, b: r.bottom - pane.top + 6 });
    });
    return out;
  }
  function bbCalloutClearOfPanels(pane, x, y, w, h, limitB) {
    var rects = bbCalloutPanelRects(pane);
    if (!rects.length) return [x, y];
    function hits(cx, cy) {
      for (var i = 0; i < rects.length; i++) {
        var q = rects[i];
        if (cx < q.r && cx + w > q.l && cy < q.b && cy + h > q.t) return q;
      }
      return null;
    }
    var maxX = pane.width - w - 8, maxY = limitB - h;
    for (var iter = 0; iter < 8; iter++) {
      var q = hits(x, y);
      if (!q) break;
      // candidate moves: left of panel, below panel, right of panel, above panel; pick the smallest move that fits
      var cands = [[q.l - w, y], [x, q.b], [q.r, y], [x, q.t - h]];
      var best = null, bestD = Infinity;
      for (var c = 0; c < cands.length; c++) {
        var cx = cands[c][0], cy = cands[c][1];
        if (cx < 8 || cx > maxX || cy < 8 || cy > maxY) continue;
        if (hits(cx, cy)) continue;
        var d = Math.abs(cx - x) + Math.abs(cy - y);
        if (d < bestD) { bestD = d; best = [cx, cy]; }
      }
      if (!best) {
        // nothing fits cleanly: slide left of the blocking panel as far as possible
        x = Math.max(8, Math.min(q.l - w, maxX));
        break;
      }
      x = best[0]; y = best[1];
    }
    return [x, y];
  }

  function updateBbCallout() {
    var el = $("bb-callout"); if (!el) return;
    if (!S || !BB.active || !BB.pending || ui.titleOpen) { if (!el.hidden) el.hidden = true; return; }
    var p = BB.pending, f = bldFootprint(p);
    var pane = $("map-pane").getBoundingClientRect(), rc = cv.getBoundingClientRect();
    var sdpr = window.devicePixelRatio || 1;
    var tx = Math.round(cam.x * sdpr) / sdpr, ty = Math.round(cam.y * sdpr) / sdpr;
    var ox = rc.left - pane.left, oy = rc.top - pane.top;
    var left = ox + tx + p.c * T * cam.z, right = ox + tx + (p.c + f[0]) * T * cam.z;
    var top = oy + ty + p.r * T * cam.z, bot = oy + ty + (p.r + f[1]) * T * cam.z;
    el.hidden = false;
    var w = el.offsetWidth, h = el.offsetHeight;
    var tools = $("tools"), limitB = pane.height - 8;
    if (tools && !tools.hidden) { var tb = tools.getBoundingClientRect().top - pane.top; if (tb > 0) limitB = Math.min(limitB, tb - 8); }
    var x = (left + right) / 2 - w / 2;
    var y = top - h - 12;               // prefer sitting just above the plot, arrow pointing right
    el.classList.remove("below");
    if (y < 8) { y = bot + 12; el.classList.add("below"); }  // no room above: tuck under the plot
    x = Math.max(8, Math.min(x, pane.width - w - 8));
    y = Math.max(8, Math.min(y, limitB - h));
    // Pass 1 fix A: never cover open map panels (Earth Orders, goal card, step card, build console...).
    var clear = bbCalloutClearOfPanels(pane, x, y, w, h, limitB);
    x = clear[0]; y = clear[1];
    el.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)";
  }

  function render() {
    var v = viewSize();
    ctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#1c120d"; ctx.fillRect(0, 0, v[0], v[1]);
    ctx.save();
    var rdpr = window.devicePixelRatio || 1;
    ctx.translate(Math.round(cam.x * rdpr) / rdpr, Math.round(cam.y * rdpr) / rdpr); ctx.scale(cam.z, cam.z);
    ctx.imageSmoothingEnabled = false;
    drawOutsideMars(ctx, v);
    if (zoomTier() === 0 && soilCache1x) ctx.drawImage(soilCache1x, 0, 0, MW * T, MH * T);
    else if (soilCache) ctx.drawImage(soilCache, 0, 0);
    var inPower = ui.slice === "power";
    var pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.006);
    if (!inPower) {
      ctx.strokeStyle = "rgba(60,25,10,0.10)"; ctx.lineWidth = 1;
      for (var c = 0; c <= MW; c++) { ctx.beginPath(); ctx.moveTo(c * T + 0.5, 0); ctx.lineTo(c * T + 0.5, MH * T); ctx.stroke(); }
      for (var r = 0; r <= MH; r++) { ctx.beginPath(); ctx.moveTo(0, r * T + 0.5); ctx.lineTo(MW * T, r * T + 0.5); ctx.stroke(); }
    }
    if (!ui.titleOpen && S) {
      // Roads under conduits (dimmed slightly in Power Grid slice so traces pop)
      ctx.save();
      if (inPower) ctx.globalAlpha = 0.45;
      Object.keys(S.roads).forEach(function (k) {
        var xy = k.split(",").map(Number);
        var rImg = A.tdRoad(S.roads[k] === 2 ? "paved" : "dirt", roadKey(xy[0], xy[1]), zoomTier());
        ctx.drawImage(rImg, xy[0] * T, xy[1] * T, T, T);
      });
      ctx.restore();
      if (inPower) drawPowerSliceBackdrop(ctx);
      Object.keys(S.conduits).forEach(function (k) {
        var xy = k.split(",").map(Number);
        if (inPower) drawPowerSliceConduit(ctx, xy[0], xy[1], pulse);
        else drawConduit(ctx, xy[0], xy[1]);
      });
      drawSetupRocket(ctx);
      S.blds.filter(function (b) { return b.type !== "conduit"; }).slice().sort(function (a, b) { return (a.r + bldFootprint(a)[1]) - (b.r + bldFootprint(b)[1]); })
        .forEach(function (b) { drawBuilding(ctx, b); });
      if (inPower) drawPowerSliceNodes(ctx, pulse);
      // Selected building highlight brackets
      if (ui.insp && ui.insp.id != null) {
        var ib = S.blds.filter(function (x) { return x.id === ui.insp.id; })[0];
        if (ib) {
          var fi = bldFootprint(ib);
          drawCornerBrackets(ctx, ib.c * T - 3, ib.r * T - 3, fi[0] * T + 6, fi[1] * T + 6, ib.type === "greenhouse" ? "#64f0df" : "#ffd27a");
        }
      }
      var ztCrew = zoomTier();
      S.crew.forEach(function (p, i) {
        if (!p.active) return;
        if (!p.accent) p.accent = (i % 2 === 0) ? "orange" : "cyan";
        drawAstronautSprite(ctx, p, ztCrew);
      });
      astroRoad.forEach(function (p) {
        drawAstronautSprite(ctx, p, ztCrew);
      });
      drawRovers(ctx);
      drawSupplyRockets(ctx);
      drawGhost(ctx);
    }
    ctx.restore();
    updateBbCallout();
    positionWorldCard();
    // Live-animate docked angled rocket cinematics inside the right-hand side panel
    if (ui.insp && !$("inspector").hidden && S) {
      if (ui.insp.kind === "catcher") {
        var cb = S.blds.filter(function (x) { return x.id === ui.selCatcher; })[0];
        if (cb) renderCatcherPreview(cb, $("insp-catcher-cv"));
      } else if (ui.insp.kind === "skillcheck") {
        var scb = S.blds.filter(function (x) { return x.id === (ui.selCatcher || SC.targetId); })[0] || catcherBld();
        if (scb) renderCatcherPreview(scb, $("sc-cine-cv"));
      } else if (ui.insp.kind === "setup_touchdown") {
        renderSetupTouchdownCine();
      } else if (ui.insp.kind === "terrafab") {
        renderTfWafer();
      } else if (ui.insp.kind === "capacitor") {
        var nowCap = performance.now();
        if (!render._capTs || nowCap - render._capTs > 250) {
          render._capTs = nowCap;
          renderGenericInspector();
        }
      }
    }
  }


  // ---------- Pass 5: collapsible lower-left BUILD [B] dock -> expandable Build Drawer ----------
  var buildOpen = false;
  function setBuildOpen(open) {
    buildOpen = !!open;
    var tools = $("tools"), dock = $("build-dock");
    if (tools) tools.hidden = !buildOpen;
    if (dock) dock.hidden = buildOpen;
    if ($("b-build")) $("b-build").setAttribute("aria-expanded", buildOpen ? "true" : "false");
    $("app").classList.toggle("build-open", buildOpen);
    if (!buildOpen && $("b-build")) {
      var pulsing = !!document.querySelector("#tools .tool.step1-pulse");
      $("b-build").classList.toggle("step1-pulse", pulsing);
    }
    if (typeof placeNcCall === "function") setTimeout(placeNcCall, 0);
  }

  // ---------- Pass 5: COLONY crew status panel ----------
  var colonyOpen = false, colonyTimer = null;
  var setSettingsOpen = function () {};
  function setColonyOpen(open) {
    var pop = $("colony-pop"); if (!pop) return;
    colonyOpen = !!open;
    pop.hidden = !colonyOpen;
    if ($("b-new")) $("b-new").setAttribute("aria-expanded", colonyOpen ? "true" : "false");
    if (colonyTimer) { clearInterval(colonyTimer); colonyTimer = null; }
    if (colonyOpen) {
      if ($("settings-pop") && !$("settings-pop").hidden) setSettingsOpen(false);
      renderColonyPanel();
      colonyTimer = setInterval(renderColonyPanel, 500);
    }
  }
  function housingForCrew() {
    // Beds in placement order: each Habitat Dome has 4 bunks, each Solo Pod 1 bunk.
    var out = [], habN = 0, podN = 0;
    S.blds.forEach(function (b) {
      if (b.type === "habitat") { habN++; for (var i = 1; i <= 4; i++) out.push({ b: b, label: "Hab " + String.fromCharCode(64 + habN) + " · Bunk " + i }); }
      else if (b.type === "solopod") { podN++; out.push({ b: b, label: "Solo Pod " + podN }); }
    });
    return out;
  }
  function crewHomeBuilding(p, i, bedsList) {
    if (bedsList[i]) return bedsList[i];
    // Early crew from the first colony rocket before housing exists: bunk in the Rocket Catcher / pad.
    var pad = padBld();
    return { b: pad || null, label: pad ? "Rocket Catcher · Bunk " + (i + 1) : "No housing" };
  }
  function crewJob(p, i, home) {
    if (!p.active) return { txt: "Awaiting arrival from Earth", cls: "away" };
    var roads = Object.keys(S.roads || {}).length > 0;
    if (roads && p.moving) return p.carrying ? { txt: "Hauling Supplies", cls: "haul" } : { txt: "Walking Colony Roads", cls: "haul" };
    var role = CREW[i] ? CREW[i].role : "";
    if (role === "Botanist" && S.blds.some(function (b) { return b.type === "greenhouse"; })) return { txt: "Tending Hydroponics", cls: "bio" };
    if (role === "Chip-fab tech") {
      var tf = S.blds.filter(function (b) { return b.type === "terrafab"; })[0];
      if (tf) return { txt: tf.state === "working" ? "Etching Chips · TerraFab" : "TerraFab · " + ({ nopower: "No Power", noroad: "Needs Road", nocrew: "Needs Crew", hungry: "Crew Hungry" }[tf.state] || "Idle"), cls: "fab" };
    }
    if (role === "Engineer" && S.blds.some(function (b) { return b.type === "solar" || b.type === "capacitor"; })) return { txt: "Maintaining Power Grid", cls: "haul" };
    if (role === "Rover pilot" && padBld()) return { txt: "Rocket Catcher Crew", cls: "fab" };
    if (home && home.b && home.b.type === "solopod") return { txt: "Resting · Solo Pod", cls: "rest" };
    if (home && home.b && home.b.type === "habitat") return { txt: "Resting · " + home.label.split(" · ")[0].replace("Hab", "Hab Dome"), cls: "rest" };
    return { txt: "Standing by · " + role, cls: "rest" };
  }
  function crewStats(p, i, home) {
    var fed = S.food > 0;
    var hunger = fed ? Math.max(55, 92 - Math.round(((S.eatT || 0) / EAT_MS) * 22) - i * 2) : Math.max(6, 30 - Math.round(((S.eatT || 0) / EAT_MS) * 20));
    var happy = 70;
    var hb = home && home.b;
    if (hb && hb.type === "habitat") happy = hb.merged ? 96 : 90;
    else if (hb && hb.type === "solopod") happy = 62;
    else happy = 58;
    if (hb && (hb.type === "habitat" || hb.type === "solopod") && !isPowered(hb)) happy -= 12;
    if (!fed) happy -= 25;
    if (S.food >= 12) happy += 3;
    happy = Math.max(5, Math.min(99, happy - (i % 2)));
    return { hunger: hunger, happy: happy };
  }
  function barCls(kind, v) { return kind + (v >= 75 ? "-hi" : v >= 45 ? "-mid" : "-lo"); }
  function renderColonyPanel() {
    var pop = $("colony-pop"); if (!pop || pop.hidden || !S) return;
    var act = activeCrew(), total = beds();
    setTextIfChanged($("col-count"), act.length + "/" + Math.max(total, act.length) + " CREW");
    setTextIfChanged($("col-housing"), act.length + "/" + total);
    var bedsList = housingForCrew();
    var list = $("crew-list");
    var rows = [];
    var happies = [];
    S.crew.forEach(function (p, i) {
      var home = crewHomeBuilding(p, i, bedsList);
      var job = crewJob(p, i, home);
      var st = crewStats(p, i, home);
      if (p.active) happies.push(st.happy);
      rows.push({ p: p, i: i, home: home, job: job, st: st });
    });
    var morale = happies.length ? Math.round(happies.reduce(function (a, b) { return a + b; }, 0) / happies.length) : 0;
    setTextIfChanged($("col-morale"), happies.length ? morale + "%" : "—");
    var crewN = act.length;
    var net = -(crewN * SOL_MS / EAT_MS);
    var foodEl = $("col-food");
    var foodHtml = S.food + ' <small>' + (net > 0 ? "+" : net < 0 ? "−" : "") + Math.abs(net) + "/sol</small>";
    if (foodEl.innerHTML !== foodHtml) foodEl.innerHTML = foodHtml;
    var sig = rows.map(function (r) { return r.p.id + r.p.active + r.home.label + r.job.txt; }).join("|");
    if (list.dataset.sig !== sig) {
      list.dataset.sig = sig;
      list.innerHTML = "";
      rows.forEach(function (r) {
        var row = document.createElement("div"); row.className = "crew-row" + (r.p.active ? "" : " away");
        var acc = r.p.accent || (r.i % 2 === 0 ? "orange" : "cyan");
        row.innerHTML = '<div class="astro-badge"><img src="assets/astronauts/astro_' + acc + '_idle_2x.png" alt="" draggable="false"></div>' +
          '<div class="crew-info"><div class="crew-top-line"><span class="crew-name"></span><span class="crew-role crew-hab"></span></div>' +
          '<div class="crew-top-line"><span class="crew-hab"></span></div><span class="job-pill"></span></div>' +
          '<div class="crew-bars">' +
          '<div class="stat-bar-row"><span class="stat-lbl">HUNGER</span><div class="bar-track"><div class="bar-fill" data-k="hunger"></div></div><span class="stat-pct" data-k="hunger"></span></div>' +
          '<div class="stat-bar-row"><span class="stat-lbl">HAPPY</span><div class="bar-track"><div class="bar-fill" data-k="happy"></div></div><span class="stat-pct" data-k="happy"></span></div>' +
          '</div>';
        row.querySelector(".crew-name").textContent = CREW[r.i] ? CREW[r.i].name : r.p.id;
        row.querySelector(".crew-role").textContent = CREW[r.i] ? CREW[r.i].role : "";
        row.querySelectorAll(".crew-hab")[1].textContent = r.p.active ? r.home.label : "In transit";
        var jp = row.querySelector(".job-pill"); jp.textContent = r.job.txt; jp.className = "job-pill " + r.job.cls;
        row.dataset.idx = r.i;
        list.appendChild(row);
      });
      if (!rows.length) list.innerHTML = '<div class="crew-empty">No colonists yet.</div>';
    }
    rows.forEach(function (r) {
      var row = list.querySelector('.crew-row[data-idx="' + r.i + '"]'); if (!row) return;
      ["hunger", "happy"].forEach(function (k) {
        var v = r.p.active ? r.st[k] : 0;
        var fill = row.querySelector('.bar-fill[data-k="' + k + '"]'), pct = row.querySelector('.stat-pct[data-k="' + k + '"]');
        var w = v + "%"; if (fill.style.width !== w) fill.style.width = w;
        var cls = "bar-fill " + barCls(k, v); if (fill.className !== cls) fill.className = cls;
        setTextIfChanged(pct, r.p.active ? v + "%" : "—");
      });
    });
  }

  // ---------- Pass 5: Adam Grok portrait comes alive (talk/idle frames) while a call is showing ----------
  function startGrokLife() {
    var card = $("grok"), img = $("grok-portrait");
    if (!card || !img) return;
    var idle = "assets/sprites/adam_grok_idle_64.png", talk = "assets/sprites/adam_grok_talk_64.png";
    [idle, talk].forEach(function (u) { var im = new Image(); im.src = u; });
    var talking = false, shownAt = 0, wasHidden = true, lastTitle = "";
    setInterval(function () {
      var hidden = card.hidden;
      var title = $("grok-title").textContent;
      if (!hidden && (wasHidden || title !== lastTitle)) shownAt = performance.now();
      wasHidden = hidden; lastTitle = title;
      if (hidden) { if (img.getAttribute("src") !== idle) img.setAttribute("src", idle); talking = false; return; }
      // Talk while the call is fresh (about 7 s), with short natural pauses; then settle on idle while waiting.
      var age = performance.now() - shownAt;
      var active = age < 7000;
      card.classList.toggle("idle", !active);
      if (!active) { talking = false; }
      else talking = Math.random() < 0.72 ? !talking || Math.random() < 0.5 : false;
      var want = talking ? talk : idle;
      if (img.getAttribute("src") !== want) img.setAttribute("src", want);
    }, 260);
  }

  // ---------- Arrakis Night build console: category tabs, sprite tiles, selected label ----------
  var CAT_NAMES = { solar: "SOLAR", capacitor: "CAPACITOR SILO", catcher: "ROCKET CATCHER", conduit: "CONDUIT", road: "DIRT ROAD", paved: "PAVED ROAD", habitat: "HABITAT", solopod: "SOLO POD", greenhouse: "GREENHOUSE", terrafab: "TERRAFAB", pad: "LANDING PAD", demolish: "DEMOLISH" };
  var hudCat = "all";
  function setCategory(cat) {
    hudCat = cat || "all";
    document.querySelectorAll("#tools .cat").forEach(function (el) {
      var on = el.dataset.cat === hudCat;
      el.classList.toggle("on", on);
      el.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.querySelectorAll("#tools .tool").forEach(function (el) {
      var show = hudCat === "all" || el.dataset.cat === hudCat || el.dataset.tool === "demolish";
      el.classList.toggle("filtered", !show);
    });
  }
  function drawToolIcons() {
    var src = {
      solar: !A.isFallback("bldg_solar_array") ? "bldg_solar_array" : "bldg_solar_array_s",
      capacitor: "bldg_capacitor_silo",
      catcher: !A.isFallback("bldg_rocket_catcher") ? "bldg_rocket_catcher" : (!A.isFallback("catcher_tower_open") ? "catcher_tower_open" : "bldg_landing_pad"),
      conduit: "tile_power_conduit",
      road: "tile_dirt_road_h",
      paved: "tile_road_h",
      habitat: !A.isFallback("bldg_habitat") ? "bldg_habitat" : "bldg_habitat_s",
      solopod: "bldg_solo_pod",
      greenhouse: !A.isFallback("bldg_greenhouse") ? "bldg_greenhouse" : "bldg_greenhouse_s",
      terrafab: !A.isFallback("bldg_terrafab") ? "bldg_terrafab" : "bldg_terrafab_s",
      pad: "bldg_landing_pad"
    };
    document.querySelectorAll("#tools canvas.ico").forEach(function (cv) {
      var t = cv.dataset.ico, g = cv.getContext("2d");
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, cv.width, cv.height);
      if (t === "demolish") {
        // simple crisp trash-can glyph
        g.fillStyle = "#5a1e14"; g.fillRect(14, 12, 20, 4); g.fillRect(20, 8, 8, 4);
        g.fillStyle = "#8e2a1c"; g.fillRect(15, 17, 18, 24);
        g.fillStyle = "#c0392b"; g.fillRect(17, 17, 14, 24);
        g.fillStyle = "#f0b0a0"; g.fillRect(20, 20, 2, 18); g.fillRect(26, 20, 2, 18);
        return;
      }
      var img = t === "conduit" ? A.tdConduit("cross") : t === "road" ? A.tdRoad("dirt", "h") : t === "paved" ? A.tdRoad("paved", "h") : t === "solopod" ? A.tdBuilding("solo_pod", 2) : A.get(src[t] || "bldg_solar_array");
      if (!img) return;
      var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
      // crop fully transparent margins so small tiles read clearly
      var tmp = document.createElement("canvas"); tmp.width = iw; tmp.height = ih;
      var tg = tmp.getContext("2d"); tg.drawImage(img, 0, 0);
      var x0 = 0, y0 = 0, x1 = iw - 1, y1 = ih - 1;
      try {
        var d = tg.getImageData(0, 0, iw, ih).data;
        x0 = iw; y0 = ih; x1 = -1; y1 = -1;
        for (var y = 0; y < ih; y++) for (var x = 0; x < iw; x++) {
          if (d[(y * iw + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        }
        if (x1 < 0) { x0 = 0; y0 = 0; x1 = iw - 1; y1 = ih - 1; }
      } catch (e) {}
      var cw = x1 - x0 + 1, ch = y1 - y0 + 1;
      var s = Math.min(44 / cw, 44 / ch);
      // keep pixel scale crisp: snap to integer scale when downscaling by 2x or more
      if (s < 0.5) s = Math.floor(1 / s) > 0 ? 1 / Math.ceil(1 / s) : s;
      var dw = Math.max(1, Math.round(cw * s)), dh = Math.max(1, Math.round(ch * s));
      g.drawImage(tmp, x0, y0, cw, ch, Math.round((48 - dw) / 2), Math.round((48 - dh) / 2), dw, dh);
    });
  }
  function updateSelLabel() {
    var el = $("sel-label"); if (!el) return;
    if (ui.tool && CAT_NAMES[ui.tool]) {
      var cost = B[ui.tool] ? effectiveBuildCost(ui.tool) : null;
      var disc = isBuildingTool(ui.tool) && S && S.supplies && S.supplies.prefabs > 0;
      el.textContent = "SELECTED: " + CAT_NAMES[ui.tool] + (cost != null && ui.tool !== "demolish" ? " · " + cost + "¢" + (disc ? " (Prefab)" : "") : "");
    } else {
      var sb = selectedSpin();
      el.textContent = sb ? "SELECTED: " + B[sb.type].name.toUpperCase()  : "SELECTED: NONE";
    }
  }

  // ---------- Cheat console (Sims-style): Ctrl+Shift+C or backtick opens a tiny bar at the top ----------
  var CHEATS = {
    motherlode: { credits: 5000 }, motherload: { credits: 5000 },
    kaching: { credits: 1000 },
    rations: { food: 100 }, ration: { food: 100 }, food: { food: 100 },
    sandbox: { credits: 10000, food: 200 }
  };
  function cheatOpen() { return !$("cheat").hidden; }
  function openCheat() {
    if (!S || ui.titleOpen) return;
    $("cheat").hidden = false;
    $("cheat-in").value = "";
    $("cheat-in").focus();
  }
  function closeCheat() {
    if (!cheatOpen()) return;
    $("cheat").hidden = true;
    $("cheat-in").blur();
  }
  function runCheat(raw) {
    var cmd = String(raw || "").trim().toLowerCase();
    var ch = CHEATS[cmd];
    if (!ch || !S) return false;
    var parts = [];
    if (ch.credits) { S.credits += ch.credits; parts.push("+" + ch.credits.toLocaleString("en-US") + " credits"); }
    if (ch.food) { S.food += ch.food; parts.push("+" + ch.food + " food"); }
    toast(cmd + ": " + parts.join(", "));
    save(); hud();
    return true;
  }
  window.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName || "").toLowerCase();
    var inField = tag === "input" || tag === "textarea" || (e.target && e.target.isContentEditable);
    if (e.ctrlKey && e.shiftKey && !e.altKey && (e.code === "KeyC" || (e.key || "").toLowerCase() === "c")) {
      e.preventDefault();
      if (cheatOpen()) closeCheat(); else openCheat();
      return;
    }
    if ((e.key === String.fromCharCode(96) || e.code === "Backquote") && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (inField) return;
      e.preventDefault();
      if (!cheatOpen()) openCheat();
      return;
    }
    if (cheatOpen() && e.target === $("cheat-in")) {
      if (e.key === "Escape") { e.preventDefault(); closeCheat(); }
      else if (e.key === "Enter") { e.preventDefault(); runCheat($("cheat-in").value); closeCheat(); }
    }
  }, true);

  // ---------- HUD ----------
  function hud() {
    if (!S) return;
    $("h-credits").textContent = S.credits;
    $("h-food").textContent = S.food;
    $("h-power").textContent = power.used + "/" + power.produced;
    $("h-power-box").classList.toggle("bad", power.used > power.produced);
    syncChipsTotal(S);
    $("h-chips").textContent = S.chips;
    if ($("h-chips-box") && S.chipStock) $("h-chips-box").setAttribute("data-tip", "Chips: " + S.chipStock.basic + " Basic · " + S.chipStock.etched + " Etched · " + S.chipStock.precision + " Precision");
    var pip = $("ord-pip");
    if (pip && S.market) {
      var infl = (S.supplyRockets || []).filter(function (r) { return r.state === "transit" || r.state === "descending"; }).length;
      var tone = S.market.event ? S.market.event.tone : "flat";
      if (infl > 0) { pip.hidden = false; pip.className = "ord-pip"; pip.textContent = "🚀" + infl; }
      else if (tone === "up") { pip.hidden = false; pip.className = "ord-pip up"; pip.textContent = "▲"; }
      else if (tone === "down") { pip.hidden = false; pip.className = "ord-pip down"; pip.textContent = "▼"; }
      else { pip.hidden = true; }
    }
    $("h-crew").textContent = activeCrew().length + "/" + beds();
    $("h-sol").textContent = S.sol;
    $("b-pause").setAttribute("aria-pressed", S.paused ? "true" : "false");
    $("b-pause").textContent = S.paused ? "▶" : "❚❚";
    $("b-speed").textContent = S.speed + "×";
    $("b-power").setAttribute("aria-pressed", ui.overlay ? "true" : "false");
    if ($("b-power2")) $("b-power2").setAttribute("aria-pressed", ui.overlay ? "true" : "false");
    if (colonyOpen) renderColonyPanel();
    document.querySelectorAll("#tools .tool").forEach(function (b) { b.classList.toggle("on", b.dataset.tool === ui.tool); });
    updateSelLabel();
    cv.classList.toggle("tool-active", !!ui.tool);
    if (!$("inspector").hidden) renderInspector();
    renderSliceBar();
    renderOrders();
    renderStep1Card();
  }
  function renderGoal(st) {
    var el = $("goal");
    if (ui.tutSkipped || !st || (S.step1 && S.step1.active)) { el.hidden = true; return; }
    el.hidden = false; $("goal-text").innerHTML = "<b>" + st.title + "</b>";
  }
  var toastTimer = null;
  function toast(msg) { var t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 3200); if (window.RosewoodShellToast) window.RosewoodShellToast(msg, "info"); }

  // ---------- input ----------
  function setTool(t) {
    ui.tool = (ui.tool === t) ? null : t;
    if (ui.tool !== "inspect") closeGh();
    var b = ui.tool && B[ui.tool];
    $("hint").textContent = !ui.tool ? "Pick a tool to build. Pan: left-drag with no tool, middle/right-drag, WASD or arrow keys." : ui.tool === "demolish" ? "Tap a road, conduit or building to remove it (half refund)." : b.name + ": " + b.blurb + (!FIXED_ORIENTATION && b.rot ? " R rotates." : "");
    hud();
  }
  function selectedSpin() {
    if (ui.selSpin == null || !S) return null;
    var b = S.blds.filter(function (x) { return x.id === ui.selSpin; })[0];
    return b && B[b.type] && (B[b.type].spin || B[b.type].rot) ? b : null;
  }
  function rotatePlaced(b) {
    if (FIXED_ORIENTATION) return false;
    var nd = ROT[(ROT.indexOf(b.dir) + 1) % 4];
    var of = bldFootprint(b), nf = footprint(b.type, nd);
    if (nf[0] !== of[0] || nf[1] !== of[1]) {
      // Footprint changes with the facing: make sure the new tiles are free and on the map.
      if (b.c + nf[0] > MW || b.r + nf[1] > MH) { toast("No room to turn " + B[b.type].name + " here."); return false; }
      for (var y = b.r; y < b.r + nf[1]; y++) for (var x = b.c; x < b.c + nf[0]; x++) {
        var o = bldAt(x, y);
        if ((o && o !== b) || S.roads[key(x, y)] || onSetupRocket(x, y)) { toast("No room to turn " + B[b.type].name + " here."); return false; }
      }
    }
    b.dir = nd;
    computePower(); save(); hud();
    toast(B[b.type].name + " facing " + nd.toUpperCase() + ".");
    return true;
  }
  function rotate() {
    if (FIXED_ORIENTATION) return;
    if (ui.tool && canSpin(ui.tool)) { ui.dir = ROT[(ROT.indexOf(ui.dir) + 1) % 4]; return; }
    if (!ui.tool) { var b = selectedSpin(); if (b) rotatePlaced(b); }
  }
  function canvasPos(e) { var rc = cv.getBoundingClientRect(); return [e.clientX - rc.left, e.clientY - rc.top]; }

  function paintRoad(c, r, erase) {
    if (!inMap(c, r)) return;
    if (erase) { if (S.roads[key(c, r)] && !bldAt(c, r)) { delete S.roads[key(c, r)]; S.credits += 1; } if (ui.tool === "conduit" && S.conduits[key(c, r)]) { delete S.conduits[key(c, r)]; S.credits += 2; } computePower(); return; }
    if (ui.tool === "road") { if (!S.roads[key(c, r)]) place("road", c, r, "s", true); }
    else if (ui.tool === "paved") { if (S.roads[key(c, r)] !== 2) place("paved", c, r, "s", true); }
    else if (ui.tool === "conduit") { if (!S.conduits[key(c, r)]) place("conduit", c, r, "s", true); }
  }
  function paintLine(a, b, erase) {
    var x = a[0], y = a[1];
    paintRoad(x, y, erase);
    var guard = 0;
    while ((x !== b[0] || y !== b[1]) && guard++ < 100) {
      if (x !== b[0]) x += b[0] > x ? 1 : -1; else if (y !== b[1]) y += b[1] > y ? 1 : -1;
      paintRoad(x, y, erase);
    }
  }
  function clickTile(c, r) {
    if (!inMap(c, r) || ui.titleOpen || SC.active || BB.active) return;
    if (!ui.tool) {
      if (onSetupRocket(c, r)) { openInspector("setup_rocket", null); return; }
      var b = bldAt(c, r);
      if (b && b.type === "greenhouse") return openGh(b);
      if (b && b.type === "catcher") {
        if (!isPowered(b)) { openCatcherPanel(b); return toast("Rocket Catcher needs power! Link it to Solar with Conduits."); }
        if (S.step1 && S.step1.active && S.step1.stage === "catch" && S.rocket.state === "orbit") return callColonyRocket();
        openCatcherPanel(b); return;
      }
      if (b && (b.type === "solar" || b.type === "capacitor" || b.type === "habitat" || b.type === "solopod" || b.type === "terrafab" || b.type === "pad")) {
        openInspector(b.type, b); hud(); return;
      }
      ui.selSpin = null;
      closeInspector(); return;
    }
    if (ui.tool === "demolish") return demolish(c, r);
    if (isRoadTool(ui.tool) || ui.tool === "conduit") return;
    var a = ui.anchor || [c, r];
    place(ui.tool, a[0], a[1], ui.dir);
  }

  function bindInput() {
    cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    cv.addEventListener("pointerdown", function (e) {
      if (ui.titleOpen || SC.active) return;
      // Pass 1 fix B: right/middle-drag still pans while the Builder Box is open; left button stays inert there.
      if (BB.active && !(e.button === 1 || e.button === 2)) return;
      cv.setPointerCapture(e.pointerId);
      var p = canvasPos(e);
      if (e.button === 1 || e.button === 2) { ui.drag = { x: p[0], y: p[1], cx: cam.x, cy: cam.y }; e.preventDefault(); return; }
      ui.downAt = p;
      var t = screenToTile(p[0], p[1]);
      ui.hover = t;
      if (isRoadTool(ui.tool) || ui.tool === "conduit") { ui.painting = true; ui.lastPaint = t; paintRoad(t[0], t[1], false); hud(); }
    });
    cv.addEventListener("pointermove", function (e) {
      if (ui.titleOpen) return;
      var p = canvasPos(e);
      // Pass 3: only a held left button can start a left-drag pan. A stale press point left behind by
      // a paint stroke must never turn the next hover move into a drag that swallows the click.
      if (!ui.drag && ui.downAt && (e.buttons & 1) && !ui.tool && !ui.painting && Math.hypot(p[0] - ui.downAt[0], p[1] - ui.downAt[1]) >= 8) {
        ui.drag = { x: ui.downAt[0], y: ui.downAt[1], cx: cam.x, cy: cam.y };
        cv.classList.add("dragging");
      }
      if (ui.drag) { wcPan = null; cam.x = ui.drag.cx + p[0] - ui.drag.x; cam.y = ui.drag.cy + p[1] - ui.drag.y; clampCam(); return; }
      var t = screenToTile(p[0], p[1]); ui.hover = t;
      if (ui.painting) { paintLine(ui.lastPaint, t, false); ui.lastPaint = t; hud(); }
    });
    function up(e) {
      var p = canvasPos(e);
      if (ui.drag) { ui.drag = null; ui.downAt = null; cv.classList.remove("dragging"); return; }
      // Pass 3: the paint stroke ends here, so clear the press point too. Leaving it set made the
      // next pointer move (toward a building) start a phantom pan, and that click was eaten.
      if (ui.painting) { ui.painting = false; ui.downAt = null; save(); return; }
      if (ui.downAt && Math.hypot(p[0] - ui.downAt[0], p[1] - ui.downAt[1]) < 8) { var t = screenToTile(p[0], p[1]); ui.hover = t; clickTile(t[0], t[1]); hud(); }
      ui.downAt = null;
    }
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", function () { ui.drag = null; ui.painting = false; ui.downAt = null; });
    // Dec 30: click-away closes the in-world building card (not during a rocket skill check, which must finish).
    document.addEventListener("pointerdown", function (e) {
      if (!wcDismissable() || e.button !== 0) return;
      var card = $("inspector");
      if (card.contains(e.target)) return;
      // While a Builder Box is open, map presses stay inert (as before); Esc or Cancel ends it.
      if (BB.active && e.target === cv) return;
      // A press on the card's own object keeps it (clickTile re-opens / toggles it).
      if (e.target === cv) {
        var p = canvasPos(e), t = screenToTile(p[0], p[1]), a = wcAnchor();
        if (!ui.tool && a && !a.gone && t[0] >= a.c && t[1] >= a.r && t[0] < a.c + a.w && t[1] < a.r + a.h) return;
      }
      closeInspector();
    }, true);
    cv.addEventListener("pointerleave", function () { if (!ui.painting) ui.hover = null; });
    var wheelZoom = { accum: 0, lastTs: 0, lockUntil: 0, dir: 0 };
    cv.addEventListener("wheel", function (e) {
      if (ui.titleOpen) return;
      e.preventDefault();
      var dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 32;
      else if (e.deltaMode === 2) dy *= 240;
      if (!dy) return;
      var now = performance.now();
      if (now < wheelZoom.lockUntil) { wheelZoom.accum = 0; return; }
      var dir = (dy < 0 ? 1 : -1) * (invertZoom ? -1 : 1);
      if (now - wheelZoom.lastTs > 260 || (wheelZoom.dir && wheelZoom.dir !== dir)) {
        wheelZoom.accum = 0;
      }
      wheelZoom.lastTs = now;
      wheelZoom.dir = dir;
      wheelZoom.accum += dy;
      if (Math.abs(wheelZoom.accum) >= 90) {
        var p = canvasPos(e);
        stepZoomTier(dir, p[0], p[1]);
        wheelZoom.accum = 0;
        wheelZoom.lockUntil = now + 260;
      }
    }, { passive: false });

    var keys = {};
    window.addEventListener("keydown", function (e) {
      var tag = (e.target.tagName || "").toLowerCase(); if (tag === "input" || tag === "textarea") return;
      if (SC.active && (e.code === "Space" || e.key === " ")) { e.preventDefault(); hitSkillCheck(); return; }
      if (BB.active) {
        if (e.key === "Escape") { closeBuilderBox(); toast("Assembly cancelled."); return; }
        // Pass 1 fix B: WASD / arrows still pan while the Builder Box is open.
        var bk = e.key.toLowerCase();
        if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].indexOf(bk) >= 0) { keys[bk] = true; e.preventDefault(); }
        return;
      }
      if (ui.titleOpen) return;
      var k = e.key.toLowerCase();
      if (k === "r") rotate();
      else if (k === "escape") {
        if ($("colony-pop") && !$("colony-pop").hidden) { setColonyOpen(false); return; }
        if (buildOpen && !ui.tool) { setBuildOpen(false); return; }
        ui.tool = null; ui.selSpin = null; closeInspector(); hud(); setTool(null); ui.tool = null;
        if (buildOpen) setBuildOpen(false);
      }
      else if (k === "b" && !e.ctrlKey && !e.metaKey && !e.altKey) { setBuildOpen(!buildOpen); }
      else if (k === "p") { toggleSlice("power"); }
      else if (k === "+" || k === "=") { stepZoomTier(1); }
      else if (k === "-" || k === "_") { stepZoomTier(-1); }
      else if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].indexOf(k) >= 0) { keys[k] = true; e.preventDefault(); }
    });
    window.addEventListener("keyup", function (e) { keys[e.key.toLowerCase()] = false; });
    panKeys = keys;
    window.addEventListener("blur", function () { for (var kk in keys) keys[kk] = false; });

    document.querySelectorAll("#tools .tool").forEach(function (b) { b.addEventListener("click", function () { setTool(b.dataset.tool); }); });
    if ($("s1-more")) $("s1-more").addEventListener("click", function () {
      var card = $("step1-card"), open = !card.classList.contains("open");
      card.classList.toggle("open", open);
      $("s1-more").setAttribute("aria-expanded", open ? "true" : "false");
      $("s1-more").title = open ? "Hide step instructions" : "Show step instructions";
    });
    document.querySelectorAll("#tools .cat").forEach(function (b) { b.addEventListener("click", function () { setCategory(b.dataset.cat); }); });
    drawToolIcons();
    setCategory("all");
    $("b-power").addEventListener("click", function () { toggleSlice("power"); });
    $("sb-exit").addEventListener("click", function () { setSlice("normal"); });
    $("zoom-pill").addEventListener("click", function () {
      var next = (zoomTier() + 1) % 3;
      var focus = null;
      if (ui.insp && ui.insp.id != null) {
        var ib = S.blds.filter(function (x) { return x.id === ui.insp.id; })[0];
        if (ib) { var fi = bldFootprint(ib); focus = [ib.c + fi[0] / 2, ib.r + fi[1] / 2]; }
      }
      setZoomTier(next, focus);
    });
    $("insp-close").addEventListener("click", closeInspector);
    $("cp-arm-open").addEventListener("click", function () {
      var b = S.blds.filter(function (x) { return x.id === ui.selCatcher; })[0];
      if (b) { b.armsTarget = 0; renderCatcherPanel(); }
    });
    $("cp-arm-closed").addEventListener("click", function () {
      var b = S.blds.filter(function (x) { return x.id === ui.selCatcher; })[0];
      if (b) { b.armsTarget = 1; renderCatcherPanel(); }
    });
    $("gh-tend").addEventListener("click", function () {
      var b = ghBld(); if (!b) return;
      var n = 0; b.slots.forEach(function (s, i) { if (tendSlot(b, i)) n++; });
      toast(n ? ("Tended " + n + " growing bed" + (n > 1 ? "s" : "") + "!") : "No growing beds to tend.");
      save(); renderGh();
    });
    $("gh-repair").addEventListener("click", function () { var b = ghBld(); if (b) repairGh(b); });
    [0, 1, 2].forEach(function (ri) {
      var db = $("tf-dial-" + ri);
      if (db) db.addEventListener("click", function () { rotateTfDial(ri); });
    });
    $("b-pause").addEventListener("click", function () { S.paused = !S.paused; hud(); save(); });
    $("b-speed").addEventListener("click", function () { S.speed = S.speed === 1 ? 2 : 1; hud(); });
    $("b-zin").addEventListener("click", function () { stepZoomTier(1); });
    $("b-zout").addEventListener("click", function () { stepZoomTier(-1); });
    $("b-fit").addEventListener("click", fitCam);
    $("b-orders").addEventListener("click", function () { setMarketOpen($("orders").hidden); });
    $("ord-close").addEventListener("click", function () { setMarketOpen(false); });
    if ($("mkt-tab-sell")) $("mkt-tab-sell").addEventListener("click", function () { marketUi.tab = "sell"; renderOrders(); });
    if ($("mkt-tab-buy")) $("mkt-tab-buy").addEventListener("click", function () { marketUi.tab = "buy"; renderOrders(); });
    var marketTabs = document.querySelector("#orders .mkt-tabs");
    if (marketTabs) marketTabs.addEventListener("keydown", function (e) {
      if ($("orders").hidden || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (!e.target.closest || !e.target.closest('[role="tab"]')) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      e.stopPropagation();
      var target = e.key === "ArrowLeft" ? $("mkt-tab-sell") : $("mkt-tab-buy");
      marketUi.tab = e.key === "ArrowLeft" ? "sell" : "buy";
      renderOrders();
      target.focus({ preventScroll: true });
    });
    if ($("mkt-contract-toggle")) $("mkt-contract-toggle").addEventListener("click", function () { marketUi.contractOpen = !marketUi.contractOpen; renderOrders(); });
    $("ord-ship").addEventListener("click", shipOrder);
    if ($("ord-sell-energy")) $("ord-sell-energy").addEventListener("click", sellAllCapacitorEnergy);
    if ($("gh-close")) $("gh-close").addEventListener("click", closeGh);
    $("gh-plant").addEventListener("click", function () { var b = ghBld(); if (b) b.slots.forEach(function (s, i) { plant(b, i); }); renderGh(); });
    $("gh-harvest").addEventListener("click", function () { var b = ghBld(); if (b) b.slots.forEach(function (s, i) { harvest(b, i); }); renderGh(); });
    $("grok-next").addEventListener("click", function () { $("grok").hidden = true; $("grok-chip").hidden = false; });
    $("grok-skip").addEventListener("click", function () { ui.tutSkipped = true; $("grok").hidden = true; $("grok-chip").hidden = true; $("goal").hidden = true; ncBriefActive = false; ui.ncTutSkipped = true; save(); });
    window.addEventListener("resize", function () { placeNcCall(); });
    $("grok-chip").addEventListener("click", function () { $("grok").hidden = false; $("grok-chip").hidden = true; });
    $("goal").addEventListener("click", function () { var st = tutStep(); showGrok(st); });
    $("b-save").addEventListener("click", function () { save(); toast("Colony saved."); });
    $("b-new").addEventListener("click", function (e) { e.stopPropagation(); setColonyOpen($("colony-pop").hidden); });
    if ($("colony-close")) $("colony-close").addEventListener("click", function () { setColonyOpen(false); });
    if ($("col-colony-menu")) $("col-colony-menu").addEventListener("click", function () { setColonyOpen(false); $("newdlg").hidden = false; });
    document.addEventListener("pointerdown", function (e) {
      var pop = $("colony-pop"), btn = $("b-new");
      if (!pop || pop.hidden) return;
      if (!pop.contains(e.target) && (!btn || !btn.contains(e.target))) setColonyOpen(false);
    });
    // Pass 5: collapsible Build Drawer (lower-left BUILD [B] dock)
    if ($("b-build")) $("b-build").addEventListener("click", function () { setBuildOpen(true); });
    if ($("b-build-close")) $("b-build-close").addEventListener("click", function () { setBuildOpen(false); });
    if ($("b-drawer-x")) $("b-drawer-x").addEventListener("click", function () { setBuildOpen(false); });
    if ($("b-zin2")) $("b-zin2").addEventListener("click", function () { $("b-zin").click(); });
    if ($("b-zout2")) $("b-zout2").addEventListener("click", function () { $("b-zout").click(); });
    if ($("b-fit2")) $("b-fit2").addEventListener("click", fitCam);
    if ($("b-power2")) $("b-power2").addEventListener("click", function () { toggleSlice("power"); });
    // Settings: Save Colony + relocated Back to Main Menu
    if ($("set-save")) $("set-save").addEventListener("click", function () { save(); toast("Colony saved."); if ($("set-save-sol") && S) $("set-save-sol").textContent = "Sol " + S.sol; });
    if ($("set-main-menu")) $("set-main-menu").addEventListener("click", function () {
      save();
      setSettingsOpen(false); setColonyOpen(false); setBuildOpen(false);
      ui.tool = null; closeInspector();
      $("orders").hidden = true; $("newdlg").hidden = true;
      showTitleScreen();
    });
    setBuildOpen(false);
    startGrokLife();
    setSettingsOpen = function (open) {
      var pop = $("settings-pop"), btn = $("b-settings");
      if (!pop || !btn) return;
      pop.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) { setColonyOpen(false); if ($("set-save-sol") && S) $("set-save-sol").textContent = "Sol " + S.sol; }
    }
    if ($("opt-invert-zoom")) {
      $("opt-invert-zoom").checked = invertZoom;
      $("opt-invert-zoom").addEventListener("change", function () {
        invertZoom = !!this.checked;
        try { localStorage.setItem(INVERT_ZOOM_KEY, invertZoom ? "1" : "0"); } catch (e) {}
        toast(invertZoom ? "Scroll zoom inverted." : "Standard scroll zoom restored.");
      });
    }
    if ($("b-settings")) {
      $("b-settings").addEventListener("click", function (e) {
        e.stopPropagation();
        setSettingsOpen($("settings-pop").hidden);
      });
    }
    if ($("settings-close")) $("settings-close").addEventListener("click", function () { setSettingsOpen(false); });
    document.addEventListener("pointerdown", function (e) {
      var pop = $("settings-pop"), btn = $("b-settings");
      if (!pop || pop.hidden) return;
      if (!pop.contains(e.target) && (!btn || !btn.contains(e.target))) setSettingsOpen(false);
    });
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && $("settings-pop") && !$("settings-pop").hidden) setSettingsOpen(false);
    });
    $("new-no").addEventListener("click", function () { $("newdlg").hidden = true; });
    $("new-yes").addEventListener("click", startNewColony);
    $("new-sample").addEventListener("click", startSampleColony);

    // Title screen buttons
    $("t-new").addEventListener("click", startNewColony);
    $("t-sample").addEventListener("click", startSampleColony);
    $("t-continue").addEventListener("click", function () {
      var saved = load();
      if (saved) { S = saved; hideTitleScreen(); syncCrew(); computePower(); fitCam(); renderStep1Card(); hud(); }
      else startNewColony();
    });

    // Skill check click controls
    $("sc-track").addEventListener("pointerdown", function (e) { e.preventDefault(); hitSkillCheck(); });
    $("sc-hit").addEventListener("click", function (e) { e.preventDefault(); hitSkillCheck(); });

    // Builder Box & Catcher panel controls
    $("bb-cancel").addEventListener("click", function () { closeBuilderBox(); toast("Assembly cancelled."); });
    $("bb-back").addEventListener("click", function () { closeBuilderBox(); toast("Assembly cancelled."); });
    if ($("cp-close")) $("cp-close").addEventListener("click", closeCatcherPanel);
    $("cp-launch").addEventListener("click", function () {
      var b = S.blds.filter(function (x) { return x.id === ui.selCatcher; })[0] || catcherBld();
      if (b) launchColonyRocket(b);
    });
    $("cp-call").addEventListener("click", callColonyRocket);
    $("cp-orders").addEventListener("click", function () { closeCatcherPanel(); $("orders").hidden = false; renderOrders(); });

    window.addEventListener("resize", function () { resize(); applyTierScale(zoomTierCur); if (zoomTierCur <= 0) fitCam(); else clampCam(); });
    window.addEventListener("beforeunload", save);
  }

  // Keyboard pan (WASD / arrows): speed follows frame time, eases in and glides to a stop.
  var panKeys = null, panVel = { x: 0, y: 0 };
  function stepKeyboardPan(dt) {
    if (!panKeys) return;
    var keys = panKeys;
    var dx = 0, dy = 0;
    if (!(ui.titleOpen || SC.active)) {
      dx = (keys.a || keys.arrowleft ? 1 : 0) - (keys.d || keys.arrowright ? 1 : 0);
      dy = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
    }
    if (dx && dy) { dx *= 0.7071; dy *= 0.7071; }
    var speed = 860; // CSS px per second
    var ease = 1 - Math.exp(-dt / (dx || dy ? 55 : 70));
    panVel.x += (dx * speed - panVel.x) * ease;
    panVel.y += (dy * speed - panVel.y) * ease;
    if (!dx && Math.abs(panVel.x) < 3) panVel.x = 0;
    if (!dy && Math.abs(panVel.y) < 3) panVel.y = 0;
    if (!panVel.x && !panVel.y) return;
    wcPan = null;
    var bx = cam.x, by = cam.y;
    cam.x += panVel.x * dt / 1000; cam.y += panVel.y * dt / 1000;
    clampCam();
    // stopped by a pan limit: drop the velocity so reversing responds at once
    if (panVel.x && Math.abs(cam.x - bx) < 0.01 && Math.abs(panVel.x) > 30) panVel.x = 0;
    if (panVel.y && Math.abs(cam.y - by) < 0.01 && Math.abs(panVel.y) > 30) panVel.y = 0;
  }

  // ---------- main loop ----------
  function loop(ts) {
    var dt = Math.min(100, ts - lastTs || 16); lastTs = ts;
    tick(dt, dt);
    tickSkillCheck(dt);
    tickBuilderBox(dt);
    tickTutorial(dt);
    tickNcAutoDescent(dt);
    stepKeyboardPan(dt);
    wcStepPan();
    render();
    requestAnimationFrame(loop);
  }
  setInterval(function () { if (!ui.titleOpen) hud(); }, 400);

  A.load().then(function () {
    var saved = load();
    S = saved || freshBlank();
    syncCrew(); computePower();
    buildSoil(); resize(); fitCam(); bindInput();
    $("loading").hidden = true;
    var modeParam = qs.get("mode");
    if (modeParam === "new") startNewColony();
    else if (modeParam === "sample") startSampleColony();
    else showTitleScreen();
    hud();
    requestAnimationFrame(loop);
    window.FC2 = {
      state: function () { return S; }, stats: function () { return stats; }, power: function () { return power; },
      place: function (type, c, r, dir, opts) { return place(type, c, r, dir || "s", false, opts); },
      placeImmediate: function (type, c, r, dir) { return placeImmediate(type, c, r, dir || "s", false); },
      builderBox: function () { return BB; },
      openBuilderBox: openBuilderBox,
      closeBuilderBox: closeBuilderBox,
      launchColonyRocket: launchColonyRocket,
      openCatcherPanel: function () { var b = catcherBld(); if (b) openCatcherPanel(b); },
      setTool: setTool, rotate: rotate, ui: ui, cam: cam,
      footprint: footprint, spriteName: spriteName, setCategory: setCategory, category: function () { return hudCat; }, selectedSpin: function () { var b = selectedSpin(); return b ? { id: b.id, dir: b.dir } : null; },
      roadKey: roadKey, openGh: function (id) { var b = S.blds.filter(function (x) { return x.id === (id == null ? -1 : id) || (id == null && x.type === "greenhouse"); })[0]; if (b) openGh(b); },
      tileToScreen: function (c, r) { var rc = cv.getBoundingClientRect(); return [rc.left + cam.x + (c + 0.5) * T * cam.z, rc.top + cam.y + (r + 0.5) * T * cam.z]; },
      art: function () { return A.report(); }, ship: shipOrder, save: save,
      startNewColony: startNewColony, startSampleColony: startSampleColony,
      callColonyRocket: callColonyRocket,
      skillCheck: function () { return SC; },
      hitSkillCheck: hitSkillCheck,
      step1: function () { return S && S.step1; },
      openTitle: showTitleScreen,
      titleVisible: function () { return ui.titleOpen; },
      slices: MAP_SLICES, setSlice: setSlice, toggleSlice: toggleSlice,
      zoomTier: zoomTier, setZoomTier: setZoomTier,
      openInspector: openInspector, closeInspector: closeInspector,
      openTf: function (id) { var b = S.blds.filter(function (x) { return x.id === (id == null ? -1 : id) || (id == null && x.type === "terrafab"); })[0]; if (b) openInspector("terrafab", b); },
      tfState: function () { var b = tfBld(); return b ? { id: b.id, wafer: b.wafer, lasered: b.lasered || 0, chips: S.chips, chipsMade: stats.chipsMade, powered: isPowered(b), state: b.state } : null; },
      rotateTfDial: rotateTfDial,
      _rot: { rotateLocalTile: rotateLocalTile, dirAngle: dirAngle, buildingEntrances: buildingEntrances, bldHasPort: bldHasPort, doorTile: doorTile, syncCrew: syncCrew, astro: function () { return { road: astroRoad.length, interior: astroInterior.length }; } },
      astronautStats: function () { return { roadCrew: S.crew.filter(function (p) { return p.active; }).length, roadExtra: astroRoad.length, interior: astroInterior.length, art: A.astroReport() }; },
      computePower: computePower, hud: hud,
      placeInstant: function (type, c, r, dir) { return placeImmediate(type, c, r, dir || 's', true); },
      openMarket: function (tab) { setMarketOpen(true, tab); },
      closeMarket: function () { setMarketOpen(false); },
      marketState: function () { ensureMarketState(S); return { sol: S.sol, credits: S.credits, food: S.food, chips: S.chips, chipStock: Object.assign({}, S.chipStock), market: JSON.parse(JSON.stringify(S.market)), supplies: Object.assign({}, S.supplies), upgrades: Object.assign({}, S.upgrades), rovers: S.rovers.length, supplyRockets: S.supplyRockets.map(function (r) { return { state: r.state, arrivalSol: r.arrivalSol, k: r.k, items: r.items }; }) }; },
      advanceSol: function (n) { var cnt = Math.max(1, Math.floor(n || 1)); for (var i = 0; i < cnt; i++) { S.sol++; stepMarketSol(); } return S.sol; },
      triggerMarketEvent: function (eventId) { var ev = MARKET_EVENTS.filter(function (e) { return e.id === eventId; })[0] || MARKET_EVENTS[0]; applyMarketEvent(ev, true); CHIP_GRADES.forEach(function (g) { var spec = MARKET_GRADES[g]; var prev = S.market.prices[g]; S.market.prevPrices[g] = prev; var nextP = clampNum(Math.round(spec.base * (ev.mult[g] || 1)), spec.min, spec.max); S.market.prices[g] = nextP; S.market.history[g].push(nextP); if (S.market.history[g].length > 8) S.market.history[g].shift(); }); hud(); if ($("orders") && !$("orders").hidden) renderOrders(); save(); return S.market; },
      sellChips: sellChipGrade,
      buySupply: orderSupplyItem,
      addChips: function (g, n) { addChips(g, n); hud(); if ($("orders") && !$("orders").hidden) renderOrders(); }
    };
  });
})();
