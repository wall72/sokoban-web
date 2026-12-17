'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../logic.js');

test('step: walk, push, blocked by wall and box', () => {
    const walls = L.wallSet(7, []);
    // player 23, box 24, goal 25 (row 3)
    assert.deepStrictEqual(L.step(7, walls, [24], 23, 3), { player: 24, boxes: [25], pushed: true });
    assert.deepStrictEqual(L.step(7, walls, [24], 23, 0), { player: 16, boxes: [24], pushed: false });
    assert.strictEqual(L.step(7, walls, [24], 23, 2).player, 22);
    assert.strictEqual(L.step(7, walls, [16], 15, 2), null); // into border wall
    assert.strictEqual(L.step(7, walls, [24, 25], 23, 3), null); // box behind box
});

test('dead squares: corners and wall lines are dead, goal is live', () => {
    const walls = L.wallSet(7, []);
    const dead = L.deadSquares(7, walls, [24]);
    assert.ok(dead.has(8)); // corner
    assert.ok(dead.has(10)); // top wall line, no goal there
    assert.ok(!dead.has(24));
    assert.ok(!dead.has(23));
});

test('solve: optimal pushes and unsolvable detection', () => {
    const sol = L.solve(7, [], [24], [23], 22);
    assert.strictEqual(sol.par, 1);
    assert.deepStrictEqual(sol.pushes, [{ from: 23, dir: 3 }]);
    assert.strictEqual(L.solve(7, [], [24], [8], 22), null); // box in corner
    assert.deepStrictEqual(L.solve(7, [], [24], [24], 22), { par: 0, pushes: [] });
});

test('applyPushes validates reachability and solves', () => {
    const sol = L.solve(8, [27], [36], [35], 34);
    assert.ok(sol);
    const end = L.applyPushes(8, [27], [35], 34, sol.pushes);
    assert.ok(L.isWon([36], end.boxes));
    assert.strictEqual(L.applyPushes(8, [], [35], 34, [{ from: 34, dir: 3 }]), null); // no box at from
});

test('leaderboard: pushes then seconds, per-mode cap 20', () => {
    let entries = [];
    entries = L.addLeaderboardEntry(entries, { name: 'a', mode: 'normal', moves: 9, seconds: 30, timestamp: 1 });
    entries = L.addLeaderboardEntry(entries, { name: 'b', mode: 'normal', moves: 8, seconds: 99, timestamp: 2 });
    entries = L.addLeaderboardEntry(entries, { name: 'c', mode: 'normal', moves: 9, seconds: 20, timestamp: 3 });
    assert.deepStrictEqual(L.entriesForMode(entries, 'normal').map(e => e.name), ['b', 'c', 'a']);
    for (let i = 0; i < 30; i++) {
        entries = L.addLeaderboardEntry(entries, { name: 'x' + i, mode: 'hard', moves: 12, seconds: i, timestamp: i });
    }
    assert.strictEqual(L.entriesForMode(entries, 'hard').length, 20);
});

test('saved game validation and name sanitizing', () => {
    assert.strictEqual(L.isValidSavedGame(null), false);
    assert.strictEqual(L.isValidSavedGame({ mode: 'normal', size: 8, walls: [], goals: [1], boxes: [2], player: 3, par: 7, pushes: 0, moves: 0, gameStatus: 'playing' }), true);
    assert.strictEqual(L.sanitizePlayerName('  cliff  '), 'cliff');
    assert.strictEqual(L.formatSeconds(65), '1:05');
});
