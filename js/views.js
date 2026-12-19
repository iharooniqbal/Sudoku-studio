"use strict";
/* HTML for each screen. */
const CHECKS = [["off", "Off"], ["conflicts", "Rule conflicts only"], ["solution", "Any wrong number"]];

function boardHTML(g, ui, S) {
  const bad = S.settings.check === "off" ? new Set() : conflicts(g.cells), wrong = S.settings.check === "solution" ? new Set(wrongCells(g)) : new Set();
  const sel = ui.sel, selV = sel !== null ? g.cells[sel] : 0, peers = sel !== null ? new Set(PEERS[sel]) : new Set(), hl = S.settings.highlight;
  let h = "";
  for (let i = 0; i < 81; i++) {
    const v = g.cells[i], c = ["cell"];
    if (colOf(i) % 3 === 2 && colOf(i) < 8) c.push("br");
    if (rowOf(i) % 3 === 2 && rowOf(i) < 8) c.push("bb");
    c.push(g.given[i] ? "given" : v ? "user" : "empty");
    if (i === sel) c.push("sel"); else if (hl && peers.has(i)) c.push("peer");
    if (hl && selV && v === selV && i !== sel) c.push("same");
    if (bad.has(i) || wrong.has(i)) c.push("bad");
    if (ui.hint && ui.hint.cell === i) c.push("hint");
    const notes = !v && g.notes[i] ? `<span class="notes">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<i>${g.notes[i] & (1 << (d - 1)) ? d : ""}</i>`).join("")}</span>` : "";
    h += `<div class="${c.join(" ")}" role="gridcell" data-i="${i}" aria-label="${cellName(i)}, ${v ? v + (g.given[i] ? ", given" : "") : "empty"}">${v || notes}</div>`;
  }
  return `<div class="boardwrap"><div class="board ${ui.paused ? "paused" : ""}" id="board" role="grid" aria-label="Sudoku board. Use arrow keys to move and number keys to fill.">${h}</div>${ui.paused ? `<button class="resume" data-act="pause">Paused. Click to resume</button>` : ""}</div>`;
}
function padHTML(g, ui) {
  const left = remaining(g);
  const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button class="num" data-act="digit" data-v="${d}" ${left[d] === 0 || g.done || ui.paused ? "disabled" : ""}>${d}<small>${left[d]}</small></button>`).join("");
  const tool = (a, label, extra = "") => `<button class="tool" data-act="${a}" ${extra}>${label}</button>`;
  return `<div class="numpad" role="group" aria-label="Number pad">${nums}</div>
  <div class="tools">${tool("undo", "Undo", g.undo.length ? "" : "disabled")}${tool("redo", "Redo", g.redo.length ? "" : "disabled")}${tool("erase", "Erase")}
  ${tool("notes", "Notes " + (ui.notes ? "on" : "off"), `aria-pressed="${ui.notes}"`)}${tool("hint", ui.hint ? "Fill it in" : "Hint")}${tool("autonotes", "Auto notes")}</div>`;
}
function gameView(S, ui) {
  const g = ui.g, today = dayKey(dayNum()), dl = S.daily[today];
  const lv = Object.entries(LEVELS).map(([k, v]) => `<button class="lvl" data-act="new" data-v="${k}">${v.label}</button>`).join("");
  const check = CHECKS.map(([v, l]) => `<option value="${v}" ${S.settings.check === v ? "selected" : ""}>${l}</option>`).join("");
  return `<div class="game"><section>
    <div class="infobar"><span class="badge">${g.daily ? "Daily " + esc(g.daily) : esc((LEVELS[g.difficulty] || {label: "Custom"}).label)}</span><span>Mistakes <b id="mist">${g.mistakes}</b></span><span class="timer" id="timer">${fmtTime(g.seconds)}</span>
    <button class="tool sm" data-act="pause" ${g.done ? "disabled" : ""}>${ui.paused ? "Resume" : "Pause"}</button></div>
    ${boardHTML(g, ui, S)}
    <p class="message" id="msg" aria-live="polite">${esc(ui.msg || (g.done ? "" : "Pick a cell, then a number. " + progress(g) + "% done."))}</p></section>
  <aside>${padHTML(g, ui)}
    <div class="panel"><h2>New game</h2><div class="levels">${lv}<button class="lvl daily" data-act="daily">Daily puzzle ${dl ? "✓ " + fmtTime(dl.time) : ""}</button></div></div>
    <div class="panel"><h2>Options</h2><label>Mark mistakes<select id="check">${check}</select></label>
      <label class="chk"><input type="checkbox" id="autoclear" ${S.settings.autoClear ? "checked" : ""}> Remove notes automatically</label>
      <label class="chk"><input type="checkbox" id="highlight" ${S.settings.highlight ? "checked" : ""}> Highlight row, column and same numbers</label>
      <div class="row"><button class="tool" data-act="restart">${ui.confirmRestart ? "Click again to restart" : "Restart"}</button><button class="tool" data-act="giveup">${ui.confirmGiveUp ? "Click again to show solution" : "Show solution"}</button></div></div>
    <div class="panel"><h2>Play your own puzzle</h2><form data-form="import"><input name="p" placeholder="Paste 81 digits, 0 or . for blanks" aria-label="Puzzle digits" autocomplete="off"><button class="tool pri">Play</button></form></div>
  </aside></div>
  <details class="help"><summary>How to play</summary><p>Fill every row, column and 3×3 box with the digits 1 to 9, using each digit once. Pick a cell and press a number. Turn <b>Notes</b> on to jot small candidate numbers. <b>Hint</b> finds the next logical move and tells you why. Keys: arrows move, 1–9 fill, Backspace erases, N toggles notes, Ctrl+Z undoes, H asks for a hint.</p></details>
  ${ui.win ? winView(g, S) : ""}`;
}
function winView(g, S) {
  const st = S.stats[g.difficulty], best = st && st.best === g.seconds;
  return `<div class="overlay" role="dialog" aria-modal="true" aria-label="Puzzle solved"><div class="dialog"><h1>${best ? "New best time!" : "Solved!"}</h1>
  <div class="tiles"><div class="tile"><b>${fmtTime(g.seconds)}</b><span>time</span></div><div class="tile"><b>${g.mistakes}</b><span>mistakes</span></div><div class="tile"><b>${g.hints}</b><span>hints used</span></div></div>
  <p class="muted">${S.streak.current > 1 ? S.streak.current + " days in a row. " : ""}Well played.</p>
  <div class="row center"><button class="tool pri" data-act="new" data-v="${g.difficulty in LEVELS ? g.difficulty : "medium"}" autofocus>Play again</button><button class="tool" data-act="closewin">Look at the board</button></div></div></div>`;
}
function statsView(S) {
  const rows = Object.entries(LEVELS).map(([k, v]) => { const s = S.stats[k]; return `<tr><td>${v.label}</td><td>${s.played}</td><td>${s.won}</td><td>${s.played ? Math.round(s.won / s.played * 100) + "%" : "–"}</td><td>${s.best === null ? "–" : fmtTime(s.best)}</td><td>${s.won ? fmtTime(s.total / s.won) : "–"}</td></tr>`; }).join("");
  const won = Object.values(S.stats).reduce((a, s) => a + s.won, 0), played = Object.values(S.stats).reduce((a, s) => a + s.played, 0);
  return `<h1>Your progress</h1><div class="tiles"><div class="tile"><b>${currentStreak(S, dayNum())}</b><span>day streak</span></div><div class="tile"><b>${S.streak.best}</b><span>best streak</span></div>
  <div class="tile"><b>${won}</b><span>puzzles solved</span></div><div class="tile"><b>${played ? Math.round(won / played * 100) + "%" : "–"}</b><span>win rate</span></div></div>
  <section class="panel"><h2>By difficulty</h2><div class="scroll"><table class="list"><tr><th>Level</th><th>Played</th><th>Won</th><th>Win rate</th><th>Best</th><th>Average</th></tr>${rows}</table></div></section>
  <section class="panel"><h2>Your data</h2><p class="muted">Stored only in this browser. Download a backup before clearing browser data.</p>
  <div class="row"><button class="tool" data-act="backup">Download backup</button><label class="tool filebtn">Restore backup<input type="file" id="bk" accept=".json" hidden></label></div></section>`;
}
