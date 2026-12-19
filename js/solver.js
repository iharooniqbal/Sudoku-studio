"use strict";
/* Backtracking solver. It always fills the cell with the fewest possibilities first, so it is fast. */
function initMasks(g) {
  const rows = Array(9).fill(0), cols = Array(9).fill(0), boxes = Array(9).fill(0);
  for (let i = 0; i < 81; i++) {
    const v = g[i]; if (!v) continue;
    const b = 1 << (v - 1), r = rowOf(i), c = colOf(i), x = boxOf(i);
    if ((rows[r] | cols[c] | boxes[x]) & b) return null;       // the same digit twice: no solution
    rows[r] |= b; cols[c] |= b; boxes[x] |= b;
  }
  return {rows, cols, boxes};
}
function search(g, m, limit, st, order) {
  let best = -1, bm = 0, bc = 10;
  for (let i = 0; i < 81; i++) {
    if (g[i]) continue;
    const cm = ALL & ~(m.rows[rowOf(i)] | m.cols[colOf(i)] | m.boxes[boxOf(i)]), n = POP[cm];
    if (n === 0) return;
    if (n < bc) { bc = n; best = i; bm = cm; if (n === 1) break; }
  }
  if (best < 0) { st.count++; if (!st.first) st.first = g.slice(); return; }
  const r = rowOf(best), c = colOf(best), x = boxOf(best);
  let ds = maskDigits(bm); if (order) ds = order(ds);
  for (const d of ds) {
    const b = 1 << (d - 1);
    g[best] = d; m.rows[r] |= b; m.cols[c] |= b; m.boxes[x] |= b;
    search(g, m, limit, st, order);
    g[best] = 0; m.rows[r] &= ~b; m.cols[c] &= ~b; m.boxes[x] &= ~b;
    if (st.count >= limit) return;
  }
}
function solveInfo(cells, limit = 2, order = null) {
  const g = cells.slice(), m = initMasks(g);
  if (!m) return {count: 0, first: null};
  const st = {count: 0, first: null};
  search(g, m, limit, st, order);
  return st;
}
const solve = cells => solveInfo(cells, 1).first;
const countSolutions = (cells, limit = 2) => solveInfo(cells, limit).count;
