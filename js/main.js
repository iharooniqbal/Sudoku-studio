"use strict";
/* Starts games, handles clicks and keys, runs the timer and saves progress. */
let S = load();
const ui = {g: null, sel: null, notes: false, hint: null, paused: false, msg: "", win: false, confirmRestart: false, confirmGiveUp: false};
const app = $("#app");
const route = () => location.hash.replace(/^#\/?/, "") || "game";
const persist = () => { if (!save(S) && !persist.warned) { persist.warned = true; toast("Your browser blocks saving. Download a backup before you leave."); } };
function persistGame() {
  const g = ui.g;
  S.game = g && !g.done ? {given: g.given, cells: g.cells, notes: g.notes, solution: g.solution, seconds: g.seconds, mistakes: g.mistakes, hints: g.hints, difficulty: g.difficulty, daily: g.daily} : null;
  persist();
}
function begin(p, meta, isRestart = false) {
  ui.g = newGame(p.puzzle, p.solution, meta);
  ui.sel = ui.g.cells.indexOf(0); if (ui.sel < 0) ui.sel = 0;
  Object.assign(ui, {hint: null, paused: false, msg: "", win: false, notes: false, confirmRestart: false, confirmGiveUp: false});
  if (!isRestart && S.stats[meta.difficulty]) recordStart(S, meta.difficulty);
  persistGame(); location.hash = "#/"; render();
}
function startLevel(level) {
  toast("Preparing a " + LEVELS[level].label + " puzzle…");
  setTimeout(() => begin(makePuzzle(mulberry32(Math.floor(Math.random() * 4294967296)), level), {difficulty: level}), 30);
}
function startDaily() {
  const day = dayNum();
  setTimeout(() => begin(makePuzzle(mulberry32(dailySeed(day)), "medium"), {difficulty: "medium", daily: dayKey(day)}), 30);
}
function say(text) { ui.msg = text; }
function afterMove() {
  const g = ui.g; ui.hint = null; ui.msg = "";
  if (g.done) {
    S.stats[g.difficulty] && recordWin(S, g.difficulty, g.seconds, dayNum());
    if (g.daily) S.daily[g.daily] = {time: g.seconds};
    ui.win = true;
  }
  persistGame(); render();
}
function digit(d) {
  const g = ui.g; if (!g || g.done || ui.paused || ui.sel === null) return;
  if (g.given[ui.sel]) return say("That number is part of the puzzle."), render();
  const changed = ui.notes ? toggleNote(g, ui.sel, d) : place(g, ui.sel, d, S.settings.autoClear);
  if (changed) afterMove();
}
function hint() {
  const g = ui.g; if (g.done || ui.paused) return;
  const w = wrongCells(g);
  if (w.length) { ui.sel = w[0]; ui.hint = null; say(`A number on the board is wrong. Check ${cellName(w[0])}.`); return render(); }
  if (ui.hint) { const h = ui.hint; place(g, h.cell, h.value, S.settings.autoClear); g.hints++; ui.sel = h.cell; return afterMove(); }
  const h = findHint(g.cells);
  if (!h) { say("No simple move found. Press Auto notes, then look for a digit that fits only one cell in a row, column or box."); return render(); }
  ui.hint = h; ui.sel = h.cell; say(h.text + " Press the button again to fill it in."); render();
}
function render() {
  const rt = route();
  document.querySelectorAll(".nav a").forEach(a => a.setAttribute("aria-current", String(a.dataset.r === rt)));
  app.innerHTML = rt === "stats" ? statsView(S) : gameView(S, ui);
  const f = app.querySelector("[autofocus]"); if (f) f.focus({preventScroll: true});
}
addEventListener("hashchange", render);
app.addEventListener("click", e => {
  const cell = e.target.closest(".cell");
  if (cell && !ui.paused) { ui.sel = +cell.dataset.i; ui.msg = ""; if (ui.hint && ui.hint.cell !== ui.sel) ui.hint = null; return render(); }
  const b = e.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act, g = ui.g;
  if (a !== "restart") ui.confirmRestart = false;
  if (a !== "giveup") ui.confirmGiveUp = false;
  if (a === "digit") digit(+b.dataset.v);
  else if (a === "erase") { if (g && ui.sel !== null && erase(g, ui.sel)) afterMove(); }
  else if (a === "undo") { if (undo(g)) { ui.hint = null; persistGame(); render(); } }
  else if (a === "redo") { if (redo(g)) { persistGame(); render(); } }
  else if (a === "notes") { ui.notes = !ui.notes; render(); }
  else if (a === "hint") hint();
  else if (a === "autonotes") { autoNotes(g); say("Notes filled in with every digit that could still fit."); persistGame(); render(); }
  else if (a === "pause") { ui.paused = !ui.paused; render(); }
  else if (a === "new") startLevel(b.dataset.v);
  else if (a === "daily") startDaily();
  else if (a === "closewin") { ui.win = false; render(); }
  else if (a === "restart") { if (ui.confirmRestart) begin({puzzle: g.given, solution: g.solution}, {difficulty: g.difficulty, daily: g.daily}, true); else { ui.confirmRestart = true; render(); } }
  else if (a === "giveup") { if (ui.confirmGiveUp) { g.cells = g.solution.slice(); g.notes.fill(0); g.done = true; ui.confirmGiveUp = false; say("Here is the solution. Start a new game when you are ready."); persistGame(); render(); } else { ui.confirmGiveUp = true; render(); } }
  else if (a === "backup") { download("sudoku-backup-" + dayKey(dayNum()) + ".json", exportJSON(S), "application/json"); toast("Backup downloaded"); }
});
app.addEventListener("submit", e => {
  e.preventDefault();
  const cells = parseGrid(e.target.elements.p.value);
  if (!cells) return say("Please paste exactly 81 characters: digits 1 to 9, and 0 or a dot for blanks."), render();
  const info = solveInfo(cells, 2);
  if (info.count === 0) return say("This puzzle has no solution. Check the digits you pasted."), render();
  if (info.count > 1) return say("This puzzle has more than one solution, so it is not a proper Sudoku."), render();
  begin({puzzle: cells, solution: info.first}, {difficulty: "custom"});
});
app.addEventListener("change", e => {
  const t = e.target, st = S.settings;
  if (t.id === "check") st.check = t.value; else if (t.id === "autoclear") st.autoClear = t.checked; else if (t.id === "highlight") st.highlight = t.checked;
  else if (t.id === "bk" && t.files[0]) {
    const fr = new FileReader();
    fr.onload = () => { try { S = importJSON(fr.result); persist(); render(); toast("Backup restored"); } catch (err) { toast(err.message || "Could not read that file."); } };
    fr.readAsText(t.files[0]); return;
  } else return;
  persist(); render();
});
document.addEventListener("keydown", e => {
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || route() !== "game" || !ui.g) return;
  const k = e.key, g = ui.g;
  if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === "z") { e.preventDefault(); if (undo(g)) { persistGame(); render(); } return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^[1-9]$/.test(k)) digit(+k);
  else if (k === "Backspace" || k === "Delete" || k === "0") { e.preventDefault(); if (ui.sel !== null && erase(g, ui.sel)) afterMove(); }
  else if (k.startsWith("Arrow")) {
    e.preventDefault(); let i = ui.sel ?? 0;
    if (k === "ArrowLeft" && colOf(i) > 0) i--; else if (k === "ArrowRight" && colOf(i) < 8) i++;
    else if (k === "ArrowUp" && rowOf(i) > 0) i -= 9; else if (k === "ArrowDown" && rowOf(i) < 8) i += 9;
    ui.sel = i; render();
  } else if (k.toLowerCase() === "n") { ui.notes = !ui.notes; render(); }
  else if (k.toLowerCase() === "h") hint();
  else if (k.toLowerCase() === "y") { if (redo(g)) { persistGame(); render(); } }
});
setInterval(() => {
  const g = ui.g;
  if (!g || g.done || ui.paused || document.hidden) return;
  g.seconds++; const t = $("#timer"); if (t) t.textContent = fmtTime(g.seconds);
  if (g.seconds % 10 === 0) persistGame();
}, 1000);
document.addEventListener("visibilitychange", () => { if (document.hidden && ui.g && !ui.g.done && !ui.paused) { ui.paused = true; persistGame(); if (route() === "game") render(); } });
try { const t = localStorage.getItem("sudoku:theme"); if (t) document.documentElement.dataset.theme = t; } catch (e) { /* ignore */ }
$("#tg").addEventListener("click", () => {
  const el = document.documentElement, dark = el.dataset.theme === "dark" || (!el.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches), n = dark ? "light" : "dark";
  el.dataset.theme = n; try { localStorage.setItem("sudoku:theme", n); } catch (e) { /* ignore */ }
});
/* start: continue the saved game, or begin an Easy puzzle */
if (S.game && S.game.cells && S.game.solution) {
  const sg = S.game; ui.g = newGame(sg.given, sg.solution, {difficulty: sg.difficulty, daily: sg.daily});
  Object.assign(ui.g, {cells: sg.cells, notes: sg.notes, seconds: sg.seconds, mistakes: sg.mistakes, hints: sg.hints});
  ui.sel = ui.g.cells.indexOf(0); if (ui.sel < 0) ui.sel = 0; ui.paused = true; render();
} else { begin(makePuzzle(mulberry32(Math.floor(Math.random() * 4294967296)), "easy"), {difficulty: "easy"}); }
