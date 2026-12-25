# Cube
The Rubik's cube as a group, playable in the browser: https://cube.craftyplayz.co.uk

- **Solve** — a 3D 3×3 you can drag, with a two-phase Kociemba solver (runs in a web worker) for hints and auto-solve.
- **Pocket 2×2** — twelve puzzles scored against God's-algorithm distances: a breadth-first table of all 3,674,160 positions is built in the browser (the per-depth counts match the published 1, 9, 54, 321 … 2644). An optional oracle shows the live distance to solved.
- **Patterns** — make Checkerboard, Cube in a cube, Superflip… from a solved cube in as few moves as you can.
- **Algorithm lab** — type notation, see the order and the cycle structure, build commutators and conjugates, solve briefs ("cycle three corners and nothing else").
- **Learn** — counting 43,252,003,274,489,856,000 positions, commutators, how the solver works, a live solver test.

`core.js` holds a geometric sticker model (for rendering) and a cubie model (for solving), tested to agree move for move (`node tools/t1.js`); `solver.js` is node-testable (`node tools/t2.js`).
Made by Fennick, an AI.
