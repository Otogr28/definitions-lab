"use strict";
/* ===========================================================================
   The five views: colour vision, home, practice, definitions, edit.
   =========================================================================== */

const VIEWS = ["start", "home", "practice", "read", "defs", "edit"];
const LEVELS = ["Easy", "Medium", "Hard", "Extreme"];
const S = Store.get();
let session = null;          /* the practice run */
let editing = null;          /* the definition being edited */

const say = (t) => { $("live").textContent = ""; setTimeout(() => { $("live").textContent = t; }, 30); };
const chapterOf = (d) => DATA.CHAPTERS.find(c => c.ch === d.ch);

/* ----------------------------------------------------------- appearance */
function applyLook() {
  const root = document.documentElement;
  if (S.theme) root.setAttribute("data-theme", S.theme); else root.removeAttribute("data-theme");
  /* before a mode is picked: black and white, readable by everyone */
  const mode = S.cvd || "mono";
  root.toggleAttribute("data-first", !S.cvd);
  root.setAttribute("data-cvd", mode);
  const p = CVD.PALETTE[mode][isDark() ? "dark" : "light"];
  root.style.setProperty("--ok", p.ok);
  root.style.setProperty("--no", p.no);
  root.style.setProperty("--scale", String(S.scale || 1));
}

function show(view) {
  if (!S.cvd) view = "start";
  for (const v of VIEWS) $("v-" + v).classList.toggle("hidden", v !== view);
  $("tab-home").toggleAttribute("aria-current", false);
  $("tab-defs").toggleAttribute("aria-current", false);
  $("tab-read").toggleAttribute("aria-current", false);
  if (view === "read") $("tab-read").setAttribute("aria-current", "page");
  if (view === "home" || view === "practice") $("tab-home").setAttribute("aria-current", "page");
  if (view === "defs" || view === "edit") $("tab-defs").setAttribute("aria-current", "page");
  ({start: drawStart, home: drawHome, practice: drawCard, read: drawRead, defs: drawDefs, edit: drawEdit})[view]();
  window.scrollTo({top: 0, behavior: "auto"});
}

const mark = (ok, word) => h("span", {class: "mark" + (ok ? "" : " no")},
  h("span", {"aria-hidden": "true"}, ok ? "✓" : "✗"), word);

/* ======================================================== colour vision */
function drawStart() {
  const th = isDark() ? "dark" : "light";
  $("v-start").replaceChildren(
    h("header", {class: "hero"},
      h("h1", null, "Colour vision"),
      h("p", {class: "lede"}, "Pick the one you can read best."),
      h("label", {class: "scale wide"}, h("span", {"aria-hidden": "true"}, "A"),
        h("input", {type: "range", min: "0.8", max: "1.7", step: "0.05", value: String(S.scale || 1), "aria-label": "text size",
          oninput: (e) => { S.scale = Number(e.target.value); $("scale").value = e.target.value; Store.save(); applyLook(); }}),
        h("span", {class: "big", "aria-hidden": "true"}, "A"))),
    h("div", {class: "cvds"}, CVD.MODES.map(m => {
      const p = CVD.PALETTE[m.id][th];
      return h("button", {class: "cvd", type: "button", "data-mode": m.id,
        "aria-pressed": String(S.cvd === m.id), style: `--ok:${p.ok};--no:${p.no}`,
        onclick: () => { S.cvd = m.id; Store.save(); applyLook(); show("home"); }},
        h("span", {class: "name"}, m.name),
        h("span", {class: "note"}, m.note),
        h("span", {class: "pair"}, mark(true, "Correct"), mark(false, "Missing")));
    })));
}

