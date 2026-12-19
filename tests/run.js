// Run with: node tests/run.js   (no packages needed)
const fs = require("fs"), vm = require("vm"), path = require("path"), assert = require("assert");
const ctx = {document: {querySelector: () => null}, console, Math, Date, JSON};
vm.createContext(ctx);
for (const f of ["util", "rng", "grid", "solver", "generator", "hints", "game", "records", "storage"])
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", f + ".js"), "utf8"), ctx, {filename: f});
const run = c => vm.runInContext(c, ctx);
const J = c => JSON.parse(run(`JSON.stringify(${c})`));
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok  " + name); };
const WIKI = "530070000600195000098000060800060003400803001700020006060000280000419005000080079";
const WIKI_SOLVED = "534678912672195348198342567859761423426853791713924856961537284287419635345286179";
const HARD = "800000000003600000070090200050007000000045700000100030001000068008500010090000400";
const HIDDEN = "8.....1.996........7.2..86.....5.916.9.6.7.4.621.3.....39..6.7........317.5.....2";   // needs hidden singles
const g = s => `parseGrid("${s}")`;
const validSolved = `(c=>c.every(v=>v>=1&&v<=9)&&UNITS.every(u=>new Set(u.cells.map(i=>c[i])).size===9))`;

t("every cell sees exactly 20 others", () => assert.ok(run("PEERS.every(p=>p.length===20)")));
t("27 units of 9 cells, and cell 40 is in box 4", () => assert.ok(run("UNITS.length===27&&UNITS.every(u=>u.cells.length===9)&&boxOf(40)===4&&boxOf(0)===0&&boxOf(80)===8")));
t("candidate mask: only a 9 fits at the end of 1..8", () => assert.strictEqual(run("candMask([1,2,3,4,5,6,7,8,0,...Array(72).fill(0)],8)"), 256));
t("conflicts finds repeated digits", () => assert.deepStrictEqual(J("[...conflicts([5,5,...Array(79).fill(0)])]"), [0, 1]));
t("parseGrid accepts dots, zeros and spaces", () => { assert.strictEqual(run(`parseGrid("${WIKI.slice(0, 40)}.${WIKI.slice(41)}").length`), 81); assert.strictEqual(run(`parseGrid("${WIKI.replace(/(.{9})/g, "$1 ")}").length`), 81); });
t("parseGrid rejects wrong length or letters", () => { assert.strictEqual(run('parseGrid("123")'), null); assert.strictEqual(run(`parseGrid("x${WIKI.slice(1)}")`), null); });
t("gridString and parseGrid round trip", () => assert.strictEqual(run(`gridString(${g(WIKI)}).replace(/\\./g,"0")`), WIKI));
t("solver solves the classic puzzle correctly", () => assert.strictEqual(run(`solve(${g(WIKI)}).join("")`), WIKI_SOLVED));
t("the classic puzzle has exactly one solution", () => assert.strictEqual(run(`countSolutions(${g(WIKI)},5)`), 1));
t("solver handles a very hard puzzle", () => assert.ok(run(`(()=>{const s=solve(${g(HARD)});return ${validSolved}(s)&&s.every((v,i)=>!${g(HARD)}[i]||${g(HARD)}[i]===v)})()`)));
t("an empty grid has many solutions", () => assert.strictEqual(run("countSolutions(Array(81).fill(0),2)"), 2));
t("repeated givens mean no solution", () => assert.strictEqual(run("countSolutions([5,5,...Array(79).fill(0)])"), 0));
t("a cell with no candidates means no solution", () => assert.strictEqual(run("countSolutions([1,2,3,4,5,6,7,8,0,0,0,0,0,0,0,0,0,9,...Array(63).fill(0)])"), 0));
t("same seed gives the same puzzle, other seed differs", () => {
  assert.strictEqual(run('JSON.stringify(makePuzzle(mulberry32(5),"easy"))'), run('JSON.stringify(makePuzzle(mulberry32(5),"easy"))'));
  assert.notStrictEqual(run('makePuzzle(mulberry32(5),"easy").solution.join("")'), run('makePuzzle(mulberry32(6),"easy").solution.join("")'));
});
t("generated full grids are valid", () => assert.ok(run(`[1,2,3].every(s=>${validSolved}(generateSolved(mulberry32(s))))`)));
t("easy puzzle: unique, consistent and with enough clues", () => {
  assert.ok(run(`(()=>{const p=makePuzzle(mulberry32(11),"easy"),c=p.puzzle.filter(Boolean).length;
   return c===p.clues&&c>=40&&countSolutions(p.puzzle,2)===1&&solve(p.puzzle).join("")===p.solution.join("")&&p.puzzle.every((v,i)=>!v||v===p.solution[i])})()`));
});
t("medium and hard puzzles stay unique and reach their clue targets", () => assert.ok(run(`["medium","hard"].every(l=>{const p=makePuzzle(mulberry32(21),l);return countSolutions(p.puzzle,2)===1&&p.clues>=LEVELS[l].clues&&p.clues<=LEVELS[l].clues+8})`)));
t("expert puzzle is unique with few clues", () => assert.ok(run(`(()=>{const p=makePuzzle(mulberry32(31),"expert");return countSolutions(p.puzzle,2)===1&&p.clues<=34})()`)));
t("clues are placed symmetrically", () => assert.ok(run(`(()=>{const p=makePuzzle(mulberry32(8),"medium").puzzle;return p.every((v,i)=>(v>0)===(p[80-i]>0))})()`)));
t("daily puzzle is the same for everyone on the same day", () => {
  assert.strictEqual(run("dailySeed(20000)===dailySeed(20000)&&dailySeed(20000)!==dailySeed(20001)"), true);
  assert.strictEqual(run('makePuzzle(mulberry32(dailySeed(20000)),"medium").puzzle.join("")'), run('makePuzzle(mulberry32(dailySeed(20000)),"medium").puzzle.join("")'));
});
t("hint: the last empty cell is a naked single", () => {
  const h = J(`(()=>{const s=${g(WIKI_SOLVED)};s[40]=0;return findHint(s)})()`);
  assert.deepStrictEqual([h.type, h.cell, h.value], ["naked", 40, 5]);
});
t("hints are always correct and solve the classic puzzle", () => assert.ok(run(`(()=>{const c=${g(WIKI)},sol=solve(c);let steps=0,h;while((h=findHint(c))){if(sol[h.cell]!==h.value)return false;c[h.cell]=h.value;steps++}return steps>=40&&c.join("")===sol.join("")})()`)));
t("hint text explains the reason", () => assert.ok(run(`/row|column|box/.test(findHint(${g(WIKI)}).text)`)));
t("a hidden single names its unit", () => {
  const out = J(`(()=>{const c=${g(HIDDEN)},seen=[];let h;while((h=findHint(c))&&seen.length<60){seen.push(h);c[h.cell]=h.value}return seen.filter(x=>x.type==="hidden").map(x=>x.text)})()`);
  assert.ok(out.length > 0 && out.every(x => /^In (row|column|box) [1-9], the digit [1-9]/.test(x)));
});
t("no hint for a finished grid", () => assert.strictEqual(run(`findHint(${g(WIKI_SOLVED)})`), null));
const GAME = `(()=>{const p=${g(WIKI)};return newGame(p,solve(p),{difficulty:"easy"})})()`;
t("correct digit is placed, wrong digit counts as a mistake", () => {
  const r = J(`(()=>{const x=${GAME};const e=x.cells.indexOf(0),ok=place(x,e,x.solution[e]);const e2=x.cells.indexOf(0),bad=place(x,e2,x.solution[e2]%9+1);return [ok,bad,x.mistakes]})()`);
  assert.deepStrictEqual(r, [true, true, 1]);
});
t("given numbers cannot be changed", () => assert.strictEqual(run(`(()=>{const x=${GAME};return place(x,0,1)||erase(x,0)||toggleNote(x,0,1)})()`), false));
t("notes toggle and are cleared from neighbours when you place a digit", () => assert.ok(run(`(()=>{const x=${GAME};const e=x.cells.indexOf(0),d=x.solution[e],peer=PEERS[e].find(p=>!x.cells[p]);
  toggleNote(x,peer,d);const had=x.notes[peer]===(1<<(d-1));place(x,e,d,true);return had&&x.notes[peer]===0&&x.notes[e]===0})()`)));
