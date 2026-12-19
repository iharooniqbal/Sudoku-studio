"use strict";
/* One game in progress: cells, pencil notes, undo and redo. Every change saves a snapshot so undo is exact. */
function newGame(puzzle, solution, meta = {}) {
  return {given: puzzle.slice(), cells: puzzle.slice(), notes: Array(81).fill(0), solution, undo: [], redo: [], seconds: 0,
    mistakes: 0, hints: 0, difficulty: meta.difficulty || "custom", daily: meta.daily || null, done: false};
}
const snap = g => ({cells: g.cells.slice(), notes: g.notes.slice()});
function push(g) { g.undo.push(snap(g)); if (g.undo.length > 300) g.undo.shift(); g.redo = []; }
const locked = (g, i) => g.done || g.given[i] > 0;
function isSolved(g) { return g.cells.every((v, i) => v === g.solution[i]); }
function place(g, i, v, autoClear = true) {
  if (locked(g, i) || g.cells[i] === v) return false;
  push(g);
  g.cells[i] = v; g.notes[i] = 0;
  if (autoClear) PEERS[i].forEach(p => { g.notes[p] &= ~(1 << (v - 1)); });
  if (g.solution[i] !== v) g.mistakes++;
  if (isSolved(g)) g.done = true;
  return true;
}
function erase(g, i) {
  if (locked(g, i) || (!g.cells[i] && !g.notes[i])) return false;
  push(g); g.cells[i] = 0; g.notes[i] = 0; return true;
}
function toggleNote(g, i, v) {
  if (locked(g, i) || g.cells[i]) return false;
  push(g); g.notes[i] ^= 1 << (v - 1); return true;
}
function autoNotes(g) {
  push(g);
  g.cells.forEach((v, i) => { if (!v) g.notes[i] = candMask(g.cells, i); });
}
function undo(g) {
  const s = g.undo.pop(); if (!s || g.done) return false;
  g.redo.push(snap(g)); g.cells = s.cells; g.notes = s.notes; return true;
}
function redo(g) {
  const s = g.redo.pop(); if (!s || g.done) return false;
  g.undo.push(snap(g)); g.cells = s.cells; g.notes = s.notes;
  if (isSolved(g)) g.done = true; return true;
}
function remaining(g) {                                           // how many of each digit are still to place
  const left = Array(10).fill(9); left[0] = 0;
  g.cells.forEach(v => { if (v) left[v]--; });
  return left;
}
const progress = g => Math.round(g.cells.filter((v, i) => v && !g.given[i]).length / Math.max(1, g.given.filter(v => !v).length) * 100);