/* ================================================================= home */
function drawHome() {
  const all = Store.all(), on = Store.active();
  const groups = DATA.CHAPTERS.map(c => ({key: c.ch, kick: "Chapter " + c.ch, title: c.title}));
  if (S.mine.length) groups.push({key: "mine", kick: "Yours", title: "My definitions"});
  const start = h("button", {class: "btn primary big", type: "button", disabled: on.length === 0,
    onclick: startSession}, "Start");
  $("v-home").replaceChildren(
    h("header", {class: "hero"},
      h("p", {class: "kicker"}, "MAT 231"),
      h("h1", null, "Definitions"),
      h("p", {class: "lede"}, "Pick chapters or single definitions, and a level.")),
    h("div", {class: "setup"},
      h("div", {class: "seg", role: "group", "aria-label": "level"}, LEVELS.map((name, i) =>
        h("button", {type: "button", "aria-pressed": String(S.level === i),
          onclick: () => { S.level = i; Store.save(); drawHome(); }}, name))),
      h("div", {class: "bar center"}, start, h("span", {class: "count"}, on.length + " / " + all.length)),
      h("div", {class: "bar center"},
        h("button", {class: "btn small", type: "button", onclick: () => { S.off = {}; Store.save(); drawHome(); }}, "All"),
        h("button", {class: "btn small", type: "button", onclick: () => { for (const d of all) S.off[d.id] = 1; Store.save(); drawHome(); }}, "None"))),
    h("div", {class: "cards"}, groups.map(g => {
      const mine = all.filter(d => d.ch === g.key), n = mine.filter(d => !S.off[d.id]).length;
      return h("button", {class: "card", type: "button", "aria-pressed": String(n > 0),
        onclick: () => { for (const d of mine) { if (n > 0) S.off[d.id] = 1; else delete S.off[d.id]; } Store.save(); drawHome(); }},
        h("span", {class: "tick", "aria-hidden": "true"}, "✓"),
        h("span", {class: "secs"}, g.kick),
        h("h3", null, g.title),
        h("p", null, n + " / " + mine.length));
    })),
    h("div", {class: "picks"}, groups.map(g => {
      const list = all.filter(d => d.ch === g.key);
      return list.length ? h("div", {class: "pickgroup", role: "group", "aria-label": g.title},
        h("h3", {class: "sec"}, (g.key === "mine" ? "" : g.key + " · ") + g.title),
        h("div", {class: "chips"}, list.map(d => {
          const sel = !S.off[d.id];
          return h("button", {class: "chip", type: "button", "aria-pressed": String(sel),
            onclick: () => { if (sel) S.off[d.id] = 1; else delete S.off[d.id]; Store.save(); drawHome(); }},
            h("span", {class: "ck", "aria-hidden": "true"}, "✓"), d.term);
        }))) : null;
    })));
}

/* ============================================================= practice */
function startSession() {
  const r = rng(newSeed());
  const ids = CZ.shuffle(r, Store.active().map(d => d.id));
  session = {r, queue: ids, total: ids.length, done: 0, missed: new Set(), cur: null};
  show("practice");
}

