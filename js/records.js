"use strict";
/* Statistics: games played and won, best times and the daily streak. */
const blankStats = () => Object.fromEntries(Object.keys(LEVELS).map(k => [k, {played: 0, won: 0, best: null, total: 0}]));
function recordStart(S, level) { if (S.stats[level]) S.stats[level].played++; }
function recordWin(S, level, seconds, day) {
  const s = S.stats[level];
  if (s) { s.won++; s.total += seconds; s.best = s.best === null ? seconds : Math.min(s.best, seconds); }
  const st = S.streak;
  if (st.last === day) { /* already counted today */ }
  else { st.current = st.last === day - 1 ? st.current + 1 : 1; st.last = day; }
  st.best = Math.max(st.best, st.current);
}
function currentStreak(S, today) { return S.streak.last === today || S.streak.last === today - 1 ? S.streak.current : 0; }
