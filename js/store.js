"use strict";
/* ===========================================================================
   What the browser remembers: colour-vision mode, theme, text size, level, which
   definitions are switched off, edited cuts, and your own definitions.
   =========================================================================== */
const Store = (function () {
  const KEY = "deflab-v1";
  let s = {cvd: null, theme: null, scale: 1, level: 0, off: {}, edits: {}, mine: []};
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (raw && typeof raw === "object") s = Object.assign(s, raw);
  } catch (e) { /* private mode: keep defaults */ }
  s.mine = (s.mine || []).filter(CZ.valid);
  for (const id of Object.keys(s.edits || {})) if (!CZ.valid(s.edits[id])) delete s.edits[id];

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* ignore */ } };

  /* built-ins (with your cuts) followed by your own */
  const all = () => DATA.DEFS.map(d => s.edits[d.id] || d).concat(s.mine);
  const active = () => all().filter(d => !s.off[d.id]);
  const builtin = (id) => DATA.DEFS.some(d => d.id === id);

  function put(def) {
    if (builtin(def.id)) s.edits[def.id] = def;
    else { const i = s.mine.findIndex(d => d.id === def.id); if (i < 0) s.mine.push(def); else s.mine[i] = def; }
    save();
  }
  function remove(id) {
    if (builtin(id)) delete s.edits[id]; else s.mine = s.mine.filter(d => d.id !== id);
    delete s.off[id];
    save();
  }
  function newId() { let n = 1; while (s.mine.some(d => d.id === "my" + n)) n++; return "my" + n; }

  /* -> number of definitions added */
  function importJSON(text) {
    const data = JSON.parse(text);
    const list = Array.isArray(data) ? data : (data.mine || []).concat(Object.values(data.edits || {}));
    let n = 0;
    for (const d of list) {
      if (!CZ.valid(d)) continue;
      const clean = {id: builtin(d.id) ? d.id : newId(), ch: builtin(d.id) ? d.ch : "mine",
        term: String(d.term).slice(0, 80), ref: builtin(d.id) ? d.ref : "",
        cut: d.cut, segs: d.segs.map(x => x.p
          ? Object.assign({p: true, text: String(x.text), alts: x.alts.map(String), free: !!x.free}, typeof x.core === "boolean" ? {core: x.core} : {})
          : {p: false, text: String(x.text)})};
      put(clean); n++;
    }
    return n;
  }
  const exportJSON = () => JSON.stringify({mine: s.mine, edits: s.edits}, null, 1);

  return {get: () => s, save, all, active, builtin, put, remove, newId, importJSON, exportJSON};
})();
