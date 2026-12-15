"use strict";
/* ===========================================================================
   Definitions as data, and the exercises made from them. Pure logic.

   Markup (used by data.js):
     An <<integer n>> is even if || <<n = 2a>> <<~for some integer a ;; for some a ∈ ℤ>>.
       ||            the cut: what comes before is always shown
       <<x ;; y>>    a piece; x is shown, y is also accepted
       <<~x>>        a piece that may sit anywhere in the answer
       <<x ;; ?y>>   y is accepted only in a blank, not when typing it all
     <<!x>>        a key piece: the heart of the definition, never given away

   Parsed form:
     {id, ch, term, ref, cut, segs: [{p:false,text} | {p:true,text,alts,free,core}]}
   `cut` is the number of segments that belong to the start.
   =========================================================================== */
(function (root) {
const GR = typeof module !== "undefined" && module.exports ? require("./grade.js") : root.GR;

function parse(meta, markup) {
  const segs = [];
  let cut = null;
  const re = /<<([~!]*)([\s\S]*?)>>|\|\|/g;
  let at = 0, m;
  const glue = (t) => { if (t) segs.push({p: false, text: t}); };
  while ((m = re.exec(markup))) {
    glue(markup.slice(at, m.index));
    at = re.lastIndex;
    if (m[0] === "||") { cut = segs.length; continue; }
    const parts = m[2].split(";;").map(x => x.trim()).filter(Boolean);
    segs.push({p: true, text: parts[0], alts: parts.slice(1), free: m[1].includes("~"), core: m[1].includes("!")});
  }
  glue(markup.slice(at));
  return Object.assign({}, meta, {segs, cut: cut === null ? 0 : cut});
}

/* piece number (0,1,2..) -> segment index, and the pieces after the cut */
function pieceSegs(def) {
  const out = [];
  def.segs.forEach((s, i) => { if (s.p) out.push(i); });
  return out;
}
function bodyPieces(def) {
  return pieceSegs(def).map((seg, k) => ({seg, k})).filter(x => x.seg >= def.cut).map(x => x.k);
}
const fullText = (def) => def.segs.map(s => s.text).join("").replace(/\s+/g, " ").trim();

function shuffle(r, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* A key piece is the one that says what the term means (n = 2a), as opposed
   to the ones around it (for some integer a). Built-in definitions mark
   theirs; for the rest, a piece that states a relation counts as key. */
const RELATION = /[=≠<>≤≥∣∤≡⊆⊂∉]|\b(implies|if and only if|iff|divides)\b/;
const looksKey = (text) => RELATION.test(text);
const isCore = (seg) => typeof seg.core === "boolean" ? seg.core : looksKey(seg.text);

/* level: 0 easy, 1 medium, 2 hard, 3 extreme
   -> {level, blanks: [piece numbers], tiles: [text] | null} */
function exercise(def, level, defs, r) {
  const body = bodyPieces(def);
  if (level === 3) return {level, blanks: pieceSegs(def).map((_, k) => k), tiles: null};
  /* Key pieces are always blank: the answer is never on screen. The other
     blanks are drawn again every time. Easy hides half of the pieces;
     medium and hard hide anything from half to all of them. */
  const segs = pieceSegs(def);
  const key = body.filter(k => isCore(def.segs[segs[k]]));
  const rest = body.filter(k => !key.includes(k));
  const least = Math.max(Math.ceil(body.length / 2), key.length);
  const n = level === 0 ? least : least + Math.floor(r() * (body.length - least + 1));
  const blanks = key.concat(shuffle(r, rest).slice(0, n - key.length)).sort((a, b) => a - b);
  if (level === 2) return {level, blanks, tiles: null};
  const right = blanks.map(k => def.segs[segs[k]].text);
  const want = level === 0 ? 2 : 4;
  /* wrong tiles: the same chapter first, and among those the ones that look
     like the answers (a formula against a formula), the tempting ones */
  const kinds = new Set(right.map(looksKey));
  const alike = (pool) => { const s = shuffle(r, pool); return s.filter(t => kinds.has(looksKey(t))).concat(s.filter(t => !kinds.has(looksKey(t)))); };
  const near = tilePool(defs.filter(d => d.ch === def.ch && d.id !== def.id));
  const far = tilePool(defs.filter(d => d.ch !== def.ch));
  const wrong = [];
  for (const t of alike(near).concat(alike(far))) {
    if (wrong.length >= want) break;
    if (right.includes(t) || wrong.includes(t)) continue;
    if (blanks.some(k => GR.accepts(def, k, t))) continue;
    wrong.push(t);
  }
  return {level, blanks, tiles: shuffle(r, right.concat(wrong))};
}

/* every piece text of these definitions */
function tilePool(defs) {
  const s = new Set();
  for (const d of defs) for (const g of d.segs) if (g.p) s.add(g.text);
  return [...s];
}

/* ------------------------------------------------------ cutting by hand
   The editor works on words. toWords() flattens a definition; fromWords()
   builds it back. A run of blank words is one piece; it keeps its accepted
   wordings as long as its words are untouched. */
function toWords(def) {
  const words = [];
  let cutWord = null;
  def.segs.forEach((s, i) => {
    if (i === def.cut) cutWord = words.length;
    const tight = i > 0 && !/^\s/.test(s.text) && !/\s$/.test(def.segs[i - 1].text);
    s.text.split(/\s+/).filter(Boolean).forEach((w, k) =>
      words.push({w, blank: !!s.p, src: s.p ? i : -1, tight: k === 0 && tight}));
  });
  if (cutWord === null) cutWord = words.length;
  return {words, cut: cutWord};
}
function fromWords(def, words, cutWord) {
  const join = (ws) => ws.map((x, k) => (k && !x.tight ? " " : "") + x.w).join("");
  const segs = [];
  let cut = null, i = 0;
  while (i < words.length) {
    let j = i + 1;
    while (j < words.length && j !== cutWord && words[j].blank === words[i].blank &&
      (!words[i].blank || words[j].src === words[i].src)) j++;
    const run = words.slice(i, j), text = join(run);
    const sep = i > 0 && !run[0].tight ? " " : "";
    if (words[i].blank) {
      if (sep) {
        const prev = segs[segs.length - 1];
        if (prev && !prev.p) prev.text += sep; else segs.push({p: false, text: sep});
      }
      if (i === cutWord) cut = segs.length;
      const old = run[0].src >= 0 ? def.segs[run[0].src] : null;
      const same = !!old && old.p && old.text.split(/\s+/).filter(Boolean).join(" ") === run.map(x => x.w).join(" ");
      const piece = {p: true, text: same ? old.text : text, alts: same ? old.alts.slice() : [], free: same ? !!old.free : false};
      if (same && typeof old.core === "boolean") piece.core = old.core;
      segs.push(piece);
    } else {
      if (i === cutWord) cut = segs.length;
      segs.push({p: false, text: sep + text});
    }
    i = j;
  }
  if (cut === null) cut = segs.length;
  return Object.assign({}, def, {segs, cut});
}

/* a new definition from plain text: start = up to the first " is " / " if " */
function fromText(meta, text) {
  const t = text.replace(/\s+/g, " ").trim();
  const m = / (if|is|are|means) /.exec(t);
  const at = m ? m.index + m[0].length : 0;
  const dot = /[.]$/.test(t) ? "." : "";
  const head = t.slice(0, at), body = t.slice(at, t.length - dot.length);
  const segs = [];
  if (head) segs.push({p: false, text: head});
  if (body) segs.push({p: true, text: body, alts: [], free: false});
  if (dot) segs.push({p: false, text: dot});
  return Object.assign({}, meta, {segs, cut: head ? 1 : 0});
}

/* Is this object a usable definition? (imports) */
function valid(d) {
  return !!d && typeof d.term === "string" && Array.isArray(d.segs) && d.segs.length > 0 &&
    d.segs.every(s => s && typeof s.text === "string" && (!s.p || Array.isArray(s.alts))) &&
    Number.isInteger(d.cut) && d.cut >= 0 && d.cut <= d.segs.length && d.segs.some(s => s.p);
}

const CZ = {parse, pieceSegs, bodyPieces, fullText, isCore, exercise, tilePool, toWords, fromWords, fromText, valid, shuffle};
if (typeof module !== "undefined" && module.exports) module.exports = CZ;
else root.CZ = CZ;
})(typeof window !== "undefined" ? window : globalThis);
