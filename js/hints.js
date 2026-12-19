"use strict";
/* Finds the next logical move and explains it in plain words. */
function wrongCells(g) { return g.cells.map((v, i) => v && v !== g.solution[i] ? i : -1).filter(i => i >= 0); }
function findHint(cells) {
  for (let i = 0; i < 81; i++) {                                  // only one digit fits this cell
    if (cells[i]) continue;
    const m = candMask(cells, i);
    if (POP[m] === 1) {
      const v = maskDigits(m)[0];
      return {type: "naked", cell: i, value: v, text: `Look at ${cellName(i)}. Every other digit already appears in its row, column or box, so it can only be ${v}.`};
    }
  }
  for (const u of UNITS) {                                        // only one cell in a row, column or box can take this digit
    for (let d = 1; d <= 9; d++) {
      if (u.cells.some(i => cells[i] === d)) continue;
      const spots = u.cells.filter(i => !cells[i] && (candMask(cells, i) & (1 << (d - 1))));
      if (spots.length === 1) return {type: "hidden", cell: spots[0], value: d, text: `In ${u.kind} ${u.n}, the digit ${d} has only one place left to go: ${cellName(spots[0])}.`};
    }
  }
  return null;
}
