"use strict";
/* Makes puzzles. Take a full valid grid, then remove numbers in pairs (a cell and its opposite) while the puzzle keeps exactly one solution. */
const LEVELS = {easy: {label: "Easy", clues: 40}, medium: {label: "Medium", clues: 34}, hard: {label: "Hard", clues: 29}, expert: {label: "Expert", clues: 25}};
const generateSolved = rng => solveInfo(Array(81).fill(0), 1, ds => shuffle(ds, rng)).first;
function makePuzzle(rng, level) {
  const target = LEVELS[level].clues, solution = generateSolved(rng), cells = solution.slice();
  let clues = 81;
  for (const i of shuffle(Array.from({length: 41}, (_, k) => k), rng)) {
    const pair = i === 80 - i ? [i] : [i, 80 - i];
    if (clues - pair.length < target) continue;
    const saved = pair.map(k => cells[k]);
    pair.forEach(k => { cells[k] = 0; });
    if (countSolutions(cells, 2) === 1) clues -= pair.length;
    else pair.forEach((k, x) => { cells[k] = saved[x]; });
  }
  return {puzzle: cells, solution, clues};
}
const dailySeed = day => hashString("sudoku-daily-" + dayKey(day));