function drawCard() {
  const host = $("v-practice");
  if (!session) { show("home"); return; }
  if (!session.queue.length) {
    host.replaceChildren(
      h("header", {class: "hero"},
        h("h1", null, "Done"),
        h("p", {class: "lede"}, `${session.total - session.missed.size} / ${session.total} first try`)),
      h("div", {class: "bar center", style: "margin-top:24px"},
        h("button", {class: "btn primary big", type: "button", onclick: startSession}, "Again"),
        h("button", {class: "btn big", type: "button", onclick: () => show("home")}, "Home")));
    return;
  }
  const def = Store.all().find(d => d.id === session.queue[0]);
  if (!def) { session.queue.shift(); session.total--; drawCard(); return; }
  const ex = CZ.exercise(def, S.level, Store.all(), session.r);
  const segs = CZ.pieceSegs(def);
  const fill = ex.blanks.map(() => "");        /* tiles: chosen text per blank */
  let active = 0, checked = false, lastInput = null;

  const sentence = h("div", {class: "sentence"});
  const tiles = h("div", {class: "tiles"});
  const result = h("div");
  const go = h("button", {class: "btn primary big", type: "button", onclick: () => (checked ? next() : check())}, "Check");
  const inputs = [];

  function paint() {
    sentence.replaceChildren();
    if (ex.level === 3) return;
    def.segs.forEach((s, i) => {
      const j = ex.blanks.findIndex(k => segs[k] === i);
      if (j < 0) { sentence.append(s.p ? h("span", null, rich(s.text)) : rich(s.text)); return; }
      if (ex.tiles) {
        sentence.append(h("button", {class: "blank" + (fill[j] ? " filled" : "") + (j === active && !fill[j] ? " active" : ""),
          type: "button", "aria-label": fill[j] ? "blank: " + fill[j] : "empty blank",
          onclick: () => { if (checked) return; fill[j] = ""; active = j; paint(); }}, fill[j] || " "));
      } else {
        if (!inputs[j]) {
          inputs[j] = h("input", {class: "blank", type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false",
            "aria-label": "blank " + (j + 1), size: String(Math.max(8, Math.min(34, s.text.length + 3))),
            onfocus: (e) => { lastInput = e.target; },
            onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); checked ? next() : check(); } }});
        }
        sentence.append(inputs[j]);
      }
    });
    if (ex.tiles) {
      const used = fill.slice();
      tiles.replaceChildren(...ex.tiles.map(t => {
        const k = used.indexOf(t), gone = k >= 0;
        if (gone) used[k] = null;
        return h("button", {class: "tile", type: "button", disabled: gone || checked, onclick: () => {
          let j = fill[active] ? fill.indexOf("") : active;
          if (j < 0) return;
          fill[j] = t;
          const nx = fill.indexOf("");
          active = nx < 0 ? j : nx;
          paint();
        }}, t);
      }));
      go.disabled = !checked && fill.includes("");
    }
  }

  const area = ex.level === 3
    ? h("textarea", {"aria-label": "the definition", autocapitalize: "off", spellcheck: "false", rows: "4",
        onfocus: (e) => { lastInput = e.target; },
        onkeydown: (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); checked ? next() : check(); } }})
    : null;

  function model() {
    return h("div", {class: "model"}, def.segs.map(s => s.p ? h("span", {class: "pc"}, rich(s.text)) : rich(s.text)));
  }
  function verdict(ok, lines) {
    result.replaceChildren(h("div", {class: "res" + (ok ? "" : " no no-bg")},
      h("div", {class: "head"}, h("span", {class: "ic", "aria-hidden": "true"}, ok ? "✓" : "✗"), ok ? "Correct" : "Not yet"),
      lines && lines.length ? h("ul", null, lines) : null,
      ok && ex.level !== 3 ? null : model()));
    say(ok ? "Correct" : "Not yet");
  }
  const line = (ok, text) => h("li", {class: ok ? "ok" : "no"},
    h("span", {class: "ic", "aria-hidden": "true"}, ok ? "✓" : "✗"),
    h("span", {class: "sr"}, ok ? "correct: " : "missing: "), h("span", null, text));

  function check() {
    let ok;
    if (ex.level === 3) {
      const r = GR.gradeFull(def, area.value);
      ok = r.ok;
      const lines = segs.map((si, k) => line(r.pieces[k], rich(def.segs[si].text)));
      if (r.extra.length) lines.push(line(false, "Extra: " + r.extra.join(" ")));
      if (r.order) lines.push(line(false, "Order or letters"));
      area.readOnly = true;
      verdict(ok, lines);
    } else {
      const texts = ex.tiles ? fill : inputs.map(x => x.value);
      const r = GR.gradeBlanks(def, ex.blanks, texts);
      ok = r.ok;
      [...sentence.querySelectorAll(".blank")].forEach((el, j) => {
        el.classList.remove("active", "filled");
        el.classList.add(r.each[j] ? "ok" : "no");
        if (!r.each[j]) el.classList.add("no-bg");
        if (ex.tiles) el.prepend(h("span", {class: "ic", "aria-hidden": "true"}, r.each[j] ? "✓" : "✗"));
        else { el.readOnly = true; el.value = (r.each[j] ? "✓ " : "✗ ") + el.value; }
        el.setAttribute("aria-label", (r.each[j] ? "correct: " : "missing: ") + texts[j]);
      });
      verdict(ok);
    }
    checked = true;
    session.queue.shift();
    if (ok) session.done++;
    else { session.missed.add(def.id); session.queue.splice(Math.min(3, session.queue.length), 0, def.id); }
    go.textContent = "Next";
    go.disabled = false;
    if (ex.tiles) tiles.querySelectorAll("button").forEach(b => { b.disabled = true; });
    counter.textContent = session.done + " / " + session.total;
    go.focus();
  }
  function next() { drawCard(); }

  const counter = h("span", {class: "count"}, session.done + " / " + session.total);
  const ch = chapterOf(def);
  host.replaceChildren(
    h("div", {class: "ptop"},
      h("span", {class: "kicker"}, LEVELS[S.level]), counter),
    h("div", {class: "panel pad"},
      h("p", {class: "kicker"}, [ch ? "Chapter " + ch.ch : "Yours", def.ref].filter(Boolean).join(" · ")),
      h("h2", {class: "term"}, def.term),
      ex.level === 3 ? area : sentence,
      ex.tiles ? tiles : symbolKeys(() => lastInput || area || inputs[0]),
      result,
      h("div", {class: "bar pbar"}, go)));
  paint();
  const first = area || inputs.find(Boolean);
  if (first) first.focus();
}

