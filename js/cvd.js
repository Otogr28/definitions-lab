"use strict";
/* ===========================================================================
   Colour-vision modes. Pure logic: the palettes, and the simulation the
   tests use to check that "correct" and "missing" stay apart for the people
   each mode is meant for.

   Simulation: Machado, Oliveira & Fernandes (2009), severity 1.0, applied
   in linear RGB. Monochrome is luminance only.
   =========================================================================== */
(function (root) {

const MODES = [
  {id: "standard", name: "Standard", note: "red · green"},
  {id: "protan", name: "Protanopia", note: "red-weak"},
  {id: "deutan", name: "Deuteranopia", note: "green-weak"},
  {id: "tritan", name: "Tritanopia", note: "blue-weak"},
  {id: "mono", name: "Monochrome", note: "no colour"},
];

/* ok / no: text, icons and borders on the page background. */
const PALETTE = {
  standard: {light: {ok: "#1c7c3c", no: "#c62828"}, dark: {ok: "#4fd07a", no: "#ff7a72"}},
  protan:   {light: {ok: "#0067a3", no: "#a84a00"}, dark: {ok: "#62b8f0", no: "#f2a83a"}},
  deutan:   {light: {ok: "#0067a3", no: "#a84a00"}, dark: {ok: "#62b8f0", no: "#f2a83a"}},
  tritan:   {light: {ok: "#00776b", no: "#c62839"}, dark: {ok: "#3fd0c0", no: "#ff7a80"}},
  mono:     {light: {ok: "#111111", no: "#6e6e6e"}, dark: {ok: "#ffffff", no: "#8a8a8a"}},
};
const BG = {light: "#ffffff", dark: "#111111"};

const M = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
};

const hex2rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
const clamp = (x) => Math.min(1, Math.max(0, x));

/* hex -> linear RGB as seen in `mode` */
function simulate(hex, mode) {
  const l = hex2rgb(hex).map(lin);
  if (mode === "standard") return l;
  if (mode === "mono") { const y = luminance(hex); return [y, y, y]; }
  return M[mode].map(row => clamp(row[0] * l[0] + row[1] * l[1] + row[2] * l[2]));
}
function luminance(hex) {
  const [r, g, b] = hex2rgb(hex).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/* WCAG contrast ratio */
function contrast(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function lab([r, g, b]) {
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
/* CIE76 distance between two colours as seen in `mode` */
function distance(a, b, mode) {
  const p = lab(simulate(a, mode)), q = lab(simulate(b, mode));
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

const CVD = {MODES, PALETTE, BG, simulate, luminance, contrast, distance};
if (typeof module !== "undefined" && module.exports) module.exports = CVD;
else root.CVD = CVD;
})(typeof window !== "undefined" ? window : globalThis);
