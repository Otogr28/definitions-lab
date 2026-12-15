import test from "node:test";
import assert from "node:assert/strict";
import CVD from "../js/cvd.js";

test("each mode: correct and missing stay apart for the people it is for", () => {
  for (const m of CVD.MODES) for (const th of ["light", "dark"]) {
    const p = CVD.PALETTE[m.id][th];
    const d = CVD.distance(p.ok, p.no, m.id);
    assert.ok(d >= 30, `${m.id} ${th}: ΔE ${d.toFixed(1)}`);
  }
});

test("the red-green modes also work for each other, and for monochrome by lightness", () => {
  for (const th of ["light", "dark"]) {
    for (const a of ["protan", "deutan"]) for (const b of ["protan", "deutan"])
      assert.ok(CVD.distance(CVD.PALETTE[a][th].ok, CVD.PALETTE[a][th].no, b) >= 30, a + " seen as " + b);
    const p = CVD.PALETTE.mono[th];
    assert.ok(CVD.contrast(p.ok, p.no) >= 3, "mono " + th);
  }
});

test("every colour is readable on the page: contrast at least 4.5", () => {
  for (const m of CVD.MODES) for (const th of ["light", "dark"]) for (const k of ["ok", "no"]) {
    const c = CVD.contrast(CVD.PALETTE[m.id][th][k], CVD.BG[th]);
    assert.ok(c >= 4.5, `${m.id} ${th} ${k}: ${c.toFixed(2)}`);
  }
});

test("the standard palette is the one that fails without a mode (the test has teeth)", () => {
  const p = CVD.PALETTE.standard.light;
  assert.ok(CVD.distance(p.ok, p.no, "deutan") < CVD.distance(p.ok, p.no, "standard") / 2);
});
