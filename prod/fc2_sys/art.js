/* First Colony v2 · elle.fc2 — zero-drift asset loader + Style A painted-pixel fallbacks.
   Every sprite is requested as assets/<exact contract filename>.png. A missing PNG
   (Lilah painting in parallel) gets a procedural Style A fallback drawn at the exact
   contract canvas size, so v2 is playable now and picks up real PNGs with no code change. */
(function () {
  "use strict";
  var T = 64;
  var DIRS = ["s", "e", "n", "w"];

  // Exact filenames from STYLE-A-CONTRACT.md
  var FILES = [];
  for (var i = 1; i <= 4; i++) FILES.push("tile_mars_soil_0" + i);
  ["h", "v", "ne", "nw", "se", "sw", "t_n", "t_e", "t_s", "t_w", "cross"].forEach(function (k) { FILES.push("tile_road_" + k); });
  ["h", "v", "ne", "nw", "se", "sw", "t_n", "t_e", "t_s", "t_w", "cross"].forEach(function (k) { FILES.push("tile_dirt_road_" + k); });
  FILES.push("tile_power_conduit");
  ["habitat", "greenhouse", "terrafab"].forEach(function (b) { DIRS.forEach(function (d) { FILES.push("bldg_" + b + "_" + d); }); });
  for (i = 1; i <= 4; i++) FILES.push("crop_stage_" + i);
  FILES.push("bldg_solar_array", "bldg_landing_pad", "bldg_rocket_catcher", "bldg_capacitor_silo", "bldg_habitat", "bldg_greenhouse", "bldg_terrafab", "prop_rocket");
  // Step 1.6 Solar facings: drop bldg_solar_array_s/_e/_n/_w.png into prod/assets to replace the
  // generated facings (lossless 90-degree pixel turns of bldg_solar_array) with real art.
  ["s", "e", "n", "w"].forEach(function (d) { FILES.push("bldg_solar_array_" + d); });
  // Step 1.5 Lilah sprites (loaded from assets/sprites/<name>.png, with graceful fallback to procedural crisp pixel art)
  var SPRITE_FILES = [
    "catcher_tower_open", "catcher_tower_closed",
    "catcher_tower_base", "catcher_arms_open", "catcher_arms_closed",
    "catcher_arm_back_closed", "catcher_arm_front_closed",
    // Z-layer split of catcher_arms_open (same pixels, lossless): far/upper arm + near/lower arm
    "catcher_arm_back_open", "catcher_arm_front_open",
    "rocket_starship",
    "fx_launch_flame_01", "fx_launch_flame_02",
    "fx_catch_sparks_01", "fx_catch_sparks_02",
    "prop_setup_rocket"
  ];
  // Lilah's Setup Rocket v3 lives at assets/sprites/rocket_setup_v3.png; procedural Setup Rocket stays as fallback.
  var SPRITE_ALIAS = { prop_setup_rocket: "rocket_setup_v3" };
  SPRITE_FILES.forEach(function (f) { FILES.push(f); });
  DIRS.forEach(function (d) { FILES.push("colonist_" + d + "_01", "colonist_" + d + "_02"); });

  var SIZE = {};
  FILES.forEach(function (f) {
    if (/^bldg_habitat|^bldg_landing_pad|^bldg_rocket_catcher/.test(f)) SIZE[f] = [192, 192];
    else if (f === "bldg_capacitor_silo") SIZE[f] = [64, 64];
    else if (/^bldg_greenhouse|^bldg_terrafab/.test(f)) SIZE[f] = /_(e|w)$/.test(f) ? [128, 192] : [192, 128];
    else if (f === "bldg_solar_array" || /^bldg_solar_array_[senw]$/.test(f)) SIZE[f] = [128, 128];
    else if (f === "prop_rocket" || f === "rocket_starship") SIZE[f] = [96, 160];
    else if (/^catcher_/.test(f)) SIZE[f] = [192, 256];
    else if (/^fx_launch_flame_/.test(f)) SIZE[f] = [96, 96];
    else if (/^fx_catch_sparks_/.test(f)) SIZE[f] = [128, 64];
    else if (/^colonist_/.test(f)) SIZE[f] = [32, 32];
    else SIZE[f] = [64, 64];
  });

  var sprites = {}; // name -> {img, fallback:boolean}
  var ready = false;
  var listeners = [];

  function mk(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; var g = c.getContext("2d"); g.imageSmoothingEnabled = false; return c; }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function px(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function outline(g, x, y, w, h, col) { px(g, x, y, w, 2, col); px(g, x, y + h - 2, w, 2, col); px(g, x, y, 2, h, col); px(g, x + w - 2, y, 2, h, col); }

  var C = {
    soil: ["#b5562c", "#ad5028", "#bd5c30", "#a94d26"],
    soilDark: "#7c3519", soilLight: "#cf7040", soilHi: "#dd8350",
    paver: "#c98a5a", paverHi: "#dca06c", paverLo: "#9c6238", paverEdge: "#6e3f22", grout: "#8a5230",
    metal: "#c9c6bf", metalHi: "#e8e5dd", metalLo: "#8d8a84", metalDk: "#4a4744", ink: "#2a1a14",
    amber: "#ffb43a", amberHi: "#ffe08a", amberLo: "#c8741a",
    glass: "rgba(150, 205, 215, 0.55)", glassHi: "rgba(220, 245, 250, 0.7)", frame: "#9aa3a6", frameDk: "#4d5558",
    panel: "#1f3f86", panelHi: "#3d6cc4", panelLine: "#8fb4ee",
    leaf: ["#3f8a2e", "#5aa83a", "#78c44a"], soilBed: "#4a2a18",
    suit: "#e9e6df", suitLo: "#b5b1a8", visor: "#2d3a4a", suitTrim: "#d4762f"
  };

  // ---------- terrain ----------
  function soil(v) {
    var c = mk(64, 64), g = c.getContext("2d"), r = rng(v * 977 + 13);
    px(g, 0, 0, 64, 64, C.soil[v - 1]);
    for (var k = 0; k < 70; k++) {
      var x = Math.floor(r() * 64), y = Math.floor(r() * 64), t = r();
      px(g, x, y, t > 0.8 ? 3 : 2, t > 0.85 ? 2 : 1, t < 0.45 ? C.soilDark : t < 0.85 ? C.soilLight : C.soilHi);
    }
    // pebbles
    for (k = 0; k < 2 + (v % 2); k++) {
      x = 6 + Math.floor(r() * 50); y = 6 + Math.floor(r() * 50);
      px(g, x, y + 1, 6, 4, C.soilDark); px(g, x, y, 5, 4, "#8e4526"); px(g, x + 1, y, 2, 1, C.soilLight);
    }
    if (v === 3) { // a few dry scrub tufts
      px(g, 44, 18, 2, 6, "#6b4a22"); px(g, 41, 20, 2, 4, "#7a5528"); px(g, 47, 20, 2, 4, "#7a5528");
    }
    return c;
  }

  // road connections per key: which sides the paving reaches
  var ROAD_CONN = {
    h: "ew", v: "ns", ne: "ne", nw: "nw", se: "se", sw: "sw",
    t_n: "new", t_e: "nes", t_s: "esw", t_w: "nsw", cross: "nesw"
  };
  function road(key, dirt) {
    var c = mk(64, 64), g = c.getContext("2d"), conn = ROAD_CONN[key];
    var x0 = conn.indexOf("w") >= 0 ? 0 : 8, x1 = conn.indexOf("e") >= 0 ? 64 : 56;
    var y0 = conn.indexOf("n") >= 0 ? 0 : 8, y1 = conn.indexOf("s") >= 0 ? 64 : 56;
    if (conn === "ew") { y0 = 8; y1 = 56; }
    if (conn === "ns") { x0 = 8; x1 = 56; }
    // shadow on soil
    px(g, x0 + 2, y0 + 3, x1 - x0, y1 - y0, "rgba(60,25,10,0.35)");
    px(g, x0, y0, x1 - x0, y1 - y0, C.paverEdge);
    px(g, x0 + (x0 ? 2 : 0), y0 + (y0 ? 2 : 0), x1 - x0 - (x0 ? 2 : 0) - (x1 < 64 ? 2 : 0), y1 - y0 - (y0 ? 2 : 0) - (y1 < 64 ? 2 : 0), C.paver);
    // paver grid
    for (var y = 0; y < 64; y += 8) for (var x = (y / 8) % 2 ? 4 : 0; x < 64; x += 8) {
      if (x + 7 < x0 || x > x1 || y + 7 < y0 || y > y1) continue;
      var ax = Math.max(x + 1, x0 + 2), ay = Math.max(y + 1, y0 + 2), bx = Math.min(x + 7, x1 - 2), by = Math.min(y + 7, y1 - 2);
      if (bx > ax && by > ay) { px(g, ax, ay, bx - ax, by - ay, ((x * 7 + y * 3) % 5 === 0) ? C.paverHi : "#cf905f"); }
    }
    if (dirt) {
      // Tier 1 fallback: rough packed Martian dirt, same 48px corridor (px 8..56) so it joins paved roads cleanly.
      var img = g.getImageData(0, 0, 64, 64), d = img.data, rr = rng(key.length * 31 + 7);
      for (var i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue;
        var lum = (d[i] + d[i + 1] + d[i + 2]) / 3;
        if (lum < 125) { d[i] = 92; d[i + 1] = 46; d[i + 2] = 24; }       // edges / borders
        else { var n = rr(); d[i] = n < 0.3 ? 138 : 150; d[i + 1] = n < 0.3 ? 72 : 82; d[i + 2] = n < 0.3 ? 40 : 46; }
      }
      g.putImageData(img, 0, 0);
      for (var q = 0; q < 26; q++) { var qx = Math.floor(rr() * 64), qy = Math.floor(rr() * 64); if (qx >= x0 + 3 && qx < x1 - 3 && qy >= y0 + 3 && qy < y1 - 3) px(g, qx, qy, 2, 1, rr() < 0.5 ? "#7a3e20" : "#b06a3e"); }
      return c;
    }
    // edge highlights
    if (y0) px(g, x0 + 2, y0 + 2, x1 - x0 - 4, 2, C.paverHi);
    if (y1 < 64) px(g, x0 + 2, y1 - 4, x1 - x0 - 4, 2, C.paverLo);
    return c;
  }

  function conduit() {
    var c = mk(64, 64), g = c.getContext("2d");
    px(g, 26, 0, 12, 64, "#3b3a3d"); px(g, 0, 26, 64, 12, "#3b3a3d");
    px(g, 28, 0, 8, 64, "#6a6764"); px(g, 0, 28, 64, 8, "#6a6764");
    px(g, 30, 0, 2, 64, "#5fe0ff"); px(g, 0, 30, 64, 2, "#5fe0ff");
    px(g, 24, 24, 16, 16, "#2b2a2d"); px(g, 26, 26, 12, 12, "#7d7a76"); px(g, 29, 29, 6, 6, "#7ff0ff");
    for (var k = 6; k < 64; k += 16) { px(g, 25, k, 14, 2, "#222124"); px(g, k, 25, 2, 14, "#222124"); }
    return c;
  }

  // ---------- helpers for buildings ----------
  function shadow(g, x, y, w, h) { g.fillStyle = "rgba(55,22,8,0.38)"; g.fillRect(x + 6, y + 8, w - 6, h - 6); }
  function pad(g, x, y, w, h) { // paved apron under a building
    px(g, x, y, w, h, "#7a4526"); px(g, x + 2, y + 2, w - 4, h - 4, "#8e5330");
    for (var yy = y + 4; yy < y + h - 4; yy += 10) px(g, x + 3, yy, w - 6, 1, "#7a4526");
  }
  function window_(g, x, y, w, h) {
    px(g, x - 2, y - 2, w + 4, h + 4, C.metalDk); px(g, x, y, w, h, C.amberLo); px(g, x + 1, y + 1, w - 2, h - 2, C.amber);
    px(g, x + 2, y + 2, Math.max(2, w / 3), 2, C.amberHi);
  }
  function crate(g, x, y, s, col) { px(g, x, y, s, s, col || "#8a6238"); outline(g, x, y, s, s, "#4e3418"); px(g, x + 1, y + s / 2 - 1, s - 2, 2, "#4e3418"); }
  function barrel(g, x, y, col) { px(g, x, y, 9, 12, col); px(g, x + 1, y + 1, 3, 10, "#ffffff33"); px(g, x, y + 3, 9, 1, "#222"); px(g, x, y + 8, 9, 1, "#222"); }
  function bush(g, x, y) { px(g, x + 2, y, 8, 3, "#3f7a2a"); px(g, x, y + 3, 12, 5, "#4f8f32"); px(g, x + 2, y + 8, 8, 3, "#356a24"); px(g, x + 3, y + 3, 3, 2, "#7fbf4a"); }

  // door on the facing side; returns [x, y, w, h]
  function doorRect(dir, w, h, dw) {
    if (dir === "s") return [w / 2 - dw / 2, h - 16, dw, 16];
    if (dir === "n") return [w / 2 - dw / 2, 0, dw, 16];
    if (dir === "e") return [w - 16, h / 2 - dw / 2, 16, dw];
    return [0, h / 2 - dw / 2, 16, dw];
  }
  function drawDoor(g, dir, w, h, dw) {
    var d = doorRect(dir, w, h, dw || 26), x = d[0], y = d[1];
    // steps
    if (dir === "s") { px(g, x - 4, y + 8, dw + 8, 8, "#a9a49a"); px(g, x - 2, y + 4, dw + 4, 5, "#c9c4ba"); }
    if (dir === "n") { px(g, x - 4, y, dw + 8, 8, "#a9a49a"); px(g, x - 2, y + 7, dw + 4, 5, "#c9c4ba"); }
    if (dir === "e") { px(g, x + 8, y - 4, 8, dw + 8, "#a9a49a"); px(g, x + 4, y - 2, 5, dw + 4, "#c9c4ba"); }
    if (dir === "w") { px(g, x, y - 4, 8, dw + 8, "#a9a49a"); px(g, x + 7, y - 2, 5, dw + 4, "#c9c4ba"); }
    px(g, x, y, d[2], d[3], "#3a2a20");
    if (dir === "s" || dir === "n") { px(g, x + 3, y + 2, d[2] - 6, d[3] - 3, C.amber); px(g, x + 5, y + 3, 4, 2, C.amberHi); }
    else { px(g, x + 2, y + 3, d[2] - 3, d[3] - 6, C.amber); }
  }

  function habitat(dir) {
    var W = 192, H = 192, c = mk(W, H), g = c.getContext("2d");
    shadow(g, 4, 4, W - 8, H - 8);
    pad(g, 6, 6, 180, 180);
    // outer ring / wall
    g.fillStyle = C.ink; g.beginPath(); g.arc(96, 92, 82, 0, Math.PI * 2); g.fill();
    g.fillStyle = C.metalLo; g.beginPath(); g.arc(96, 90, 80, 0, Math.PI * 2); g.fill();
    g.fillStyle = C.metal; g.beginPath(); g.arc(94, 88, 76, 0, Math.PI * 2); g.fill();
    g.fillStyle = C.metalHi; g.beginPath(); g.arc(90, 84, 66, Math.PI * 0.9, Math.PI * 1.6); g.lineTo(90, 84); g.fill();
    // panel seams
    g.strokeStyle = "#9a9790"; g.lineWidth = 2;
    for (var a = 0; a < 12; a++) { var t = a * Math.PI / 6; g.beginPath(); g.moveTo(96 + Math.cos(t) * 62, 90 + Math.sin(t) * 62); g.lineTo(96 + Math.cos(t) * 78, 90 + Math.sin(t) * 78); g.stroke(); }
    g.beginPath(); g.arc(96, 90, 62, 0, Math.PI * 2); g.stroke();
    // windows around the ring
    for (a = 0; a < 8; a++) {
      t = a * Math.PI / 4 + Math.PI / 8;
      var wx = 96 + Math.cos(t) * 70 - 6, wy = 90 + Math.sin(t) * 70 - 5;
      window_(g, wx, wy, 12, 10);
    }
    // central oculus with the lit interior
    g.fillStyle = C.metalDk; g.beginPath(); g.arc(96, 88, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#b8742a"; g.beginPath(); g.arc(96, 88, 42, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#e8a23c"; g.beginPath(); g.arc(96, 88, 38, 0, Math.PI * 2); g.fill();
    // interior floor tiles
    for (var y = 50; y < 126; y += 10) for (var x = 58; x < 134; x += 10) {
      var dx = x + 5 - 96, dy = y + 5 - 88; if (dx * dx + dy * dy < 36 * 36) px(g, x, y, 9, 9, ((x + y) / 10) % 2 ? "#f0b450" : "#e2a244");
    }
    // furniture
    px(g, 72, 70, 16, 10, "#6a4a7a"); px(g, 104, 70, 16, 10, "#6a4a7a"); px(g, 88, 96, 16, 12, "#7a5230");
    px(g, 74, 100, 8, 8, "#3d7a3a"); px(g, 112, 98, 8, 8, "#3d7a3a");
    // vent cap
    g.fillStyle = "#6e6b66"; g.beginPath(); g.arc(96, 88, 14, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#b0ada6"; g.beginPath(); g.arc(96, 88, 11, 0, Math.PI * 2); g.fill();
    for (a = 0; a < 6; a++) { t = a * Math.PI / 3; px(g, 95 + Math.cos(t) * 6, 87 + Math.sin(t) * 6, 2, 2, "#55524e"); }
    // side tanks & crates
    barrel(g, 8, 60, "#c8c4ba"); barrel(g, 8, 76, "#5a7fa8"); crate(g, 168, 140, 14); crate(g, 154, 150, 12, "#6f7f8f");
    bush(g, 20, 150); bush(g, 160, 24);
    drawDoor(g, dir, W, H, 30);
    return c;
  }

  // interior crop-bed rectangles for a greenhouse (in sprite px), 6 slots
  function greenhouseBeds(dir) {
    var horiz = dir === "s" || dir === "n";
    var beds = [];
    if (horiz) { for (var r = 0; r < 2; r++) for (var k = 0; k < 3; k++) beds.push([22 + k * 50, 18 + r * 46, 46, 40]); }
    else { for (var rr = 0; rr < 3; rr++) for (var kk = 0; kk < 2; kk++) beds.push([18 + kk * 46, 22 + rr * 50, 40, 46]); }
    return beds;
  }

  function greenhouse(dir) {
    var horiz = dir === "s" || dir === "n";
    var W = horiz ? 192 : 128, H = horiz ? 128 : 192, c = mk(W, H), g = c.getContext("2d");
    shadow(g, 2, 2, W - 4, H - 4);
    // base wall
    px(g, 4, 4, W - 8, H - 8, "#5a4a30");
    px(g, 6, 6, W - 12, H - 12, "#8a7450");
    // glass roof
    px(g, 10, 10, W - 20, H - 20, "#3d6a3a");
    g.fillStyle = "rgba(120, 190, 200, 0.35)"; g.fillRect(10, 10, W - 20, H - 20);
    greenhouseBeds(dir).forEach(function (b) {
      px(g, b[0], b[1], b[2], b[3], "#6b6f66"); px(g, b[0] + 2, b[1] + 2, b[2] - 4, b[3] - 4, C.soilBed);
      for (var k = 0; k < 5; k++) px(g, b[0] + 5 + k * 8, b[1] + 6 + (k % 2) * 14, 3, 2, "#5e3820");
    });
    // glass tint + reflections
    g.fillStyle = "rgba(170, 220, 230, 0.22)"; g.fillRect(10, 10, W - 20, H - 20);
    g.fillStyle = "rgba(235, 250, 255, 0.35)";
    for (var s = -H; s < W; s += 36) { g.beginPath(); g.moveTo(s, 10); g.lineTo(s + 8, 10); g.lineTo(s + 8 + H - 20, H - 10); g.lineTo(s + H - 20, H - 10); g.closePath(); g.fill(); }
    // frame grid
    g.strokeStyle = C.frame; g.lineWidth = 3;
    g.strokeRect(10, 10, W - 20, H - 20);
    if (horiz) { for (var x = 10 + (W - 20) / 4; x < W - 12; x += (W - 20) / 4) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x, H - 10); g.stroke(); } g.beginPath(); g.moveTo(10, H / 2); g.lineTo(W - 10, H / 2); g.stroke(); }
    else { for (var y = 10 + (H - 20) / 4; y < H - 12; y += (H - 20) / 4) { g.beginPath(); g.moveTo(10, y); g.lineTo(W - 10, y); g.stroke(); } g.beginPath(); g.moveTo(W / 2, 10); g.lineTo(W / 2, H - 10); g.stroke(); }
    // outer frame
    outline(g, 4, 4, W - 8, H - 8, C.frameDk);
    px(g, 6, 6, W - 12, 2, "#c4ccce");
    // grow lights
    if (horiz) { px(g, 16, 12, W - 32, 2, "#d8f4ff"); } else { px(g, 12, 16, 2, H - 32, "#d8f4ff"); }
    // side gear
    if (horiz) { barrel(g, W - 12, H - 40, "#b8b4aa"); crate(g, 0, H - 22, 12); }
    else { barrel(g, W - 12, H - 30, "#b8b4aa"); crate(g, 0, 4, 12); }
    drawDoor(g, dir, W, H, 22);
    return c;
  }

  function terrafab(dir) {
    var horiz = dir === "s" || dir === "n";
    var W = horiz ? 192 : 128, H = horiz ? 128 : 192, c = mk(W, H), g = c.getContext("2d");
    shadow(g, 2, 2, W - 4, H - 4);
    pad(g, 2, 2, W - 4, H - 4);
    // roof body
    px(g, 12, 8, W - 24, H - 16, C.ink);
    px(g, 14, 10, W - 28, H - 20, "#6d7076");
    px(g, 14, 10, W - 28, 4, "#9a9da2");
    // roof panels
    for (var y = 18; y < H - 16; y += 14) for (var x = 18; x < W - 18; x += 22) px(g, x, y, 20, 12, ((x + y) % 3) ? "#767a80" : "#7f838a");
    // solar panels on roof
    var sw = horiz ? 60 : 40, sh = horiz ? 36 : 56;
    px(g, 22, 18, sw, sh, "#0f2148"); px(g, 24, 20, sw - 4, sh - 4, C.panel);
    for (x = 24; x < 22 + sw - 2; x += 9) px(g, x, 20, 1, sh - 4, C.panelLine);
    for (y = 20; y < 18 + sh - 2; y += 9) px(g, 24, y, sw - 4, 1, C.panelLine);
    px(g, 26, 22, 10, 2, C.panelHi);
    if (horiz) { px(g, 22 + sw + 8, 18, sw, sh, "#0f2148"); px(g, 24 + sw + 8, 20, sw - 4, sh - 4, C.panel);
      for (x = 24 + sw + 8; x < 22 + 2 * sw + 6; x += 9) px(g, x, 20, 1, sh - 4, C.panelLine);
      for (y = 20; y < 18 + sh - 2; y += 9) px(g, 24 + sw + 8, y, sw - 4, 1, C.panelLine); }
    else { px(g, 22, 18 + sh + 8, sw, sh, "#0f2148"); px(g, 24, 20 + sh + 8, sw - 4, sh - 4, C.panel);
      for (x = 24; x < 22 + sw - 2; x += 9) px(g, x, 20 + sh + 8, 1, sh - 4, C.panelLine);
      for (y = 20 + sh + 8; y < 18 + 2 * sh + 6; y += 9) px(g, 24, y, sw - 4, 1, C.panelLine); }
    // vents
    px(g, W - 40, H - 34, 22, 16, "#4a4d52"); outline(g, W - 40, H - 34, 22, 16, "#2c2e31");
    for (x = W - 37; x < W - 20; x += 4) px(g, x, H - 31, 2, 10, "#8a8d92");
    // amber windows on the front face band
    if (dir === "s") { window_(g, 30, H - 30, 14, 10); window_(g, W - 70, H - 30, 14, 10); }
    if (dir === "n") { window_(g, 30, 20, 14, 10); window_(g, W - 70, 20, 14, 10); }
    if (dir === "e") { window_(g, W - 30, 30, 10, 14); window_(g, W - 30, H - 70, 10, 14); }
    if (dir === "w") { window_(g, 20, 30, 10, 14); window_(g, 20, H - 70, 10, 14); }
    // side equipment
    barrel(g, 2, 20, "#3f6fa8"); barrel(g, 2, 36, "#b8b4aa"); crate(g, W - 16, 14, 14, "#3f6fa8"); crate(g, W - 14, H - 22, 12);
    // chip glow sign
    px(g, W / 2 - 8, H / 2 - 6, 16, 12, "#1d3a2a"); px(g, W / 2 - 6, H / 2 - 4, 12, 8, "#4fe08a");
    drawDoor(g, dir, W, H, 24);
    return c;
  }

  function solar() {
    var W = 128, H = 128, c = mk(W, H), g = c.getContext("2d");
    shadow(g, 2, 2, W - 4, H - 4);
    pad(g, 4, 4, W - 8, H - 8);
    [[12, 16], [66, 16], [12, 70], [66, 70]].forEach(function (p) {
      var x = p[0], y = p[1];
      px(g, x + 2, y + 4, 50, 40, "rgba(40,18,8,0.45)");
      px(g, x, y, 50, 40, "#8d9096"); px(g, x + 2, y + 2, 46, 36, "#0e1e44"); px(g, x + 3, y + 3, 44, 34, C.panel);
      for (var k = 3; k < 46; k += 8) px(g, x + k, y + 3, 1, 34, C.panelLine);
      for (k = 3; k < 36; k += 8) px(g, x + 3, y + k, 44, 1, C.panelLine);
      px(g, x + 5, y + 5, 12, 2, C.panelHi);
      px(g, x + 22, y + 40, 6, 6, "#5a5d62");
    });
    // inverter box
    px(g, 54, 56, 20, 16, "#4a4d52"); outline(g, 54, 56, 20, 16, "#2c2e31"); px(g, 58, 60, 5, 4, "#5fe0ff");
    return c;
  }

  function landingPad() {
    var W = 192, H = 192, c = mk(W, H), g = c.getContext("2d");
    shadow(g, 4, 4, W - 8, H - 8);
    // octagonal concrete pad
    function oct(inset, col) {
      var a = 6 + inset, b = 186 - inset, k = 30 - inset / 2;
      g.fillStyle = col; g.beginPath();
      g.moveTo(a + k, a); g.lineTo(b - k, a); g.lineTo(b, a + k); g.lineTo(b, b - k); g.lineTo(b - k, b); g.lineTo(a + k, b); g.lineTo(a, b - k); g.lineTo(a, a + k);
      g.closePath(); g.fill();
    }
    oct(0, "#2b2a2c"); oct(3, "#5b5a5c"); oct(8, "#767476");
    // hazard stripes border
    for (var k = 0; k < 160; k += 12) {
      var col = (k / 12) % 2 ? "#e0a428" : "#2a2826";
      px(g, 16 + k, 12, 12, 6, col); px(g, 16 + k, 174, 12, 6, col);
      px(g, 12, 16 + k, 6, 12, col); px(g, 174, 16 + k, 6, 12, col);
    }
    // ring + centre
    g.strokeStyle = "#d8d4cc"; g.lineWidth = 5; g.beginPath(); g.arc(96, 96, 50, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = "#a8a49c"; g.lineWidth = 2; g.beginPath(); g.arc(96, 96, 62, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#8a888a"; g.beginPath(); g.arc(96, 96, 26, 0, Math.PI * 2); g.fill();
    // corner lights
    [[26, 26], [160, 26], [26, 160], [160, 160]].forEach(function (p) { px(g, p[0], p[1], 7, 7, "#3a3836"); px(g, p[0] + 1, p[1] + 1, 5, 5, "#ffd45a"); });
    // side gear
    px(g, 0, 70, 10, 50, "#5a5d62"); crate(g, 182, 80, 10, "#6f7f8f");
    return c;
  }

  function rocket() {
    var W = 96, H = 160, c = mk(W, H), g = c.getContext("2d");
    g.fillStyle = "rgba(40,18,8,0.35)"; g.beginPath(); g.ellipse(52, 140, 34, 12, 0, 0, Math.PI * 2); g.fill();
    // fins
    px(g, 18, 104, 14, 34, "#a8321f"); px(g, 64, 104, 14, 34, "#a8321f");
    px(g, 20, 106, 4, 28, "#d4503a"); px(g, 72, 106, 4, 28, "#7a2416");
    // body
    g.fillStyle = C.ink; g.beginPath(); g.moveTo(48, 6); g.quadraticCurveTo(72, 40, 70, 80); g.lineTo(70, 132); g.lineTo(26, 132); g.lineTo(26, 80); g.quadraticCurveTo(24, 40, 48, 6); g.fill();
    g.fillStyle = "#e6e2da"; g.beginPath(); g.moveTo(48, 10); g.quadraticCurveTo(69, 42, 67, 80); g.lineTo(67, 129); g.lineTo(29, 129); g.lineTo(29, 80); g.quadraticCurveTo(27, 42, 48, 10); g.fill();
    g.fillStyle = "#c2beb6"; g.fillRect(58, 50, 9, 79);
    g.fillStyle = "#f6f4ef"; g.fillRect(33, 56, 6, 70);
    // nose
    g.fillStyle = "#c0392b"; g.beginPath(); g.moveTo(48, 9); g.quadraticCurveTo(62, 30, 64, 46); g.lineTo(32, 46); g.quadraticCurveTo(34, 30, 48, 9); g.fill();
    g.fillStyle = "#e0584a"; g.fillRect(38, 30, 4, 14);
    // porthole
    g.fillStyle = "#2a2a30"; g.beginPath(); g.arc(48, 72, 11, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#6fb6d8"; g.beginPath(); g.arc(48, 72, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#cdeeff"; g.fillRect(44, 67, 4, 3);
    // band + engine
    px(g, 28, 112, 40, 5, "#c0392b");
    px(g, 34, 130, 28, 10, "#3a3a40"); px(g, 38, 140, 20, 5, "#55555c");
    return c;
  }

  function crop(stage) {
    var c = mk(64, 64), g = c.getContext("2d");
    if (stage === 1) {
      [[18, 22], [40, 20], [28, 40], [46, 42]].forEach(function (p) { px(g, p[0], p[1], 4, 3, "#6a4224"); px(g, p[0] + 1, p[1] - 2, 2, 2, "#9fd070"); });
    } else if (stage === 2) {
      [[16, 20], [38, 18], [26, 40], [46, 42]].forEach(function (p) { px(g, p[0] + 3, p[1] + 4, 2, 6, "#3f7a2a"); px(g, p[0], p[1], 8, 5, "#5aa83a"); px(g, p[0] + 2, p[1] - 3, 4, 4, "#78c44a"); });
    } else if (stage === 3) {
      [[14, 18], [36, 16], [24, 38], [44, 40]].forEach(function (p) { px(g, p[0], p[1] + 4, 14, 8, "#3f8a2e"); px(g, p[0] + 2, p[1], 10, 8, "#5aa83a"); px(g, p[0] + 4, p[1] - 3, 6, 5, "#86cf52"); });
    } else {
      [[12, 16], [34, 14], [22, 36], [42, 38]].forEach(function (p) {
        px(g, p[0], p[1] + 4, 18, 10, "#357a28"); px(g, p[0] + 2, p[1], 14, 9, "#4f9e36"); px(g, p[0] + 4, p[1] - 3, 10, 6, "#7cc84a");
        px(g, p[0] + 6, p[1] + 6, 5, 5, "#d8452e"); px(g, p[0] + 7, p[1] + 6, 2, 2, "#ff8a70");
      });
      // ready sparkle
      px(g, 54, 6, 2, 6, "#fff4b0"); px(g, 52, 8, 6, 2, "#fff4b0");
    }
    return c;
  }

  function colonist(dir, frame) {
    var c = mk(32, 32), g = c.getContext("2d");
    var hop = frame === 2 ? -2 : 0;
    g.fillStyle = "rgba(40,18,8,0.35)"; g.beginPath(); g.ellipse(16, 29, 8, 3, 0, 0, Math.PI * 2); g.fill();
    var y = 4 + hop;
    // backpack
    if (dir === "s") { px(g, 10, y + 12, 12, 4, "#8a8f98"); }
    if (dir === "n") { px(g, 10, y + 11, 12, 9, "#6f7680"); outline(g, 10, y + 11, 12, 9, "#3c4046"); }
    if (dir === "e") px(g, 8, y + 11, 4, 9, "#6f7680");
    if (dir === "w") px(g, 20, y + 11, 4, 9, "#6f7680");
    // legs
    px(g, 11, y + 20, 4, frame === 2 ? 5 : 7, C.suitLo); px(g, 17, y + 20, 4, frame === 2 ? 7 : 5, C.suitLo);
    px(g, 10, y + 25 + (frame === 2 ? -1 : 0), 5, 2, "#4a4640"); px(g, 17, y + 25, 5, 2, "#4a4640");
    // body
    px(g, 9, y + 11, 14, 10, C.ink); px(g, 10, y + 12, 12, 8, C.suit);
    px(g, 10, y + 17, 12, 2, C.suitTrim);
    // arms
    px(g, 7, y + 12, 3, 7, C.suit); px(g, 22, y + 12, 3, 7, C.suit);
    // helmet
    g.fillStyle = C.ink; g.beginPath(); g.arc(16, y + 7, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = C.suit; g.beginPath(); g.arc(16, y + 7, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ffffff"; g.fillRect(11, y + 2, 4, 2);
    if (dir === "s") { px(g, 11, y + 5, 10, 5, C.visor); px(g, 12, y + 6, 3, 1, "#7fb0d8"); }
    if (dir === "e") { px(g, 16, y + 5, 6, 5, C.visor); px(g, 18, y + 6, 2, 1, "#7fb0d8"); }
    if (dir === "w") { px(g, 10, y + 5, 6, 5, C.visor); px(g, 11, y + 6, 2, 1, "#7fb0d8"); }
    if (dir === "n") { px(g, 13, y + 9, 6, 2, "#c9c6bf"); }
    return c;
  }


  function setupRocket() {
    var W = 128, H = 128, c = mk(W, H), g = c.getContext("2d");
    // ground shadow
    g.fillStyle = "rgba(40,18,8,0.4)"; g.beginPath(); g.ellipse(64, 108, 42, 13, 0, 0, Math.PI * 2); g.fill();
    // four deployed landing legs
    px(g, 24, 94, 18, 6, "#4a4744"); px(g, 20, 98, 12, 6, "#2a1a14"); px(g, 22, 99, 8, 4, "#8d8a84");
    px(g, 86, 94, 18, 6, "#4a4744"); px(g, 96, 98, 12, 6, "#2a1a14"); px(g, 98, 99, 8, 4, "#8d8a84");
    px(g, 34, 82, 8, 18, "#5d5a56"); px(g, 86, 82, 8, 18, "#5d5a56");
    px(g, 48, 96, 6, 12, "#4a4744"); px(g, 74, 96, 6, 12, "#4a4744");
    // engine bell
    px(g, 52, 92, 24, 10, "#2a282c"); px(g, 56, 100, 16, 6, "#55555c");
    // lower cargo bay (amber-striped starter kit pod)
    px(g, 38, 62, 52, 32, C.ink); px(g, 40, 64, 48, 28, "#d4d0c8");
    px(g, 40, 82, 48, 8, "#d4762f"); px(g, 44, 84, 10, 4, "#ffcf6a"); px(g, 60, 84, 10, 4, "#ffcf6a"); px(g, 76, 84, 8, 4, "#ffcf6a");
    // cargo hatch
    px(g, 54, 68, 20, 12, "#4a4744"); px(g, 56, 70, 16, 8, "#7e8a96"); px(g, 62, 72, 4, 4, "#7fe8ff");
    // upper capsule & nosecone
    px(g, 44, 34, 40, 30, C.ink); px(g, 46, 36, 36, 26, "#ebe8e0");
    px(g, 72, 36, 10, 26, "#c2beb6"); px(g, 48, 38, 6, 22, "#ffffff");
    // nosecone
    g.fillStyle = C.ink; g.beginPath(); g.moveTo(64, 12); g.lineTo(84, 36); g.lineTo(44, 36); g.closePath(); g.fill();
    g.fillStyle = "#c8741a"; g.beginPath(); g.moveTo(64, 15); g.lineTo(80, 35); g.lineTo(48, 35); g.closePath(); g.fill();
    g.fillStyle = "#ffb43a"; g.beginPath(); g.moveTo(64, 17); g.lineTo(68, 35); g.lineTo(52, 35); g.closePath(); g.fill();
    // antenna + beacon
    px(g, 63, 4, 2, 10, "#8d8a84"); px(g, 62, 3, 4, 4, "#6fe8ff");
    // porthole
    px(g, 58, 44, 12, 10, "#2a2a30"); px(g, 60, 46, 8, 6, "#6fd0ff"); px(g, 61, 47, 3, 2, "#dff6ff");
    // starter supply crates beside lander
    px(g, 14, 102, 14, 12, C.ink); px(g, 16, 104, 10, 8, "#d4762f"); px(g, 18, 106, 6, 2, "#ffd27a");
    px(g, 100, 103, 14, 11, C.ink); px(g, 102, 105, 10, 7, "#3d6cc4"); px(g, 104, 107, 6, 2, "#8fb4ee");
    return c;
  }

  function fallback(name) {
    var m;
    if ((m = /^tile_mars_soil_0(\d)$/.exec(name))) return soil(+m[1]);
    if ((m = /^tile_road_(.+)$/.exec(name))) return road(m[1], false);
    if ((m = /^tile_dirt_road_(.+)$/.exec(name))) return road(m[1], true);
    if (name === "tile_power_conduit") return conduit();
    if ((m = /^bldg_habitat_(\w)$/.exec(name))) return habitat(m[1]);
    if ((m = /^bldg_greenhouse_(\w)$/.exec(name))) return greenhouse(m[1]);
    if ((m = /^bldg_terrafab_(\w)$/.exec(name))) return terrafab(m[1]);
    if (name === "bldg_solar_array" || /^bldg_solar_array_[senw]$/.test(name)) return solar();
    if (name === "bldg_landing_pad") return landingPad();
    if (name === "prop_rocket" || name === "rocket_starship") return rocket();
    if (/^catcher_/.test(name)) return mk(192, 256);
    if (/^fx_launch_flame_/.test(name)) return mk(96, 96);
    if (/^fx_catch_sparks_/.test(name)) return mk(128, 64);
    if (name === "prop_setup_rocket") return setupRocket();
    if ((m = /^crop_stage_(\d)$/.exec(name))) return crop(+m[1]);
    if ((m = /^colonist_(\w)_0(\d)$/.exec(name))) return colonist(m[1], +m[2]);
    var s = SIZE[name] || [64, 64], c = mk(s[0], s[1]); return c;
  }

  function loadOne(name, subdir, file) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { sprites[name] = { img: img, fallback: false }; resolve(); };
      img.onerror = function () { sprites[name] = { img: fallback(name), fallback: true }; resolve(); };
      img.src = (subdir || "assets/") + (file || name) + ".png?v=24";
    });
  }

  function load() {
    // Ask the server which contract PNGs and Lilah sprites exist, so missing files never log a 404.
    return fetch("api/assets", { cache: "no-store" }).then(function (r) { return r.json(); }).catch(function () { return { files: [], sprites: [] }; })
      .then(function (j) {
        var have = {}, haveSprite = {};
        (j.files || []).forEach(function (f) { have[f.replace(/\.png$/i, "")] = true; });
        (j.sprites || []).forEach(function (f) { haveSprite[f.replace(/\.png$/i, "")] = true; });
        var baseJobs = FILES.map(function (name) {
          var file = SPRITE_ALIAS[name] || name;
          if (haveSprite[file]) return loadOne(name, "assets/sprites/", file);
          if (have[name]) return loadOne(name, "assets/");
          sprites[name] = { img: fallback(name), fallback: true };
          return null;
        });
        var tdJobs = (j.topdown || []).map(function (f) { return loadTdOne(f.replace(/\.png$/i, "")); });
        var astroJobs = (j.astronauts || []).map(function (f) { return loadAstroOne(f.replace(/\.png$/i, "")); });
        return Promise.all(baseJobs.concat(tdJobs, astroJobs));
      }).then(function () { buildSolarFacings(); ready = true; listeners.forEach(function (f) { f(); }); });
  }

  // Lossless 90-degree clockwise pixel turn (no resampling).
  function turnCW(src) {
    var w = src.naturalWidth || src.width, h = src.naturalHeight || src.height;
    var a = mk(w, h); a.getContext("2d").drawImage(src, 0, 0);
    var sd = a.getContext("2d").getImageData(0, 0, w, h).data;
    var c = mk(h, w), g = c.getContext("2d");
    var out = g.createImageData(h, w), dd = out.data;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var si = (y * w + x) * 4;
      var nx = h - 1 - y, ny = x;
      var di = (ny * h + nx) * 4;
      dd[di] = sd[si]; dd[di + 1] = sd[si + 1]; dd[di + 2] = sd[si + 2]; dd[di + 3] = sd[si + 3];
    }
    g.putImageData(out, 0, 0);
    return c;
  }
  function buildSolarFacings() {
    var base = sprites["bldg_solar_array"];
    var turns = { s: 0, e: 1, n: 2, w: 3 };
    ["s", "e", "n", "w"].forEach(function (d) {
      var key = "bldg_solar_array_" + d;
      if (sprites[key] && !sprites[key].fallback) return; // real per-facing PNG supplied
      var img = base ? base.img : fallback("bldg_solar_array");
      for (var i = 0; i < turns[d]; i++) img = turnCW(img);
      sprites[key] = { img: img, fallback: false, derived: true };
    });
  }


  // ---------- Step 21: Convention-driven top-down motherboard sprite loader ----------
  var tdSprites = {};   // basename (without .png) -> HTMLImageElement
  var tdCache = {};     // procedural fallback cache for missing end-caps, paved roads, & pending buildings

  function loadTdOne(name) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { tdSprites[name] = img; resolve(); };
      img.onerror = function () { resolve(); };
      img.src = "assets/sprites/topdown/" + name + ".png?v=24";
    });
  }

  function td(name) { return tdSprites[name] || null; }
  function hasTd(name) { return !!tdSprites[name]; }

  function maskDirs(m) {
    var d = { n: false, e: false, s: false, w: false };
    if (m === "cross") { d.n = d.e = d.s = d.w = true; }
    else if (m === "t_n") { d.n = d.e = d.w = true; }
    else if (m === "t_e") { d.n = d.e = d.s = true; }
    else if (m === "t_s") { d.e = d.s = d.w = true; }
    else if (m === "t_w") { d.n = d.s = d.w = true; }
    else if (m === "h") { d.e = d.w = true; }
    else if (m === "v") { d.n = d.s = true; }
    else if (m === "ne") { d.n = d.e = true; }
    else if (m === "nw") { d.n = d.w = true; }
    else if (m === "se") { d.s = d.e = true; }
    else if (m === "sw") { d.s = d.w = true; }
    else if (m === "end_n") { d.n = true; }
    else if (m === "end_e") { d.e = true; }
    else if (m === "end_s") { d.s = true; }
    else if (m === "end_w") { d.w = true; }
    return d;
  }

  // Conduit multi-zoom (Dec 23), same naming as buildings:
  //   1x conduit_trace_<variant>.png (32px), 2x conduit_trace_<variant>_zoom1_interior.png (64px),
  //   4x conduit_trace_<variant>_zoom2_detail.png (128px).
  //   Fallback chain: 4x -> 2x -> 1x -> procedural, so dropping files in needs no code change.
  function tdConduitZoom(maskKey, zoomTier) {
    var base = "conduit_trace_" + maskKey;
    if (zoomTier >= 2 && td(base + "_zoom2_detail")) return td(base + "_zoom2_detail");
    if (zoomTier >= 1 && td(base + "_zoom1_interior")) return td(base + "_zoom1_interior");
    return td(base);
  }
  function tdConduit(maskKey, zoomTier) {
    var exact = tdConduitZoom(maskKey, zoomTier || 0);
    if (exact) return exact;
    var ck = "cond_" + maskKey;
    if (tdCache[ck]) return tdCache[ck];
    var c = mk(32, 32), g = c.getContext("2d");
    var srcH = td("conduit_trace_h"), srcV = td("conduit_trace_v");
    var d = maskDirs(maskKey);
    if (d.n && srcV) g.drawImage(srcV, 0, 0, 32, 16, 0, 0, 32, 16);
    if (d.s && srcV) g.drawImage(srcV, 0, 16, 32, 16, 0, 16, 32, 16);
    if (d.w && srcH) g.drawImage(srcH, 0, 0, 16, 32, 0, 0, 16, 32);
    if (d.e && srcH) g.drawImage(srcH, 16, 0, 16, 32, 16, 0, 16, 32);
    // Fallback lines if base PNGs are absent
    if (!srcH || !srcV) {
      g.fillStyle = "#221814";
      if (d.n) g.fillRect(12, 0, 8, 16); if (d.s) g.fillRect(12, 16, 8, 16);
      if (d.w) g.fillRect(0, 12, 16, 8); if (d.e) g.fillRect(16, 12, 16, 8);
      g.fillStyle = "#df9a3c";
      if (d.n) g.fillRect(14, 0, 4, 16); if (d.s) g.fillRect(14, 16, 4, 16);
      if (d.w) g.fillRect(0, 14, 16, 4); if (d.e) g.fillRect(16, 14, 16, 4);
    }
    // Crisp motherboard copper/gold via pad at dead-end or isolated conduit
    px(g, 10, 10, 12, 12, "#1c1816");
    px(g, 11, 11, 10, 10, "#9e5c24");
    px(g, 12, 12, 8, 8, "#e8a842");
    px(g, 13, 13, 6, 6, "#ffd87a");
    px(g, 14, 14, 4, 4, "#2c1e16");
    tdCache[ck] = c;
    return c;
  }

  // Dynamic building port plugs (Dec 23): per-tile underlays drawn beneath a building's
  //   perimeter tile only when that outward edge connects to a conduit or another building.
  //   1x port_plug_<dir>.png (32px), 2x port_plug_<dir>_zoom1_interior.png (64px),
  //   4x port_plug_<dir>_zoom2_detail.png (128px). Fallback chain: 4x -> 2x -> 1x -> null.
  function tdPortPlug(dir, zoomTier) {
    var z = zoomTier || 0;
    var base = "port_plug_" + dir;
    if (z >= 2 && td(base + "_zoom2_detail")) return td(base + "_zoom2_detail");
    if (z >= 1 && td(base + "_zoom1_interior")) return td(base + "_zoom1_interior");
    return td(base);
  }

  // Living Greenhouse v2 (Dec 23): transparent crop overlays greenhouse_crops_stage{1,2,3} drawn on top of
  //   the matching bldg_greenhouse_empty* base. 1x 96x64, 2x _zoom1_interior 192x128, 4x _zoom2_detail 384x256.
  //   Fallback chain: 4x -> 2x -> 1x -> null.
  function tdGreenhouseCrops(stage, zoomTier) {
    var st = Math.max(1, Math.min(3, stage | 0));
    var z = zoomTier || 0;
    var base = "greenhouse_crops_stage" + st;
    if (z >= 2 && td(base + "_zoom2_detail")) return td(base + "_zoom2_detail");
    if (z >= 1 && td(base + "_zoom1_interior")) return td(base + "_zoom1_interior");
    return td(base);
  }

  // Living TerraFab (Dec 23): transparent chip-lasering overlays terrafab_chips_stage{1,2,3} ready for Pass 4.
  function tdTerraFabChips(stage, zoomTier) {
    var st = Math.max(1, Math.min(3, stage | 0));
    var z = zoomTier || 0;
    var base = "terrafab_chips_stage" + st;
    if (z >= 2 && td(base + "_zoom2_detail")) return td(base + "_zoom2_detail");
    if (z >= 1 && td(base + "_zoom1_interior")) return td(base + "_zoom1_interior");
    return td(base);
  }

  // Road multi-zoom (Dec 23 gold pack), same naming as conduits/buildings:
  //   1x road_<kind>_<shape>.png (32px), 2x _zoom1_interior (64px), 4x _zoom2_detail (128px).
  //   Fallback chain: 4x -> 2x -> 1x -> procedural.
  function tdRoadZoom(kind, maskKey, zoomTier) {
    var base = (kind === "paved" ? "road_paved_" : "road_dirt_") + maskKey;
    var z = zoomTier || 0;
    if (z >= 2 && td(base + "_zoom2_detail")) return td(base + "_zoom2_detail");
    if (z >= 1 && td(base + "_zoom1_interior")) return td(base + "_zoom1_interior");
    return td(base);
  }
  // Top-Down Starship v3 (1 tile: 32 / 64 / 128 px), cradled and burn variants.
  function tdStarship(burn, zoomTier) {
    var base = burn ? "starship_topdown_burn" : "starship_topdown";
    var z = zoomTier || 0;
    if (z >= 2 && td(base + "_zoom2_detail")) return td(base + "_zoom2_detail");
    if (z >= 1 && td(base + "_zoom1_interior")) return td(base + "_zoom1_interior");
    return td(base);
  }

  function tdRoad(kind, maskKey, zoomTier) {
    var prefix = kind === "paved" ? "road_paved_" : "road_dirt_";
    var exact = tdRoadZoom(kind, maskKey, zoomTier);
    if (exact) return exact;
    var ck = "rd_" + kind + "_" + maskKey;
    if (tdCache[ck]) return tdCache[ck];
    var c = mk(32, 32), g = c.getContext("2d");
    var d = maskDirs(maskKey);
    if (kind !== "paved") {
      var srcH = td("road_dirt_h"), srcV = td("road_dirt_v");
      if (d.n && srcV) g.drawImage(srcV, 0, 0, 32, 16, 0, 0, 32, 16);
      if (d.s && srcV) g.drawImage(srcV, 0, 16, 32, 16, 0, 16, 32, 16);
      if (d.w && srcH) g.drawImage(srcH, 0, 0, 16, 32, 0, 0, 16, 32);
      if (d.e && srcH) g.drawImage(srcH, 16, 0, 16, 32, 16, 0, 16, 32);
      // Warm Mars dirt center cap / cul-de-sac
      px(g, 7, 7, 18, 18, "#6f3c1e");
      px(g, 8, 8, 16, 16, "#a46438");
      px(g, 10, 10, 12, 12, "#bc7c4a");
      px(g, 12, 11, 8, 3, "#cc8e5b");
      px(g, 11, 18, 6, 2, "#8f542c");
      tdCache[ck] = c;
      return c;
    }
    // Crisp top-down motherboard-curb paved road (until Lilah drops road_paved_*.png)
    function arm(x, y, w, h) {
      px(g, x, y, w, h, "#1e1a18");
      px(g, x + 1, y + 1, w - 2, h - 2, "#6d5846");
      px(g, x + 2, y + 2, w - 4, h - 4, "#3b383a");
    }
    // Outer dark outline + warm curb + dark slate asphalt
    px(g, 6, 6, 20, 20, "#1e1a18");
    if (d.n) px(g, 6, 0, 20, 16, "#1e1a18");
    if (d.s) px(g, 6, 16, 20, 16, "#1e1a18");
    if (d.w) px(g, 0, 6, 16, 20, "#1e1a18");
    if (d.e) px(g, 16, 6, 16, 20, "#1e1a18");
    // Curb trim
    px(g, 7, 7, 18, 18, "#8c6d52");
    if (d.n) px(g, 7, 0, 18, 16, "#8c6d52");
    if (d.s) px(g, 7, 16, 18, 16, "#8c6d52");
    if (d.w) px(g, 0, 7, 16, 18, "#8c6d52");
    if (d.e) px(g, 16, 7, 16, 18, "#8c6d52");
    // Asphalt body
    px(g, 9, 9, 14, 14, "#3a393f");
    if (d.n) px(g, 9, 0, 14, 16, "#3a393f");
    if (d.s) px(g, 9, 16, 14, 16, "#3a393f");
    if (d.w) px(g, 0, 9, 16, 14, "#3a393f");
    if (d.e) px(g, 16, 9, 16, 14, "#3a393f");
    // Subtle road deck highlight & dashed copper-amber lane markers
    px(g, 10, 10, 12, 12, "#45444b");
    if (d.n) { px(g, 15, 2, 2, 5, "#c99652"); px(g, 15, 10, 2, 4, "#c99652"); }
    if (d.s) { px(g, 15, 18, 2, 4, "#c99652"); px(g, 15, 25, 2, 5, "#c99652"); }
    if (d.w) { px(g, 2, 15, 5, 2, "#c99652"); px(g, 10, 15, 4, 2, "#c99652"); }
    if (d.e) { px(g, 18, 15, 4, 2, "#c99652"); px(g, 25, 15, 5, 2, "#c99652"); }
    if (!d.n && !d.s && !d.e && !d.w) px(g, 14, 14, 4, 4, "#c99652");
    tdCache[ck] = c;
    return c;
  }

  function drawPcbPins(g, w, h, step) {
    for (var x = 10; x <= w - 14; x += step) {
      px(g, x, 1, 4, 3, "#e5a93b"); px(g, x + 1, 1, 2, 1, "#ffe08a");
      px(g, x, h - 4, 4, 3, "#e5a93b"); px(g, x + 1, h - 3, 2, 1, "#ffe08a");
    }
    for (var y = 10; y <= h - 14; y += step) {
      px(g, 1, y, 3, 4, "#e5a93b"); px(g, 1, y + 1, 1, 2, "#ffe08a");
      px(g, w - 4, y, 3, 4, "#e5a93b"); px(g, w - 3, y + 1, 1, 2, "#ffe08a");
    }
  }

  function tdFallbackBuilding(baseId, zoomTier) {
    var ck = "bldg_" + baseId + "_z" + zoomTier;
    if (tdCache[ck]) return tdCache[ck];
    var interior = zoomTier >= 1;
    var c, g;
    if (baseId === "habitat") {
      c = mk(96, 96); g = c.getContext("2d");
      drawPcbPins(g, 96, 96, 12);
      // Outer circular dome chassis
      g.fillStyle = "#1a1718"; g.beginPath(); g.arc(48, 48, 42, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#484a52"; g.beginPath(); g.arc(48, 48, 39, 0, Math.PI * 2); g.fill();
      g.fillStyle = interior ? "#262a32" : "#cfd2d6"; g.beginPath(); g.arc(48, 48, 34, 0, Math.PI * 2); g.fill();
      if (interior) {
        // Open top-down interior: 4 quarters + glowing central life-support core
        px(g, 46, 16, 4, 64, "#3e434d"); px(g, 16, 46, 64, 4, "#3e434d");
        // Bunk beds & consoles in quadrants
        [[24, 24], [58, 24], [24, 58], [58, 58]].forEach(function (q) {
          px(g, q[0], q[1], 14, 10, "#1c1f24");
          px(g, q[0] + 2, q[1] + 2, 10, 6, "#5b8cc4");
          px(g, q[0] + 2, q[1] + 2, 4, 6, "#e8e4da");
        });
        g.fillStyle = "#1c1f24"; g.beginPath(); g.arc(48, 48, 12, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#f0a93a"; g.beginPath(); g.arc(48, 48, 8, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#fff1b8"; g.beginPath(); g.arc(48, 48, 4, 0, Math.PI * 2); g.fill();
      } else {
        // Closed geodesic dome roof with amber core ring & radial ribs
        g.strokeStyle = "#8a8f98"; g.lineWidth = 2;
        for (var a = 0; a < 8; a++) {
          var ang = a * Math.PI / 4;
          g.beginPath(); g.moveTo(48 + Math.cos(ang) * 14, 48 + Math.sin(ang) * 14);
          g.lineTo(48 + Math.cos(ang) * 34, 48 + Math.sin(ang) * 34); g.stroke();
        }
        g.fillStyle = "#343740"; g.beginPath(); g.arc(48, 48, 15, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#e8a83e"; g.beginPath(); g.arc(48, 48, 11, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#2b2e36"; g.beginPath(); g.arc(48, 48, 7, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#ffe596"; g.beginPath(); g.arc(48, 48, 3, 0, Math.PI * 2); g.fill();
      }
      // 4 airlock docking collars
      px(g, 43, 6, 10, 8, "#2a2d34"); px(g, 45, 8, 6, 4, "#e5a93b");
      px(g, 43, 82, 10, 8, "#2a2d34"); px(g, 45, 84, 6, 4, "#e5a93b");
      px(g, 6, 43, 8, 10, "#2a2d34"); px(g, 8, 45, 4, 6, "#e5a93b");
      px(g, 82, 43, 8, 10, "#2a2d34"); px(g, 84, 45, 4, 6, "#e5a93b");
    } else if (baseId === "terrafab") {
      c = mk(96, 64); g = c.getContext("2d");
      drawPcbPins(g, 96, 64, 10);
      px(g, 4, 4, 88, 56, "#181a1e");
      px(g, 6, 6, 84, 52, "#353944");
      px(g, 9, 9, 78, 46, interior ? "#1a222c" : "#283448");
      if (interior) {
        // Open chip-fab interior: glowing wafer lines & robotic arms
        px(g, 13, 13, 70, 38, "#141c24");
        for (var i = 0; i < 3; i++) {
          px(g, 17 + i * 22, 17, 18, 30, "#22364a");
          px(g, 19 + i * 22, 19, 14, 12, "#45d9ff");
          px(g, 21 + i * 22, 21, 10, 8, "#b0f4ff");
          px(g, 19 + i * 22, 34, 14, 10, "#c88832");
          px(g, 21 + i * 22, 36, 10, 6, "#ffd87a");
        }
      } else {
        // Closed chip-fab PCB IC roof with cyan status rails & heatsinks
        px(g, 13, 13, 28, 38, "#1f2938");
        px(g, 15, 15, 24, 34, "#2f4e78");
        for (var r = 0; r < 4; r++) px(g, 17, 18 + r * 8, 20, 4, "#58c8f0");
        px(g, 45, 13, 38, 18, "#22252d");
        for (var k = 0; k < 5; k++) px(g, 48 + k * 7, 16, 4, 12, "#767c8a");
        px(g, 45, 34, 38, 17, "#22252d");
        px(g, 48, 37, 32, 11, "#182430");
        px(g, 51, 40, 12, 5, "#64e8ff");
        px(g, 66, 40, 11, 5, "#f0b440");
      }
    } else if (baseId === "landing_pad") {
      c = mk(96, 96); g = c.getContext("2d");
      drawPcbPins(g, 96, 96, 10);
      px(g, 4, 4, 88, 88, "#1a1816");
      px(g, 6, 6, 84, 84, "#3b3a3e");
      px(g, 10, 10, 76, 76, "#2c2c30");
      // Hazard chevrons at corners
      [[10, 10], [74, 10], [10, 74], [74, 74]].forEach(function (q) {
        px(g, q[0], q[1], 12, 12, "#e09c32");
        px(g, q[0] + 3, q[1] + 3, 6, 6, "#232328");
      });
      // Concentric landing target rings
      g.strokeStyle = "#e09c32"; g.lineWidth = 3;
      g.beginPath(); g.arc(48, 48, 28, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = "#8a8d96"; g.lineWidth = 2;
      g.beginPath(); g.arc(48, 48, 18, 0, Math.PI * 2); g.stroke();
      px(g, 45, 22, 6, 52, "#6c6f78");
      px(g, 22, 45, 52, 6, "#6c6f78");
      g.fillStyle = interior ? "#64e8ff" : "#f0b848";
      g.beginPath(); g.arc(48, 48, 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#222328";
      g.beginPath(); g.arc(48, 48, 3, 0, Math.PI * 2); g.fill();
    } else {
      c = mk(64, 64); g = c.getContext("2d");
      px(g, 4, 4, 56, 56, "#2a2b30");
      outline(g, 4, 4, 56, 56, "#e09c32");
    }
    tdCache[ck] = c;
    return c;
  }

  function tdBuilding(baseId, zoomTier) {
    var z = zoomTier || 0;
    var ids = [baseId];
    if (baseId === "rocket_catcher_closed") ids.push("rocket_catcher_open");
    if (baseId === "terrafab_empty") ids.push("terrafab");
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      if (z >= 2 && td("bldg_" + id + "_zoom2_detail")) return td("bldg_" + id + "_zoom2_detail");
      if (z >= 1 && td("bldg_" + id + "_zoom1_interior")) return td("bldg_" + id + "_zoom1_interior");
      if (td("bldg_" + id)) return td("bldg_" + id);
    }
    return tdFallbackBuilding(baseId, z);
  }

  // ---------- Pass 4: 36 Locked Worker Astronaut Sprites (1x=16px, 2x=32px, 4x=64px) ----------
  var astroSprites = {}; // basename without .png -> HTMLImageElement
  function loadAstroOne(name) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { astroSprites[name] = img; resolve(); };
      img.onerror = function () { resolve(); };
      img.src = "assets/astronauts/" + name + ".png?v=24";
    });
  }
  function astro(accent, pose, zoomTier) {
    var acc = accent === "cyan" ? "cyan" : "orange";
    var p = pose || "idle";
    if (acc === "cyan") {
      if (p === "walk_north") p = "walk_a";
      else if (p === "work") p = "carry";
    }
    var sc = zoomTier >= 2 ? "4x" : zoomTier === 1 ? "2x" : "1x";
    var key = "astro_" + acc + "_" + p + "_" + sc;
    if (astroSprites[key]) return astroSprites[key];
    var fb = [
      "astro_" + acc + "_" + p + "_2x",
      "astro_" + acc + "_" + p + "_1x",
      "astro_orange_" + p + "_" + sc,
      "astro_" + acc + "_idle_" + sc,
      "astro_orange_idle_" + sc
    ];
    for (var i = 0; i < fb.length; i++) {
      if (astroSprites[fb[i]]) return astroSprites[fb[i]];
    }
    return sprites["colonist_s_01"] ? sprites["colonist_s_01"].img : fallback("colonist_s_01");
  }
  function astroReport() {
    var keys = Object.keys(astroSprites);
    var loaded = 0;
    keys.forEach(function (k) {
      var im = astroSprites[k];
      if (im && im.complete && im.naturalWidth > 0) loaded++;
    });
    return { total: keys.length, loaded: loaded, names: keys.sort() };
  }

  function tdGround(v) {
    return td("ground_mars_0" + v) || (sprites["tile_mars_soil_0" + v] ? sprites["tile_mars_soil_0" + v].img : fallback("tile_mars_soil_0" + v));
  }

  window.FC2Art = {
    T: T, FILES: FILES, SIZE: SIZE,
    load: load,
    ready: function () { return ready; },
    get: function (name) { var s = sprites[name]; return s ? s.img : (sprites[name] = { img: fallback(name), fallback: true }).img; },
    isFallback: function (name) { return !sprites[name] || sprites[name].fallback; },
    greenhouseBeds: greenhouseBeds,
    doorRect: doorRect,
    td: td, hasTd: hasTd, tdBuilding: tdBuilding, tdConduit: tdConduit, tdPortPlug: tdPortPlug, tdGreenhouseCrops: tdGreenhouseCrops, tdTerraFabChips: tdTerraFabChips, tdRoad: tdRoad, tdStarship: tdStarship, tdGround: tdGround,
    astro: astro, astroReport: astroReport,
    tdCount: function () { return Object.keys(tdSprites).length; },
    report: function () { var real = 0, fb = []; FILES.forEach(function (f) { if (sprites[f] && !sprites[f].fallback) real++; else fb.push(f); }); return { total: FILES.length, fromPng: real, fallback: fb }; }
  };
})();
