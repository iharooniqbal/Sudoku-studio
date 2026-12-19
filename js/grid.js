"use strict";
/* The 9x9 grid: rows, columns, boxes, which cells see each other, and which digits are still possible. */
const ALL = 0x1FF;                                           // bits 0..8 stand for digits 1..9
const rowOf = i => Math.floor(i / 9), colOf = i => i % 9, boxOf = i => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);
const UNITS = [];
for (let r = 0; r < 9; r++) UNITS.push({kind: "row", n: r + 1, cells: Array.from({length: 9}, (_, c) => r * 9 + c)});
for (let c = 0; c < 9; c++) UNITS.push({kind: "column", n: c + 1, cells: Array.from({length: 9}, (_, r) => r * 9 + c)});
for (let b = 0; b < 9; b++) UNITS.push({kind: "box", n: b + 1, cells: Array.from({length: 81}, (_, i) => i).filter(i => boxOf(i) === b)});
const PEERS = Array.from({length: 81}, (_, i) => {
  const s = new Set();
  UNITS.forEach(u => { if (u.cells.includes(i)) u.cells.forEach(c => { if (c !== i) s.add(c); }); });
  return [...s];
});
const POP = Array.from({length: 512}, (_, m) => { let c = 0; for (; m; m >>= 1) c += m & 1; return c; });
function candMask(cells, i) {
  let used = 0;
  for (const p of PEERS[i]) if (cells[p]) used |= 1 << (cells[p] - 1);
  return ALL & ~used;
}
const maskDigits = m => { const out = []; for (let d = 1; d <= 9; d++) if (m & (1 << (d - 1))) out.push(d); return out; };
function conflicts(cells) {
  const bad = new Set();
  for (let i = 0; i < 81; i++) {
    const v = cells[i]; if (!v) continue;
    for (const p of PEERS[i]) if (cells[p] === v) { bad.add(i); break; }
  }
  return bad;
}
const cellName = i => `row ${rowOf(i) + 1}, column ${colOf(i) + 1}`;
function parseGrid(text) {                                    // "53..7...." style, digits 1-9, 0 or . for empty
  const s = text.replace(/[\s|+\-_]/g, "");
  if (s.length !== 81 || /[^0-9.]/.test(s)) return null;
  return [...s].map(c => c === "." ? 0 : +c);
}
const gridString = cells => cells.map(v => v || ".").join("");