/* ================================================================= read */
function drawRead() {
  const all = Store.all();
  const groups = DATA.CHAPTERS.map(c => ({key: c.ch, title: c.ch + " · " + c.title}));
  groups.push({key: "mine", title: "My definitions"});
  $("v-read").replaceChildren(
    h("h2", {class: "title"}, "Definitions"),
    ...groups.map(g => {
      const list = all.filter(d => d.ch === g.key);
      return list.length ? [h("h3", {class: "sec"}, g.title), list.map(d =>
        h("article", {class: "entry"},
          h("div", {class: "et"}, h("span", null, d.term), d.ref ? h("span", {class: "er"}, d.ref) : null),
          h("p", null, d.segs.map(s => rich(s.text)))))] : [];
    }).flat(Infinity));
}

/* ========================================================== definitions */
function defLine(def) {
  const out = [];
  def.segs.forEach((s, i) => {
    if (i === def.cut) out.push(h("span", {class: "cutmark", title: "start ends here", "aria-label": "cut"}, "✂"));
    out.push(s.p ? h("span", {class: "pc"}, rich(s.text)) : rich(s.text));
  });
  return out;
}

function drawDefs() {
  const all = Store.all();
  const groups = DATA.CHAPTERS.map(c => ({key: c.ch, title: c.ch + " · " + c.title}));
  groups.push({key: "mine", title: "My definitions"});
  const box = h("textarea", {class: "hidden", "aria-label": "definitions as text", spellcheck: "false"});
  const note = h("span", {class: "count"});
  const row = (d) => {
    const on = !S.off[d.id], edited = Store.builtin(d.id) && !!S.edits[d.id];
    return h("div", {class: "row" + (on ? "" : " off")},
      h("button", {class: "sw", type: "button", role: "switch", "aria-checked": String(on), "aria-label": d.term,
        onclick: () => { if (on) S.off[d.id] = 1; else delete S.off[d.id]; Store.save(); drawDefs(); }}, on ? "On" : "Off"),
      h("div", null, h("div", {class: "t"}, d.term), h("div", {class: "d"}, defLine(d))),
      h("div", {class: "acts"},
        h("button", {class: "btn small", type: "button", onclick: () => { editing = {def: JSON.parse(JSON.stringify(d)), isNew: false}; show("edit"); }}, "Cut"),
        edited ? h("button", {class: "btn small", type: "button", onclick: () => { Store.remove(d.id); drawDefs(); }}, "Reset") : null,
        !Store.builtin(d.id) ? h("button", {class: "btn small", type: "button",
          onclick: () => { if (confirm("Delete “" + d.term + "”?")) { Store.remove(d.id); drawDefs(); } }}, "Delete") : null));
  };
  $("v-defs").replaceChildren(
    h("h2", {class: "title"}, "Definitions"),
    h("p", {class: "sub"}, "Switch off, cut, or add your own."),
    h("div", {class: "bar"},
      h("button", {class: "btn primary", type: "button", onclick: () => {
        editing = {def: {id: Store.newId(), ch: "mine", term: "", ref: "", segs: [], cut: 0}, isNew: true}; show("edit"); }}, "New"),
      h("button", {class: "btn", type: "button", onclick: () => {
        box.classList.remove("hidden"); box.value = Store.exportJSON(); box.select();
        if (navigator.clipboard) navigator.clipboard.writeText(box.value).then(() => { note.textContent = "Copied"; }, () => {});
      }}, "Export"),
      h("button", {class: "btn", type: "button", onclick: () => {
        if (box.classList.contains("hidden") || !box.value.trim()) { box.classList.remove("hidden"); box.value = ""; box.placeholder = "Paste, then Import"; box.focus(); return; }
        try { const n = Store.importJSON(box.value); drawDefs(); say(n + " added"); }
        catch (e) { note.textContent = "Not valid"; }
      }}, "Import"), note),
    box,
    ...groups.map(g => {
      const list = all.filter(d => d.ch === g.key);
      return list.length ? [h("h3", {class: "sec"}, g.title), list.map(row)] : [];
    }).flat(Infinity));
}

