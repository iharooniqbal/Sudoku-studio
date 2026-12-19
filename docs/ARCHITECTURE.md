# Architecture

Plain HTML, CSS and JavaScript with no build step. Scripts load in the order listed in `index.html` and share globals, so the game also opens straight from the folder.

```
grid.js  solver.js  generator.js  hints.js  game.js  records.js   pure logic, covered by tests
storage.js                                                         saving in the browser
views.js                                                           HTML strings
main.js                                                            events, keyboard, timer, routing (#/ and #/stats)
```

A cell is a number 0 to 9 in an array of 81. Pencil notes are 9-bit masks (bit 0 is digit 1). Undo and redo store whole snapshots, which is simple and exact because the board is tiny.
