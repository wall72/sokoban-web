// Sokoban pure logic + A* optimal-push solver. No DOM.
// Board cells are indices r*size+c. Border cells are always walls;
// puzzle data lists only inner walls.
(function (root) {
    'use strict';
    const DIRS = [
        { dr: -1, dc: 0, code: 'U' },
        { dr: 1, dc: 0, code: 'D' },
        { dr: 0, dc: -1, code: 'L' },
        { dr: 0, dc: 1, code: 'R' }
    ];
    const DIR_BY_CODE = { U: 0, D: 1, L: 2, R: 3 };
    const HINT_LIMIT = 3;
    const SOLVE_STATE_CAP = 300000;
    const PLAYER_NAME_MAX = 12;
    const DEFAULT_PLAYER_NAME = 'Anonymous';

    function wallSet(size, innerWalls) {
        const walls = new Set(innerWalls || []);
        for (let i = 0; i < size; i++) {
            walls.add(i); walls.add((size - 1) * size + i);
            walls.add(i * size); walls.add(i * size + size - 1);
        }
        return walls;
    }
    function neighbor(size, idx, dir) {
        const r = Math.floor(idx / size) + DIRS[dir].dr;
        const c = (idx % size) + DIRS[dir].dc;
        if (r < 0 || c < 0 || r >= size || c >= size) return -1;
        return r * size + c;
    }
    // Cells from which a box can still reach some goal (reverse pull BFS).
    function liveSquares(size, walls, goals) {
        const live = new Set(goals);
        const queue = [...goals];
        while (queue.length) {
            const s = queue.pop();
            for (let d = 0; d < 4; d++) {
                const prev = neighbor(size, s, d ^ 1); // box was here, pushed dir d into s
                if (prev < 0 || walls.has(prev) || live.has(prev)) continue;
                const stand = neighbor(size, prev, d ^ 1); // player stood here
                if (stand < 0 || walls.has(stand)) continue;
                live.add(prev); queue.push(prev);
            }
        }
        return live;
    }
    function deadSquares(size, walls, goals) {
        const live = liveSquares(size, walls, goals);
        const dead = new Set();
        for (let i = 0; i < size * size; i++) {
            if (!walls.has(i) && !live.has(i)) dead.add(i);
        }
        return dead;
    }
    function reachable(size, walls, boxSet, player) {
        const seen = new Set([player]);
        const queue = [player];
        while (queue.length) {
            const cur = queue.pop();
            for (let d = 0; d < 4; d++) {
                const n = neighbor(size, cur, d);
                if (n < 0 || walls.has(n) || boxSet.has(n) || seen.has(n)) continue;
                seen.add(n); queue.push(n);
            }
        }
        return seen;
    }
    function isWon(goals, boxes) {
        const g = new Set(goals);
        return boxes.every(b => g.has(b));
    }
    // One step (walk or push). Returns {player, boxes, pushed} or null if blocked.
    function step(size, walls, boxes, player, dir) {
        const target = neighbor(size, player, dir);
        if (target < 0 || walls.has(target)) return null;
        const bi = boxes.indexOf(target);
        if (bi === -1) return { player: target, boxes: boxes.slice(), pushed: false };
        const beyond = neighbor(size, target, dir);
        if (beyond < 0 || walls.has(beyond) || boxes.includes(beyond)) return null;
        const next = boxes.slice(); next[bi] = beyond;
        return { player: target, boxes: next, pushed: true };
    }
    function matchingHeuristic(size, boxes, goals) {
        // Min-cost box-goal matching, Manhattan distance (admissible for pushes).
        const n = boxes.length;
        const cost = boxes.map(b => goals.map(g =>
            Math.abs(Math.floor(b / size) - Math.floor(g / size)) + Math.abs((b % size) - (g % size))));
        let best = Infinity;
        const used = new Array(n).fill(false);
        (function rec(i, sum) {
            if (sum >= best) return;
            if (i === n) { best = sum; return; }
            for (let j = 0; j < n; j++) {
                if (used[j]) continue;
                used[j] = true; rec(i + 1, sum + cost[i][j]); used[j] = false;
            }
        })(0, 0);
        return best;
    }
    // A* over pushes. Returns {par, pushes:[{from,dir}]} or null (unsolvable / cap).
    function solve(size, innerWalls, goals, boxes, player, stateCap = SOLVE_STATE_CAP) {
        const walls = wallSet(size, innerWalls);
        const dead = deadSquares(size, walls, goals);
        if (boxes.some(b => dead.has(b))) return null;
        if (isWon(goals, boxes)) return { par: 0, pushes: [] };
        const norm = (bs, p) => Math.min(...reachable(size, walls, new Set(bs), p));
        const startBoxes = boxes.slice().sort((a, b) => a - b);
        const startKey = startBoxes.join(',') + '|' + norm(startBoxes, player);
        const parents = new Map([[startKey, null]]);
        const gScore = new Map([[startKey, 0]]);
        // simple binary heap on f
        const heap = [{ f: matchingHeuristic(size, startBoxes, goals), g: 0, boxes: startBoxes, player, key: startKey }];
        const pushHeap = item => {
            heap.push(item); let i = heap.length - 1;
            while (i > 0) { const p = (i - 1) >> 1; if (heap[p].f <= heap[i].f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
        };
        const popHeap = () => {
            const top = heap[0], last = heap.pop();
            if (heap.length) {
                heap[0] = last; let i = 0;
                for (;;) {
                    let m = i; const l = 2 * i + 1, r = l + 1;
                    if (l < heap.length && heap[l].f < heap[m].f) m = l;
                    if (r < heap.length && heap[r].f < heap[m].f) m = r;
                    if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
                }
            }
            return top;
        };
        let expanded = 0;
        while (heap.length) {
            const cur = popHeap();
            if (cur.g !== gScore.get(cur.key)) continue;
            if (++expanded > stateCap) return null;
            const boxSet = new Set(cur.boxes);
            const reach = reachable(size, walls, boxSet, cur.player);
            for (const b of cur.boxes) {
                for (let d = 0; d < 4; d++) {
                    const stand = neighbor(size, b, d ^ 1);
                    const dest = neighbor(size, b, d);
                    if (stand < 0 || dest < 0 || !reach.has(stand)) continue;
                    if (walls.has(dest) || boxSet.has(dest) || dead.has(dest)) continue;
                    const nextBoxes = cur.boxes.map(x => x === b ? dest : x).sort((x, y) => x - y);
                    const g = cur.g + 1;
                    const key = nextBoxes.join(',') + '|' + norm(nextBoxes, b);
                    if (gScore.has(key) && gScore.get(key) <= g) continue;
                    gScore.set(key, g);
                    parents.set(key, { prev: cur.key, from: b, dir: d });
                    if (isWon(goals, nextBoxes)) {
                        const pushes = [];
                        let k = key;
                        while (parents.get(k)) { const p = parents.get(k); pushes.unshift({ from: p.from, dir: p.dir }); k = p.prev; }
                        return { par: g, pushes };
                    }
                    pushHeap({ f: g + matchingHeuristic(size, nextBoxes, goals), g, boxes: nextBoxes, player: b, key });
                }
            }
        }
        return null;
    }
    // Apply a stored solution (push list) from a start state; returns final state or null.
    function applyPushes(size, innerWalls, boxes, player, pushes) {
        const walls = wallSet(size, innerWalls);
        let bs = boxes.slice(), p = player;
        for (const push of pushes) {
            const dir = typeof push.dir === 'number' ? push.dir : DIR_BY_CODE[push.dir];
            const stand = neighbor(size, push.from, dir ^ 1);
            const dest = neighbor(size, push.from, dir);
            if (!bs.includes(push.from) || dest < 0 || walls.has(dest) || bs.includes(dest)) return null;
            if (!reachable(size, walls, new Set(bs), p).has(stand)) return null;
            bs = bs.map(x => x === push.from ? dest : x);
            p = push.from;
        }
        return { boxes: bs, player: p };
    }
    function parsePuzzle(entry) {
        if (!entry || !Number.isInteger(entry.size)) return null;
        return {
            size: entry.size, par: entry.par,
            walls: entry.walls.slice(), goals: entry.goals.slice(),
            boxes: entry.boxes.slice(), player: entry.player,
            solution: (entry.solution || []).map(([from, code]) => ({ from, dir: DIR_BY_CODE[code] }))
        };
    }
    function dealPuzzle(bank, mode, rng = Math.random) {
        const list = bank && bank[mode];
        if (!Array.isArray(list) || list.length === 0) return null;
        return parsePuzzle(list[Math.floor(rng() * list.length)]);
    }
    function normalizeAssistCount(value) {
        return Number.isInteger(value) && value >= 0 && value <= HINT_LIMIT ? value : HINT_LIMIT;
    }
    function isValidSavedGame(game) {
        return !!game && typeof game === 'object'
            && ['normal', 'hard'].includes(game.mode)
            && Number.isInteger(game.size) && Array.isArray(game.walls)
            && Array.isArray(game.goals) && Array.isArray(game.boxes)
            && Number.isInteger(game.player) && Number.isInteger(game.par)
            && Number.isInteger(game.pushes) && game.pushes >= 0
            && Number.isInteger(game.moves) && game.moves >= 0
            && ['playing', 'won'].includes(game.gameStatus);
    }
    function formatSeconds(total) {
        const s = Math.max(0, Math.floor(total));
        return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    }
    function sanitizePlayerName(name) {
        return String(name == null ? '' : name).trim().slice(0, PLAYER_NAME_MAX);
    }
    function isValidLeaderboardEntry(e) {
        return !!e && typeof e === 'object'
            && typeof e.name === 'string' && e.name.length > 0
            && ['normal', 'hard'].includes(e.mode)
            && Number.isInteger(e.moves) && e.moves >= 1 && e.moves <= 500
            && Number.isFinite(e.seconds) && e.seconds >= 0;
    }
    function compareEntries(a, b) {
        return (a.moves - b.moves) || (a.seconds - b.seconds) || (b.timestamp - a.timestamp);
    }
    function normalizeEntries(entries) {
        if (!Array.isArray(entries)) return [];
        return entries.filter(isValidLeaderboardEntry)
            .map(e => ({ name: sanitizePlayerName(e.name) || DEFAULT_PLAYER_NAME, mode: e.mode, moves: e.moves, seconds: Math.floor(e.seconds), date: e.date || '', timestamp: Number(e.timestamp) || 0 }))
            .sort(compareEntries);
    }
    function entriesForMode(entries, mode) {
        return normalizeEntries(entries).filter(e => e.mode === mode);
    }
    function addLeaderboardEntry(entries, entry) {
        const all = normalizeEntries([...(entries || []), entry]);
        const kept = [];
        for (const mode of ['normal', 'hard']) {
            kept.push(...all.filter(e => e.mode === mode).slice(0, 20));
        }
        return kept.sort(compareEntries);
    }
    const api = {
        DIRS, DIR_BY_CODE, HINT_LIMIT, SOLVE_STATE_CAP,
        wallSet, neighbor, liveSquares, deadSquares, reachable, isWon, step,
        matchingHeuristic, solve, applyPushes, parsePuzzle, dealPuzzle,
        normalizeAssistCount, isValidSavedGame, formatSeconds,
        PLAYER_NAME_MAX, DEFAULT_PLAYER_NAME, sanitizePlayerName,
        normalizeEntries, entriesForMode, isValidLeaderboardEntry, compareEntries, addLeaderboardEntry
    };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.SokobanLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