t("undo and redo restore the board exactly", () => assert.ok(run(`(()=>{const x=${GAME};const e=x.cells.indexOf(0);const before=x.cells.join("");place(x,e,x.solution[e]);const after=x.cells.join("");
  return undo(x)&&x.cells.join("")===before&&redo(x)&&x.cells.join("")===after&&!undo(Object.assign(newGame(x.given,x.solution),{}))})()`)));
t("filling every cell correctly finishes the game and locks it", () => assert.ok(run(`(()=>{const x=${GAME};x.cells.forEach((v,i)=>{if(!v)place(x,i,x.solution[i])});return x.done&&x.mistakes===0&&!place(x,0,1)&&!undo(x)})()`)));
t("erase clears a user digit", () => assert.ok(run(`(()=>{const x=${GAME};const e=x.cells.indexOf(0);place(x,e,x.solution[e]);return erase(x,e)&&x.cells[e]===0})()`)));
t("remaining counts how many of each digit are left", () => assert.deepStrictEqual(J(`(()=>{const x=${GAME};const r=remaining(x);return [r[1],r[0]]})()`), [9 - 3, 0]));
t("auto notes match the candidates", () => assert.ok(run(`(()=>{const x=${GAME};autoNotes(x);return x.cells.every((v,i)=>v||x.notes[i]===candMask(x.cells,i))})()`)));
t("progress reaches 100 when solved", () => assert.strictEqual(run(`(()=>{const x=${GAME};const a=progress(x);x.cells.forEach((v,i)=>{if(!v)place(x,i,x.solution[i])});return a+":"+progress(x)})()`), "0:100"));
t("wrongCells lists numbers that differ from the solution", () => assert.deepStrictEqual(J(`(()=>{const x=${GAME};const e=x.cells.indexOf(0);place(x,e,x.solution[e]%9+1);return [wrongCells(x).length,wrongCells(x)[0]===e]})()`), [1, true]));
t("records: wins update best time, average inputs and streak", () => {
  const r = J(`(()=>{const S=blank();recordStart(S,"easy");recordStart(S,"easy");recordWin(S,"easy",300,10);recordWin(S,"easy",200,11);recordWin(S,"easy",250,11);
   return [S.stats.easy.played,S.stats.easy.won,S.stats.easy.best,S.stats.easy.total,S.streak.current,S.streak.best]})()`);
  assert.deepStrictEqual(r, [2, 3, 200, 750, 2, 2]);
});
t("streak resets after a missed day and expires in the summary", () => assert.deepStrictEqual(J(`(()=>{const S=blank();recordWin(S,"easy",1,10);recordWin(S,"easy",1,13);return [S.streak.current,S.streak.best,currentStreak(S,13),currentStreak(S,15)]})()`), [1, 1, 1, 0]));
t("time formatting", () => { assert.strictEqual(run("fmtTime(65)"), "1:05"); assert.strictEqual(run("fmtTime(3725)"), "1:02:05"); assert.strictEqual(run("fmtTime(0)"), "0:00"); });
t("backup import checks the file and fills defaults", () => { assert.throws(() => run("importJSON('{}')"), /not a Sudoku Studio backup/); assert.strictEqual(J("importJSON(JSON.stringify(blank())).settings.check"), "conflicts"); });
console.log(`\n${n} tests passed`);
