'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../logic.js');
const bank = require('../puzzles.js');

const BANDS = {
    normal: { size: 8, boxes: 3, innerWalls: 2, parMin: 6, parMax: 9 },
    hard: { size: 9, boxes: 5, innerWalls: 3, parMin: 12, parMax: 15 }
};
for (const [mode, cfg] of Object.entries(BANDS)) {
    test(`puzzle bank ${mode}: 120 legal, in-band, A*-verified, solutions solve`, () => {
        const list = bank[mode];
        assert.strictEqual(list.length, 120);
        const seen = new Set();
        const parCounts = {};
        for (const entry of list) {
            assert.strictEqual(entry.size, cfg.size);
            assert.strictEqual(entry.walls.length, cfg.innerWalls);
            assert.strictEqual(entry.goals.length, cfg.boxes);
            assert.strictEqual(entry.boxes.length, cfg.boxes);
            const walls = L.wallSet(entry.size, entry.walls);
            const occupied = [...entry.walls, ...entry.goals, ...entry.boxes, entry.player];
            assert.strictEqual(new Set([...entry.walls, ...entry.boxes, entry.player]).size,
                entry.walls.length + entry.boxes.length + 1, 'no overlap of walls/boxes/player');
            for (const cell of occupied) {
                assert.ok(cell >= 0 && cell < entry.size * entry.size);
            }
            for (const b of entry.boxes) assert.ok(!walls.has(b));
            assert.ok(!walls.has(entry.player));
            assert.ok(!L.isWon(entry.goals, entry.boxes), 'not already solved');
            assert.ok(entry.par >= cfg.parMin && entry.par <= cfg.parMax, `par ${entry.par} in band`);
            parCounts[entry.par] = (parCounts[entry.par] || 0) + 1;
            const key = [entry.walls, entry.goals, entry.boxes].flat().join(',');
            assert.ok(!seen.has(key), 'no duplicates');
            seen.add(key);
            const sol = L.solve(entry.size, entry.walls, entry.goals, entry.boxes, entry.player);
            assert.ok(sol, 'solvable');
            assert.strictEqual(sol.par, entry.par, 'stored par = A* optimum');
            const parsed = L.parsePuzzle(entry);
            assert.strictEqual(parsed.solution.length, entry.par);
            const end = L.applyPushes(entry.size, entry.walls, entry.boxes, entry.player, parsed.solution);
            assert.ok(end && L.isWon(entry.goals, end.boxes), 'stored solution solves');
        }
        for (let par = cfg.parMin; par <= cfg.parMax; par++) {
            assert.strictEqual(parCounts[par], 30, `par ${par} count`);
        }
    });
}
