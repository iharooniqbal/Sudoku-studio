"use strict";
/* Saves your settings, statistics and the game in progress in the browser. */
const KEY = "sudoku:v1";
let memory = null;
const blank = () => ({stats: blankStats(), streak: {current: 0, best: 0, last: null}, daily: {}, game: null,
  settings: {check: "conflicts", autoClear: true, highlight: true}});
function load() {
  try { const t = localStorage.getItem(KEY); if (t) { const s = JSON.parse(t), b = blank(); return {...b, ...s, stats: {...b.stats, ...s.stats}, settings: {...b.settings, ...s.settings}}; } } catch (e) { /* ignore */ }
  return memory || blank();
}
function save(s) { memory = s; try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
const exportJSON = s => JSON.stringify(s, null, 2);
function importJSON(text) {
  const s = JSON.parse(text);
  if (!s || typeof s.stats !== "object" || !s.streak) throw new Error("This file is not a Sudoku Studio backup.");
  const b = blank();
  return {...b, ...s, stats: {...b.stats, ...s.stats}, settings: {...b.settings, ...s.settings}};
}
