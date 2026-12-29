/* Rosewood OS outer shell behaviour for a Toys & Games ROM.
   - marks framed mode so the standalone title bar hides inside a Rosewood OS window
   - follows the Rosewood skin's light/dark scheme (Orbital Obsidian / Solar Alabaster)
   - turns any browser title attributes into custom Rosewood data-tip tooltips
   - forwards notices to the Rosewood OS toast bus */
(() => {
  "use strict";
  const root = document.documentElement;
  const APP = document.currentScript && document.currentScript.getAttribute("data-rom-name") || "";
  const ROM = document.currentScript && document.currentScript.getAttribute("data-rom-id") || "";
  try { if (window.self !== window.top) root.setAttribute("data-rw-framed", "true"); } catch (e) { root.setAttribute("data-rw-framed", "true"); }

  function hosted() {
    return root.getAttribute("data-rosewood-hosted") === "true" || root.getAttribute("data-rw-framed") === "true";
  }

  /* scheme: query param -> dsc-load attrs -> launcher -> media query */
  function setScheme(s) { if (s) root.setAttribute("data-rw-scheme", s === "light" ? "light" : "dark"); }
  function schemeFromDom() {
    try {
      const q = new URLSearchParams(location.search).get("skin");
      if (q === "light" || q === "solar" || q === "alabaster") return "light";
      if (q === "dark" || q === "orbital" || q === "obsidian") return "dark";
    } catch (e) { /* ignore */ }
    const skin = (root.getAttribute("data-dsc-skin") || root.getAttribute("data-skin") || "").toLowerCase();
    const attr = (root.getAttribute("data-scheme") || root.getAttribute("data-dsc-scheme") || "").toLowerCase();
    if (attr === "light" || attr === "dark") return attr;
    if (skin) return /light|dxl|solar|alabaster/.test(skin) ? "light" : "dark";
    if (window.__dsc && typeof window.__dsc.current === "function") {
      try { const c = window.__dsc.current(); if (c && c.scheme) return String(c.scheme).toLowerCase(); } catch (e) { /* ignore */ }
    }
    return "";
  }
  function askScheme() {
    const dom = schemeFromDom();
    if (dom) { setScheme(dom); return; }
    const seated = /^\/rom\//.test(location.pathname);
    const urls = seated ? ["/skins/active"] : ["http://127.0.0.1:43170/skins/current", "/skins/active"];
    const next = (i) => {
      if (i >= urls.length) { if (!root.getAttribute("data-rw-scheme")) setScheme(window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"); return; }
      fetch(urls[i], { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d) => {
        if (d && d.skin && d.skin.scheme) setScheme(String(d.skin.scheme).toLowerCase()); else next(i + 1);
      }).catch(() => next(i + 1));
    };
    next(0);
  }

  /* custom Rosewood tooltips across the whole ROM (zero native browser title tooltips) */
  function liftTitles() {
    document.querySelectorAll("[title]").forEach((e) => {
      if (!e.hasAttribute("title")) return;
      const t = e.getAttribute("title");
      e.removeAttribute("title");
      if (t && t.trim()) e.setAttribute("data-tip", t.trim());
    });
  }
  let tip = null, tipFor = null, tipTimer = 0, suppress = false;
  function showTip(el) {
    const text = el.getAttribute("data-tip");
    if (!text) return;
    if (!tip) { tip = document.createElement("div"); tip.className = "rw-tooltip"; tip.setAttribute("role", "tooltip"); tip.hidden = true; document.body.appendChild(tip); }
    tip.textContent = text; tip.hidden = false;
    const r = el.getBoundingClientRect(), tr = tip.getBoundingClientRect();
    let left = Math.round(r.left + (r.width - tr.width) / 2);
    let top = Math.round(r.bottom + 8);
    if (top + tr.height > window.innerHeight - 6) top = Math.round(r.top - tr.height - 8);
    left = Math.max(8, Math.min(window.innerWidth - tr.width - 8, left));
    top = Math.max(8, top);
    tip.style.left = left + "px"; tip.style.top = top + "px";
    tipFor = el;
  }
  function hideTip() { clearTimeout(tipTimer); tipTimer = 0; tipFor = null; if (tip) tip.hidden = true; }
  document.addEventListener("pointerover", (e) => {
    const el = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
    if (!el || el === tipFor || suppress) return;
    clearTimeout(tipTimer); tipTimer = setTimeout(() => showTip(el), 320);
  });
  document.addEventListener("pointerout", (e) => {
    const el = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
    if (el && !(e.relatedTarget && el.contains(e.relatedTarget))) { hideTip(); suppress = false; }
  });
  document.addEventListener("pointerdown", hideTip, true);
  document.addEventListener("click", () => { hideTip(); suppress = true; setTimeout(() => { suppress = false; }, 120); }, true);

  /* outer-shell toast bridge */
  function shellToast(message, kind) {
    if (!message || !hosted()) return;
    if (window.RosewoodToast && typeof window.RosewoodToast.show === "function" && window.RosewoodToast.hosted) {
      try { window.RosewoodToast.show(String(message), { kind: kind || "info" }); return; } catch (e) { /* fall through */ }
    }
    try { window.parent.postMessage({ type: "rosewood:toast", message: String(message), text: String(message), kind: kind || "info", rom: ROM, source: APP }, "*"); } catch (e) { /* optional */ }
    try { window.parent.postMessage({ desk: "cc.srf", t: "toast", message: String(message), kind: kind || "info" }, "*"); } catch (e) { /* optional */ }
  }
  window.RosewoodShellToast = shellToast;

  function start() {
    askScheme();
    liftTitles();
    new MutationObserver(() => { liftTitles(); const d = schemeFromDom(); if (d) setScheme(d); })
      .observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["title", "data-dsc-skin", "data-scheme", "data-skin"] });
    window.addEventListener("focus", askScheme);
    setInterval(askScheme, 5000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
