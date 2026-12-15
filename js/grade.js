"use strict";
/* ===========================================================================
   Grading. Pure logic, no DOM: also loaded by the tests under node.

   A definition is a list of segments. A "piece" is mathematical content the
   answer must contain; everything else is glue and is never required.

   An answer is correct when
     1. every piece appears, in one of its accepted wordings;
     2. pieces keep their order, except the ones marked free;
     3. variables are renamed consistently: one letter for one letter, two
        different variables never share a letter, and a letter that is on
        screen keeps its name;
     4. nothing is left over except glue words.
   A wording that starts with "?" counts only inside a blank, where the rest
   of the sentence is on screen.

   Symbols and their spoken forms are the same token: "a ∈ ℤ" = "a in Z",
   "for some" = "there exists", "a | b" = "a divides b".
   =========================================================================== */
(function (root) {

const TWO = new Set(("am an as at be by do go he if in is it me my no of on or so to " +
  "up us we").split(" "));

/* Words that follow a variable called "a", never the article "a". */
const NOTNOUN = new Set(("is are and or not mod if then such with has have both for to " +
  "from in implies was be as on the that there we it this where when whenever so but by " +
  "of also thus hence since because which while than equal either neither each exactly " +
  "only just at were will can must may doe do exist divide").split(" "));

/* Dropped everywhere: they carry no mathematics. */
const FILLER = new Set(("an the that then we it also thus is are be of for such with they " +
  "their its there said called have has").split(" "));

/* Allowed to be left over in a whole-definition answer. */
const SOFT = new Set(("if when whenever where denoted written defined as by mean which " +
  "this so say call let suppose given follow").split(" "));

const WORD = {
  integers: "integer", union: "∪", intersection: "∩", intersect: "∩", implie: "⇒",
  iff: "⇔", divide: "∣", in: "∈", cross: "×", time: "×", every: "∀", all: "∀",
  each: "∀", any: "∀", some: "∃", exist: "∃", equal: "=", greatest: "largest",
  nonempty: "nonempty", pair: "pair",
};
const LETTER = {Z: "ℤ", N: "ℕ", Q: "ℚ"};

/* [from tokens] -> [to tokens], longest first. Applied left to right. */
const PHRASES = [
  [["if", "and", "only", "if"], ["⇔"]],
  [["is", "an", "element", "of"], ["∈"]],
  [["=", "to"], ["="]],
  [["less", "than", "or", "="], ["≤"]],
  [["one", "-", "to", "-", "one"], ["injective"]],
  [["non", "-", "empty"], ["nonempty"]],
  [["empty", "set"], ["∅"]],
  [["such", "that"], []],
  [["there", "∃"], ["∃"]],
  [["there", "is"], ["∃"]],
  [["there", "are"], ["∃"]],
  [["for", "∃"], ["∃"]],
  [["for", "∀"], ["∀"]],
  [["is", "not"], ["not"]],
  [["are", "not"], ["not"]],
];
const NEGATE = {"∈": "∉", "∣": "∤", "≡": "≢", "=": "≠", "⊆": "⊈"};

const isVar = (t) => /^[A-Za-z]'*$/.test(t);

function pre(s) {
  return String(s)
    .replace(/\$/g, " ")
    .replace(/…/g, " ... ")
    .replace(/[’′‘]/g, "'")
    .replace(/\^\{-1\}|\^\(-1\)|\^-1|⁻¹/g, " ⁻¹ ")
    .replace(/ₙ/g, "n").replace(/_/g, "")
    .replace(/[−–—]/g, "-").replace(/[·⋅]/g, "*")
    .replace(/<=>/g, " ⇔ ").replace(/=>/g, " ⇒ ").replace(/->/g, " → ")
    .replace(/!=|=\/=/g, " ≠ ").replace(/<=/g, " ≤ ").replace(/>=/g, " ≥ ")
    .replace(/\|/g, " ∣ ").replace(/𝒫/g, "P")
    .replace(/∧/g, " and ").replace(/∨/g, " or ").replace(/¬/g, " not ");
}

function stem(w) {
  if (w.length > 3 && w.endsWith("s") && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
  return w;
}

/* text -> canonical tokens */
function norm(text) {
  const raw = [];          /* {t, start} */
  let start = true;
  const re = /\.\.\.|[A-Za-z]+'*|\d+|[^\sA-Za-z\d]/g;
  let m;
  while ((m = re.exec(pre(text)))) {
    const s = m[0];
    if (s === "...") { raw.push({t: "...", start}); start = false; continue; }
    if (/^[A-Za-z]/.test(s)) {
      const w = s.replace(/'+$/, ""), p = s.slice(w.length);
      const lw = w.toLowerCase();
      const split = w.length > 1 && (/^[a-z][A-Z][a-z]$/.test(w) || /^[a-z][A-Z]$/.test(w) ||
        (w.length === 2 && !TWO.has(lw)));
      if (w.length === 1) raw.push({t: w + p, start});
      else if (split) [...w].forEach((c, i) => raw.push({t: i === w.length - 1 ? c + p : c, start: start && i === 0}));
      else raw.push({t: stem(lw), start});
      start = false; continue;
    }
    if (/^\d/.test(s)) { raw.push({t: s, start}); start = false; continue; }
    if (s === ".") { start = true; continue; }
    if (",;\"“”`!?'\\".includes(s)) continue;
    raw.push({t: s, start}); start = false;
  }
  /* single-token maps */
  for (const r of raw) {
    if (LETTER[r.t]) r.t = LETTER[r.t];
    else if (Object.prototype.hasOwnProperty.call(WORD, r.t)) r.t = WORD[r.t];
  }
  /* phrases */
  let a = raw;
  for (const [from, to] of PHRASES) {
    const out = [];
    for (let i = 0; i < a.length; i++) {
      if (from.every((f, k) => a[i + k] && a[i + k].t === f)) {
        to.forEach(t => out.push({t, start: a[i].start}));
        i += from.length - 1;
      } else out.push(a[i]);
    }
    a = out;
  }
  /* the article "a" */
  const b = [];
  for (let i = 0; i < a.length; i++) {
    const t = a[i].t, nx = a[i + 1] && a[i + 1].t;
    const noun = nx && /^[a-z]{2,}$/.test(nx) && !NOTNOUN.has(nx);
    if ((t === "a" || (t === "A" && a[i].start)) && noun) continue;
    b.push(t);
  }
  /* filler, then "not" + relation */
  const c = b.filter(t => !FILLER.has(t));
  const d = [];
  for (let i = 0; i < c.length; i++) {
    if (c[i] === "not" && NEGATE[c[i + 1]]) { d.push(NEGATE[c[i + 1]]); i++; }
    else d.push(c[i]);
  }
  return d;
}

/* ------------------------------------------------------------- compile */
function compile(def) {
  const pieces = [];
  def.segs.forEach((s, i) => {
    if (!s.p) return;
    const seen = new Set(), alts = [];
    const whole = [];        /* without the "?" wordings: blank-only */
    for (const txt of [s.text, ...(s.alts || [])]) {
      const short = txt.startsWith("?");
      const tk = norm(short ? txt.slice(1) : txt), key = tk.join(" ");
      if (!tk.length || seen.has(key)) continue;
      seen.add(key); alts.push(tk);
      if (!short) whole.push(tk);
    }
    pieces.push({seg: i, alts, whole, free: !!s.free, body: i >= def.cut});
  });
  return {pieces};
}

/* Words (and variables) of every segment that is not one of `hidden`. */
function visible(def, cp, hidden) {
  const words = new Set(), vars = new Set();
  const hid = new Set(hidden.map(k => cp.pieces[k].seg));
  def.segs.forEach((s, i) => {
    if (hid.has(i)) return;
    for (const t of norm(s.text)) (isVar(t) ? vars : words).add(t);
  });
  return {words, vars};
}

/* -------------------------------------------------------------- solver
   items: [{toks, alts, free}]. Items that share a `toks` array are placed
   in the same answer and must not overlap. Returns the first assignment
   with no leftover, or the one with the fewest. */
function solve(items, fixed, allowWords, glueVars) {
  const cover = new Map(), last = new Map();
  for (const it of items) if (!cover.has(it.toks)) { cover.set(it.toks, new Uint8Array(it.toks.length)); last.set(it.toks, 0); }
  const bind = new Map(), used = new Set();
  for (const v of fixed) { bind.set(v, v); used.add(v); }
  let best = null;

  function leftovers() {
    const images = new Set();
    let unbound = 0;
    for (const v of glueVars) { if (bind.has(v)) images.add(bind.get(v)); else unbound++; }
    const extra = [], stray = new Set();
    for (const [toks, cv] of cover) toks.forEach((t, i) => {
      if (cv[i] || allowWords.has(t) || SOFT.has(t)) return;
      if (isVar(t)) { if (!images.has(t)) stray.add(t); return; }
      extra.push(t);
    });
    const s = [...stray];
    return extra.concat(s.slice(unbound));
  }

  function place(it, alt, at, k, undo) {
    if (k === alt.length) return true;
    const cv = cover.get(it.toks), tok = it.toks[at + k], want = alt[k];
    if (cv[at + k]) return false;
    if (isVar(want)) {
      if (bind.has(want)) { if (bind.get(want) !== tok) return false; }
      else {
        if (!isVar(tok) || used.has(tok)) return false;
        bind.set(want, tok); used.add(tok); undo.push(want);
      }
    } else if (want !== tok) return false;
    return place(it, alt, at, k + 1, undo);
  }

  function go(i) {
    if (i === items.length) {
      const extra = leftovers();
      if (!best || extra.length < best.extra.length) best = {extra, bind: new Map(bind)};
      return extra.length === 0;
    }
    const it = items[i], cv = cover.get(it.toks), from = it.free ? 0 : last.get(it.toks);
    for (const alt of it.alts) {
      for (let at = from; at + alt.length <= it.toks.length; at++) {
        const undo = [];
        if (place(it, alt, at, 0, undo)) {
          for (let k = 0; k < alt.length; k++) cv[at + k] = 1;
          const keep = last.get(it.toks);
          if (!it.free) last.set(it.toks, at + alt.length);
          const done = go(i + 1);
          last.set(it.toks, keep);
          for (let k = 0; k < alt.length; k++) cv[at + k] = 0;
          if (done) return true;
        }
        for (const v of undo) { used.delete(bind.get(v)); bind.delete(v); }
      }
    }
    return false;
  }
  const ok = go(0);
  return {ok, placed: !!best, extra: best ? best.extra : [], bind: best ? best.bind : new Map()};
}

/* ---------------------------------------------- the whole definition
   -> {ok, pieces: [bool per piece], extra: [tokens]} */
function gradeFull(def, text) {
  const cp = compile(def), toks = norm(text);
  const all = cp.pieces.map((_, k) => k);
  const vis = visible(def, cp, all);
  const items = cp.pieces.map(p => ({toks, alts: p.whole, free: p.free}));
  const r = solve(items, [], vis.words, vis.vars);
  if (r.ok) return {ok: true, pieces: all.map(() => true), extra: []};
  if (r.placed) return {ok: false, pieces: all.map(() => true), extra: r.extra};
  const each = cp.pieces.map(p =>
    solve([{toks, alts: p.whole, free: true}], [], new Set(toks), new Set()).placed);
  return {ok: false, pieces: each, extra: [], order: each.every(Boolean)};
}

/* ------------------------------------------------ one input per blank
   blanks: piece numbers (as counted by compile), texts: what was typed.
   -> {ok, each: [bool]} */
function gradeBlanks(def, blanks, texts) {
  const cp = compile(def), vis = visible(def, cp, blanks);
  const fixed = [...vis.vars];
  const items = blanks.map((k, j) => ({toks: norm(texts[j]), alts: cp.pieces[k].alts, free: true}));
  if (items.every(it => it.toks.length) && solve(items, fixed, vis.words, new Set()).ok)
    return {ok: true, each: blanks.map(() => true)};
  /* left to right, each blank keeping the letters chosen before it */
  const each = [], carried = [];
  let fx = fixed;
  for (const it of items) {
    const r = it.toks.length ? solve(carried.concat([it]), fx, vis.words, new Set()) : {ok: false};
    each.push(r.ok);
    if (r.ok) carried.push(it);
  }
  return {ok: false, each};
}

/* Would `text` be accepted for piece k on its own? (used to keep wrong
   tiles wrong) */
function accepts(def, k, text) {
  return gradeBlanks(def, [k], [text]).ok;
}

const GR = {norm, compile, gradeFull, gradeBlanks, accepts, isVar};
if (typeof module !== "undefined" && module.exports) module.exports = GR;
else root.GR = GR;
})(typeof window !== "undefined" ? window : globalThis);
