// node --test
import test from "node:test";
import assert from "node:assert/strict";
import GR from "../js/grade.js";
import CZ from "../js/cloze.js";
import DATA from "../js/data.js";

const by = (id) => DATA.DEFS.find(d => d.id === id);
const full = (id, text) => GR.gradeFull(by(id), text).ok;

test("data: ids are unique and every definition has a piece after the cut", () => {
  const ids = new Set();
  for (const d of DATA.DEFS) {
    assert.ok(!ids.has(d.id), d.id); ids.add(d.id);
    assert.ok(CZ.valid(d), d.id);
    assert.ok(CZ.bodyPieces(d).length > 0, d.id + " has nothing to fill");
    assert.ok(d.cut > 0, d.id + " has no start");
    assert.ok(DATA.CHAPTERS.some(c => c.ch === d.ch), d.id);
  }
});

test("every definition accepts its own text, typed whole", () => {
  for (const d of DATA.DEFS) assert.ok(GR.gradeFull(d, CZ.fullText(d)).ok, d.id + ": " + CZ.fullText(d));
});

test("every accepted wording of every piece is accepted, typed whole", () => {
  for (const d of DATA.DEFS) {
    const segs = CZ.pieceSegs(d);
    segs.forEach((si) => {
      for (const alt of d.segs[si].alts.filter(a => !a.startsWith("?"))) {
        const text = d.segs.map((s, i) => i === si ? alt : s.text).join("");
        assert.ok(GR.gradeFull(d, text).ok, d.id + ": " + text);
      }
    });
  }
});

test("every piece is accepted in its own blank, in every wording", () => {
  for (const d of DATA.DEFS) {
    const body = CZ.bodyPieces(d), segs = CZ.pieceSegs(d);
    const r = GR.gradeBlanks(d, body, body.map(k => d.segs[segs[k]].text));
    assert.ok(r.ok, d.id + " " + JSON.stringify(r.each));
    for (const k of body) for (const alt of d.segs[segs[k]].alts)
      assert.ok(GR.accepts(d, k, alt.replace(/^\?/, "")), d.id + ": " + alt);
  }
});

test("a missing piece fails, and is the one reported", () => {
  for (const d of DATA.DEFS) {
    const segs = CZ.pieceSegs(d);
    segs.forEach((si, k) => {
      const text = d.segs.map((s, i) => i === si ? "" : s.text).join("");
      const r = GR.gradeFull(d, text);
      assert.ok(!r.ok, d.id + " without piece " + k + ": " + text);
    });
  }
});

test("symbols and words are the same answer", () => {
  assert.ok(full("4.1", "An integer n is even if n = 2a for some a in Z"));
  assert.ok(full("4.1", "integer n is even if there exists an integer a such that n=2a"));
  assert.ok(full("4.4", "a divides b if b = ac for some integer c"));
  assert.ok(full("4.4", "a | b if b = a*c for some c in Z"));
  assert.ok(full("1.5c", "A - B = {x : x in A and x not in B}"));
  assert.ok(full("11.2b", "R is symmetric if for all x, y in A, xRy => yRx"));
  assert.ok(full("12.4b", "f is surjective if for every b in B there exists a in A such that f(a) = b"));
  assert.ok(full("12.7", "the relation from B to A defined as R^-1 = {(y,x) : (x,y) in R}"));
  assert.ok(full("11.6", "Z_n = {[0], [1], [2], ..., [n-1]}"));
  assert.ok(full("11.5", "a set of nonempty subsets of A such that their union equals A and any two different subsets are disjoint"));
});

test("variables may be renamed, consistently", () => {
  assert.ok(full("4.1", "An integer m is even if m = 2k for some integer k"));
  assert.ok(full("12.4a", "f is injective if for all x, y in A, f(x) = f(y) implies x = y"));
  assert.ok(full("11.2c", "R is transitive if whenever aRb and bRc then also aRc"));
  assert.ok(!full("4.1", "An integer n is even if n = 2a for some integer b"), "a and b are different letters");
  assert.ok(!full("4.1", "An integer n is even if n = 2n for some integer n"), "one letter for two variables");
  assert.ok(!full("11.2c", "R is transitive if whenever xRy and yRz then also xRy"));
});

test("a letter that is on screen keeps its name in a blank", () => {
  const d = by("4.1"), body = CZ.bodyPieces(d);
  assert.ok(GR.gradeBlanks(d, body, ["n = 2k", "for some integer k"]).ok);
  assert.ok(!GR.gradeBlanks(d, body, ["m = 2k", "for some integer k"]).ok);
  assert.deepEqual(GR.gradeBlanks(d, body, ["n = 2k", "for some integer j"]).each, [true, false]);
  assert.ok(!GR.gradeBlanks(d, body, ["n = 2n", "for some integer n"]).ok);
});

test("the mathematics has to be right", () => {
  assert.ok(!full("4.1", "An integer n is even if n = 2a for every integer a"));
  assert.ok(!full("4.1", "An integer n is even if n = 2a + 1 for some integer a"));
  assert.ok(!full("4.1", "An integer n is not even if n = 2a for some integer a"));
  assert.ok(!full("4.5a", "n in N is prime if it has two positive divisors, 1 and n"));
  assert.ok(!full("4.5a", "n in N is prime if it has exactly two divisors, 1 and n"));
  assert.ok(!full("12.4b", "f is surjective if there is an a in A for every b in B with f(a) = b"), "quantifier order");
  assert.ok(!full("12.4a", "for all a, a' in A, a = a' implies f(a) = f(a')"));
  assert.ok(!full("1.5a", "A ∪ B = {x : x in A and x in B}"));
  assert.ok(!full("6.1b", "x is irrational if it is not rational, that is if x ≠ a/b for some a, b in Z"));
});

test("free pieces may move, the others may not", () => {
  assert.ok(full("4.1", "An integer n is even if, for some integer a, n = 2a"));
  assert.ok(full("11.3", "it is transitive, symmetric and reflexive"));
  assert.ok(!full("11.2c", "R is transitive if whenever xRz then also xRy and yRz"));
});

test("what is wrong is reported", () => {
  const d = by("4.5b");
  const a = GR.gradeFull(d, "n in N is composite if it has more than two positive prime divisors");
  assert.equal(a.ok, false);
  assert.deepEqual(a.pieces, [true, true, false]);
  const b = GR.gradeFull(d, "n in N is composite if it has exactly more than two positive divisors");
  assert.equal(b.ok, false);
  assert.deepEqual(b.extra, ["exactly"]);
});