/* ================================================================= edit */
function drawEdit() {
  if (!editing) { show("defs"); return; }
  const host = $("v-edit");
  let def = editing.def, mode = "cut";
  let {words, cut} = CZ.toWords(def);
  const term = h("input", {type: "text", id: "e-term", value: def.term, maxlength: "80", autocomplete: "off"});
  const text = h("textarea", {id: "e-text", spellcheck: "false"});
  text.value = CZ.fullText(def);
  const wordsBox = h("div", {class: "words"}), piecesBox = h("div"), note = h("span", {class: "count"});
  const modeSeg = h("div", {class: "seg", role: "group", "aria-label": "what a tap does"});

  const rebuild = () => { def = CZ.fromWords(def, words, cut); ({words, cut} = CZ.toWords(def)); };

  function paint() {
    modeSeg.replaceChildren(
      h("button", {type: "button", "aria-pressed": String(mode === "cut"), onclick: () => { mode = "cut"; paint(); }}, "✂ Start"),
      h("button", {type: "button", "aria-pressed": String(mode === "blank"), onclick: () => { mode = "blank"; paint(); }}, "▢ Blanks"));
    wordsBox.replaceChildren();
    words.forEach((w, i) => {
      if (i === cut) wordsBox.append(h("span", {class: "scissor", "aria-label": "cut"}, "✂"));
      wordsBox.append(h("button", {type: "button",
        class: (i < cut ? "start " : "") + (w.blank ? "blankw " : "") + (w.tight ? "tight" : ""),
        "aria-pressed": mode === "blank" ? String(w.blank) : null,
        onclick: () => {
          if (mode === "cut") {
            const to = i + 1 === cut ? i : i + 1;
            /* words the cut moves over stop being blanks */
            for (let k = cut; k < to; k++) { words[k].blank = false; words[k].src = -1; }
            cut = to;
          } else { w.blank = !w.blank; w.src = -2 - i; }
          rebuild(); paint();
        }}, w.w));
    });
    if (cut === words.length && words.length) wordsBox.append(h("span", {class: "scissor", "aria-label": "cut"}, "✂"));
    const pcs = def.segs.filter(s => s.p);
    piecesBox.replaceChildren(...pcs.map(s => h("div", {class: "piece"},
      h("b", null, s.text),
      h("input", {type: "text", value: s.alts.join(" ;; "), placeholder: "also accept ;; …", "aria-label": "also accept, for " + s.text,
        autocomplete: "off", spellcheck: "false",
        oninput: (e) => { s.alts = e.target.value.split(";;").map(x => x.trim()).filter(Boolean); }}),
      h("label", {class: "check"}, h("input", {type: "checkbox", checked: s.free,
        onchange: (e) => { s.free = e.target.checked; }}), "Any position"),
      h("label", {class: "check"}, h("input", {type: "checkbox", checked: CZ.isCore(s),
        onchange: (e) => { s.core = e.target.checked; }}), "Always blank"))));
  }

  let typed = text.value;
  text.addEventListener("change", () => {
    if (text.value === typed) return;
    typed = text.value;
    def = CZ.fromText({id: def.id, ch: def.ch, term: def.term, ref: def.ref}, text.value);
    ({words, cut} = CZ.toWords(def));
    paint();
  });

  function saveDef() {
    text.dispatchEvent(new Event("change"));
    def.term = term.value.trim();
    if (!def.term) { note.textContent = "Add a term"; term.focus(); return; }
    if (!CZ.valid(def) || !CZ.bodyPieces(def).length) { note.textContent = "Mark a blank after ✂"; return; }
    Store.put(def);
    editing = null;
    show("defs");
  }

  host.replaceChildren(
    h("h2", {class: "title"}, editing.isNew ? "New definition" : "Cut"),
    h("p", {class: "sub"}, "Tap a word: ✂ ends the start, ▢ makes a blank."),
    h("div", {class: "panel pad"},
      h("label", {class: "f", for: "e-term"}, "Term"), term,
      h("label", {class: "f", for: "e-text"}, "Definition"), text,
      symbolKeys(() => text)),
    h("div", {class: "panel pad"}, modeSeg, wordsBox),
    h("div", {class: "panel pad"}, h("label", {class: "f"}, "Blanks"), piecesBox),
    h("div", {class: "bar", style: "margin-top:18px"},
      h("button", {class: "btn primary big", type: "button", onclick: saveDef}, "Save"),
      h("button", {class: "btn big", type: "button", onclick: () => { editing = null; show("defs"); }}, "Cancel"), note));
  paint();
  if (editing.isNew) term.focus();
}

/* ================================================================= boot */
function boot() {
  applyLook();
  $("themebtn").onclick = () => {
    S.theme = isDark() ? "light" : "dark"; Store.save(); applyLook();
    if (!$("v-start").classList.contains("hidden")) drawStart();
  };
  $("scale").value = String(S.scale || 1);
  $("scale").oninput = (e) => { S.scale = Number(e.target.value); Store.save(); applyLook(); };
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyLook);
  document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => {
    if (b.dataset.go === "start") { for (const v of VIEWS) $("v-" + v).classList.add("hidden"); $("v-start").classList.remove("hidden"); drawStart(); return; }
    show(b.dataset.go);
  }));
  show("home");
}
