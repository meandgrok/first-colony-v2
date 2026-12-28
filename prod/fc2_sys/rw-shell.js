/* Rosewood OS outer shell behaviour for a Toys & Games ROM (shell only).
   - marks framed mode so the standalone title bar hides inside a Rosewood OS window
   - follows the Rosewood skin's light/dark scheme for the shell only
   - turns browser title tooltips on the outer shell into custom Rosewood tooltips
   - forwards outer-shell notices to the Rosewood OS toast bus
   The in-game UI is not touched. */
(() => {
  "use strict";
  const root = document.documentElement;
  const APP = document.currentScript && document.currentScript.getAttribute("data-rom-name") || "";
  const ROM = document.currentScript && document.currentScript.getAttribute("data-rom-id") || "";
  try { if (window.self !== window.top) root.setAttribute("data-rw-framed", "true"); } catch (e) { root.setAttribute("data-rw-framed", "true"); }

  function hosted() {
    return root.getAttribute("data-rosewood-hosted") === "true" || root.getAttribute("data-rw-framed") === "true";
  }

  /* scheme: dsc-load marks data-dsc-skin / data-scheme; otherwise ask the launcher */
  function setScheme(s) { if (s) root.setAttribute("data-rw-scheme", s === "light" ? "light" : "dark"); }
  function schemeFromDom() {
    const skin = (root.getAttribute("data-dsc-skin") || root.getAttribute("data-skin") || "").toLowerCase();
    const attr = (root.getAttribute("data-scheme") || root.getAttribute("data-dsc-scheme") || "").toLowerCase();
    if (attr === "light" || attr === "dark") return attr;
    if (skin) return /light|dxl/.test(skin) ? "light" : "dark";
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

  /* shell tooltips */
  function shellNodes() { return [...document.querySelectorAll("[data-rw-standalone-header], [data-rw-standalone-header] *")]; }
  function liftShellTitles() {
    shellNodes().forEach((e) => {
      if (!e.hasAttribute("title")) return;
      const t = e.getAttribute("title");
      e.removeAttribute("title");
      if (t && t.trim()) e.setAttribute("data-tip", t.trim());
    });
  }
  let tip = null, tipFor = null, tipTimer = 0, suppress = false;
  function inShell(el) { return !!(el && el.closest && el.closest("[data-rw-standalone-header]")); }
  function showTip(el) {
    const text = el.getAttribute("data-tip");
    if (!text) return;
    if (!tip) { tip = document.createElement("div"); tip.className = "rw-tooltip"; tip.setAttribute("role", "tooltip"); tip.hidden = true; document.body.appendChild(tip); }
    tip.textContent = text; tip.hidden = false;
    const r = el.getBoundingClientRect();
    let x = Math.max(6, Math.min(r.left + r.width / 2 - tip.offsetWidth / 2, window.innerWidth - tip.offsetWidth - 6));
    let y = r.bottom + 8;
    if (y + tip.offsetHeight > window.innerHeight - 6) y = r.top - tip.offsetHeight - 8;
    tip.style.left = Math.round(x) + "px"; tip.style.top = Math.round(Math.max(6, y)) + "px";
    tipFor = el;
  }
  function hideTip() { if (tip) tip.hidden = true; tipFor = null; clearTimeout(tipTimer); }
  document.addEventListener("pointerover", (e) => {
    const el = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
    if (!el || !inShell(el) || el === tipFor || suppress) return;
    clearTimeout(tipTimer); tipTimer = setTimeout(() => showTip(el), 350);
  });
  document.addEventListener("pointerout", (e) => {
    const el = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
    if (el && inShell(el) && !(e.relatedTarget && el.contains(e.relatedTarget))) { hideTip(); suppress = false; }
  });
  document.addEventListener("pointerdown", hideTip, true);
  document.addEventListener("click", () => { hideTip(); suppress = true; }, true);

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
    liftShellTitles();
    new MutationObserver(() => { liftShellTitles(); const d = schemeFromDom(); if (d) setScheme(d); })
      .observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["title", "data-dsc-skin", "data-scheme", "data-skin"] });
    window.addEventListener("focus", askScheme);
    setInterval(askScheme, 5000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
