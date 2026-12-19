# How Sudoku Studio works

## Making a puzzle (`js/generator.js`)

1. Fill a complete valid grid with a randomised backtracking solver.
2. Visit the cells in random order. Remove a cell and its opposite cell (so the pattern is symmetric).
3. After each removal, count the solutions (stopping at 2). If there is still exactly one, keep the removal. If not, put the numbers back.
4. Stop when the clue target for the level is reached: Easy 40, Medium 34, Hard 29, Expert 25. Some seeds stop a little above the target.

The random numbers come from a seeded generator, so the **daily puzzle** is built from the date and is identical on every device.

## Solving (`js/solver.js`)

Backtracking with the "fewest candidates first" rule. Each row, column and box keeps a 9-bit mask of used digits, so checking a candidate is a few bit operations. The same search counts solutions up to a limit, which is how uniqueness is proved.

## Hints (`js/hints.js`)

1. **Naked single**: a cell where only one digit is still possible.
2. **Hidden single**: a row, column or box where a digit has only one cell left to go.

If the board has a wrong number, the hint points to it first, because logic built on a wrong number gives wrong advice.

## Saving

The game in progress is saved every move in `localStorage`. After a reload it opens paused, so your time does not run while you were away. The timer also pauses when the tab is hidden.
