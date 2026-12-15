"use strict";
/* ===========================================================================
   Shared helpers: DOM, math rendering, seeded random, theme.
   =========================================================================== */

const $ = (id) => document.getElementById(id);

/* h("div", {class: "x", onclick: f}, child, "text", ...) */
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "html") el.innerHTML = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

/* Text with $...$ spans. KaTeX if it loaded, readable plain text if not. */
function rich(text) {
  const f = document.createDocumentFragment();
  String(text).split(/(\$[^$]*\$)/).forEach(part => {
    if (!part) return;
    if (part[0] !== "$") { f.append(part); return; }
    const src = part.slice(1, -1), span = document.createElement("span");
    if (window.katex) {
      try { katex.render(src, span, {throwOnError: false}); f.append(span); return; } catch (e) { /* plain */ }
    }
    span.textContent = src.replace(/\\binom\{([^}]*)\}\{([^}]*)\}/g, "C($1, $2)").replace(/\\[a-zA-Z]+|[{}]/g, "");
    f.append(span);
  });
  return f;
}

const cssv = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const isDark = () => cssv("color-scheme").includes("dark");

/* Seeded generator (mulberry32). */
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;

/* Insert text at the caret of an input or textarea. */
function insertAt(el, s) {
  const a = el.selectionStart ?? el.value.length, b = el.selectionEnd ?? a;
  el.value = el.value.slice(0, a) + s + el.value.slice(b);
  el.focus();
  el.setSelectionRange(a + s.length, a + s.length);
  el.dispatchEvent(new Event("input", {bubbles: true}));
}

const SYMBOLS = ["∈", "∉", "ℤ", "ℕ", "⊆", "∣", "≡", "≠", "≤", "×", "∪", "∩", "∅", "∀", "∃", "⇒", "⇔", "→", "∘", "⁻¹", "′", "−", "…"];
/* A row of symbol keys that type into whatever `target()` returns. */
function symbolKeys(target) {
  return h("div", {class: "keys", role: "group", "aria-label": "symbols"},
    SYMBOLS.map(s => h("button", {type: "button", onmousedown: (e) => e.preventDefault(),
      onclick: () => { const el = target(); if (el) insertAt(el, s); }}, s)));
}
