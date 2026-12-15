import test from "node:test";
import assert from "node:assert/strict";
import GR from "../js/grade.js";
import CZ from "../js/cloze.js";
import DATA from "../js/data.js";

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pool = DATA.DEFS;

test("parse: cut, pieces, accepted wordings, free", () => {
  const d = CZ.parse({id: "x", term: "t"}, "An <<integer n>> is even if || <<n = 2a>> <<~for some a ;; some a>>.");
  assert.equal(d.cut, 3);
  assert.deepEqual(d.segs.map(s => s.p), [false, true, false, false, true, false, true, false]);
  assert.deepEqual(d.segs[6].alts, ["some a"]);
  assert.equal(d.segs[6].free, true);
  assert.equal(CZ.fullText(d), "An integer n is even if n = 2a for some a.");
});

test("levels blank what they should: key pieces always, the rest at random", () => {
  for (const d of DATA.DEFS) {
    const segs = CZ.pieceSegs(d), body = CZ.bodyPieces(d), all = segs.length;
    const key = body.filter(k => CZ.isCore(d.segs[segs[k]]));
    const least = Math.max(Math.ceil(body.length / 2), key.length);
    const seen = [new Set(), new Set(), new Set()];
    for (let seed = 1; seed <= 40; seed++) for (const lv of [0, 1, 2]) {
      const ex = CZ.exercise(d, lv, pool, rng(seed));
      assert.ok(ex.blanks.every(k => body.includes(k)), d.id);
      assert.ok(key.every(k => ex.blanks.includes(k)), d.id + ": a key piece is on screen");
      assert.equal(new Set(ex.blanks).size, ex.blanks.length);
      if (lv === 0) assert.equal(ex.blanks.length, least, d.id);
      else assert.ok(ex.blanks.length >= least && ex.blanks.length <= body.length, d.id);
      if (lv === 2) assert.equal(ex.tiles, null);
      else assert.equal(ex.tiles.length, ex.blanks.length + (lv === 0 ? 2 : 4), d.id);
      seen[lv].add(ex.blanks.join(","));
    }
    const loose = body.length - key.length;
    if (loose > 0) for (const lv of [1, 2]) assert.ok(seen[lv].size > 1, d.id + " level " + lv + " never changes");
    if (loose > 1 && least > key.length) assert.ok(seen[0].size > 1, d.id + " easy never changes");
    assert.equal(CZ.exercise(d, 3, pool, rng(1)).blanks.length, all);
  }
});

test("key pieces: marked in the data, guessed for a definition of your own", () => {
  const even = DATA.DEFS.find(x => x.id === "4.1"), segs = CZ.pieceSegs(even);
  for (let seed = 1; seed <= 30; seed++) for (const lv of [0, 1, 2]) {
    const shown = CZ.exercise(even, lv, pool, rng(seed)).blanks.map(k => even.segs[segs[k]].text);
    assert.ok(shown.includes("n = 2a"));
  }
  assert.ok(CZ.isCore({p: true, text: "n = k²"}));
  assert.ok(!CZ.isCore({p: true, text: "for some integer k"}));
  assert.ok(!CZ.isCore({p: true, text: "n = k²", core: false}));
});

test("a wrong tile is never an accepted answer; the right tiles solve it", () => {
  for (const d of DATA.DEFS) for (let seed = 1; seed <= 6; seed++) for (const lv of [0, 1]) {
    const ex = CZ.exercise(d, lv, pool, rng(seed)), segs = CZ.pieceSegs(d);
    const right = ex.blanks.map(k => d.segs[segs[k]].text);
    assert.ok(GR.gradeBlanks(d, ex.blanks, right).ok, d.id);
    for (const t of ex.tiles) if (!right.includes(t))
      for (const k of ex.blanks) assert.ok(!GR.accepts(d, k, t), d.id + ": " + t);
  }
});

test("cutting by hand: words round-trip, and edits rebuild the pieces", () => {
  for (const d of DATA.DEFS) {
    const {words, cut} = CZ.toWords(d);
    const back = CZ.fromWords(d, words, cut);
    assert.equal(CZ.fullText(back), CZ.fullText(d), d.id);
    assert.deepEqual(back.segs.filter(s => s.p), d.segs.filter(s => s.p), d.id);
    assert.equal(CZ.toWords(back).cut, cut, d.id);
    assert.ok(GR.gradeFull(back, CZ.fullText(d)).ok, d.id);
  }
  const d = DATA.DEFS.find(x => x.id === "4.5b");
  const {words} = CZ.toWords(d);
  words.forEach(w => { w.blank = false; });
  const i = words.findIndex(w => w.w === "more");
  words[i].blank = words[i + 1].blank = words[i + 2].blank = true;
  const e = CZ.fromWords(d, words, 3);
  assert.equal(CZ.toWords(e).cut, 3);
  assert.deepEqual(e.segs.filter(s => s.p).map(s => s.text), ["more than two"]);
  assert.equal(CZ.fullText(e), CZ.fullText(d));
});

test("a new definition from plain text is usable at once", () => {
  const d = CZ.fromText({id: "u1", term: "square"}, "An integer n is a perfect square if n = k² for some integer k.");
  assert.ok(CZ.valid(d));
  assert.equal(d.segs[0].text, "An integer n is ");
  assert.equal(CZ.fullText(d), "An integer n is a perfect square if n = k² for some integer k.");
  assert.ok(GR.gradeFull(d, "n is a perfect square if n = k² for some integer k").ok);
  assert.ok(!GR.gradeFull(d, "n = k² for every integer k").ok);
  assert.ok(!CZ.valid({term: "x", segs: [{p: false, text: "a"}], cut: 0}));
});
