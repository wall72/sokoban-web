const {
    DIRS, DIR_BY_CODE, HINT_LIMIT, wallSet, neighbor, deadSquares, isWon, step, solve,
    dealPuzzle, normalizeAssistCount, isValidSavedGame, formatSeconds,
    DEFAULT_PLAYER_NAME, sanitizePlayerName, normalizeEntries, entriesForMode, addLeaderboardEntry
} = SokobanLogic;

const RESULT_DELAY_MS = 700;
const REMOTE_TIMEOUT_MS = 10000;
const DEFAULT_MODE = 'normal';

// localStorage keys are prefixed: GitHub Pages serves every wall72 game from one origin,
// so unprefixed keys would collide with sibling game saves.
const STORAGE_PREFIX = 'sokoban.';

const I18N = {
    en: {
        pushes: 'Pushes', walks: 'Walks', par: 'Par', time: 'Time', best: 'Best',
        mode: 'Mode', modeNormal: 'Normal', modeHard: 'Hard',
        newGame: 'New Game', records: 'Records', undo: 'Undo', hint: 'Hint',
        restartPuzzle: 'Restart',
        hintStatus: n => `Hint: push the highlighted box to the dashed outline. A shortest solution takes ${n} more pushes.`,
        hintDeadlock: 'This position cannot be solved. Undo or restart the puzzle. (Hint not used.)',
        undoStatus: 'Last move undone.',
        deadlock: 'Deadlock: a box is stuck where it can never reach a goal. Undo!',
        leaderboard: 'Leaderboard', movesUnit: 'pushes',
        nameLabel: 'Enter your name to save your record',
        namePlaceholder: 'Name (max 12 characters)',
        saveRecord: 'Save Record', saveAnon: 'Save as Anonymous',
        topRecords: modeName => `Top Records — ${modeName}`,
        continue: 'Continue', close: 'Close', language: 'Language',
        howToPlay: 'How to Play', boardLabel: 'Sokoban board', dpadLabel: 'Direction pad',
        htpBoardTitle: 'Board —',
        htpBoard: 'A warehouse room with boxes and green goal squares. Every puzzle can be solved.',
        htpSlideTitle: 'Push —',
        htpSlide: 'Move with swipe, the direction pad, arrow keys/WASD, or by tapping an adjacent cell. Walking into a box pushes it one cell if the cell beyond is free. Boxes can only be pushed, never pulled.',
        htpGoalTitle: 'Goal —',
        htpGoal: 'Push every box onto a goal square. Only pushes count for records (walking is shown separately); par is the fewest pushes possible. The timer starts on your first move, and records rank by pushes, then by time.',
        htpModeTitle: 'Modes —',
        htpMode: 'Normal is 8×8 with 3 boxes, par 6–9 pushes. Hard is 9×9 with 5 boxes, par 12–15. Records are kept separately for each mode.',
        htpAssistTitle: 'Undo & Hint —',
        htpAssist: 'Undo is unlimited, and Restart resets the same puzzle. Hints (3 per game) show the next push of a shortest solution. A box pushed onto a dead square turns red — it can never reach a goal, so undo.',
        won: 'All boxes stored!', inProgress: 'In Progress', noRecords: 'No records yet.',
        confirmNewGame: 'Discard the current game and start a new one?',
        confirmMode: 'Switching mode discards the current game. Continue?',
        status: (pushes, par) => `${pushes} pushes, par ${par}.`,
        loading: 'Loading server records…', submitting: 'Saving your record…',
        offline: 'Cannot reach the server. Showing records from this device.',
        saveFailed: 'Could not save to the server. Saved on this device only.',
        saved: 'Record saved.'
    },
    ko: {
        pushes: '푸시', walks: '이동', par: '파', time: '시간', best: '최고',
        mode: '모드', modeNormal: '보통', modeHard: '어려움',
        newGame: '새 게임', records: '기록 보기', undo: '되돌리기', hint: '힌트',
        restartPuzzle: '다시 시작',
        hintStatus: n => `힌트: 강조된 상자를 점선 위치로 미세요. 가장 짧은 해법은 ${n}푸시 더 가면 됩니다.`,
        hintDeadlock: '이 상태에서는 풀 수 없습니다. 되돌리거나 다시 시작하세요. (힌트 소모 없음)',
        undoStatus: '마지막 수를 되돌렸습니다.',
        deadlock: '데드락: 상자가 목표에 닿을 수 없는 칸에 갇혔습니다. 되돌리세요!',
        leaderboard: '리더보드', movesUnit: '푸시',
        nameLabel: '이름을 입력해 기록을 저장하세요',
        namePlaceholder: '이름 (최대 12자)',
        saveRecord: '기록 저장', saveAnon: '익명으로 저장',
        topRecords: modeName => `상위 기록 — ${modeName}`,
        continue: '계속하기', close: '닫기', language: '언어',
        howToPlay: '게임 방법', boardLabel: '소코반 보드', dpadLabel: '방향 패드',
        htpBoardTitle: '보드 —',
        htpBoard: '상자와 초록 목표 칸이 있는 창고 방입니다. 모든 퍼즐은 풀 수 있게 만들어집니다.',
        htpSlideTitle: '밀기 —',
        htpSlide: '스와이프, 방향 패드, 방향키/WASD, 인접 칸 탭으로 움직입니다. 상자 쪽으로 걸으면 그 너머 칸이 비어 있을 때 상자가 한 칸 밀립니다. 상자는 밀 수만 있고 당길 수 없습니다.',
        htpGoalTitle: '목표 —',
        htpGoal: '모든 상자를 목표 칸 위에 올려놓는 것입니다. 기록은 푸시 수만 세고 걷기는 따로 표시됩니다. 파(par)는 가능한 가장 적은 푸시 수입니다. 타이머는 첫 이동 때 시작하고, 기록은 푸시 수, 그다음 시간 순으로 매겨집니다.',
        htpModeTitle: '모드 —',
        htpMode: '보통은 8×8에 상자 3개, 파 6~9푸시입니다. 어려움은 9×9에 상자 5개, 파 12~15푸시입니다. 기록은 모드별로 따로 저장됩니다.',
        htpAssistTitle: '되돌리기·힌트 —',
        htpAssist: '되돌리기는 무제한이고, 다시 시작은 같은 퍼즐을 처음부터 합니다. 힌트(게임당 3회)는 가장 짧은 해법의 다음 푸시를 보여줍니다. 데드 스퀘어에 들어간 상자는 붉게 표시됩니다 — 목표에 닿을 수 없으니 되돌리세요.',
        won: '전부 넣었다!', inProgress: '진행 중', noRecords: '기록이 없습니다.',
        confirmNewGame: '진행 중인 게임을 버리고 새 게임을 시작할까요?',
        confirmMode: '모드를 바꾸면 진행 중인 게임이 사라집니다. 계속할까요?',
        status: (pushes, par) => `${pushes}푸시, 파 ${par}.`,
        loading: '서버 기록을 불러오는 중…', submitting: '기록을 저장하는 중…',
        offline: '서버에 연결할 수 없어 이 기기의 기록을 표시합니다.',
        saveFailed: '서버에 저장하지 못해 이 기기에만 기록했습니다.',
        saved: '기록을 저장했습니다.'
    }
};
const DEFAULT_LANGUAGE = 'en';
const MODE_KEYS = { normal: 'modeNormal', hard: 'modeHard' };
let language = DEFAULT_LANGUAGE;
const t = (key, ...args) => {
    const value = I18N[language][key];
    return typeof value === 'function' ? value(...args) : value;
};
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
function readStorage(key) {
    try {
        const data = localStorage.getItem(STORAGE_PREFIX + key);
        return data ? JSON.parse(data) : null;
    } catch (error) {
        console.warn(`Failed to read "${key}". Resetting saved data.`, error);
        try {
            localStorage.removeItem(STORAGE_PREFIX + key);
        } catch (removeError) {
            // storage unavailable
        }
        return null;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    } catch (error) {
        console.warn(`Failed to save "${key}".`, error);
    }
}

// Talks to the Google Apps Script web app (server/apps-script). Disabled when no URL is configured.
class RemoteLeaderboard {
    constructor(url) {
        this.url = typeof url === 'string' ? url.trim() : '';
    }

    get enabled() {
        return this.url !== '';
    }

    async request(url, options = {}) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), REMOTE_TIMEOUT_MS);
        try {
            const response = await fetch(url, { ...options, signal: controller.signal, redirect: 'follow' });
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            if (!data || data.ok !== true) {
                throw new Error('Unexpected leaderboard response');
            }
            return normalizeEntries(data.entries);
        } finally {
            clearTimeout(timer);
        }
    }

    list() {
        const url = new URL(this.url);
        url.searchParams.set('action', 'list');
        return this.request(url.toString());
    }

    // Sent as text/plain so the browser does not make a CORS preflight request (Apps Script cannot answer one).
    submit({ name, mode, moves, seconds }) {
        return this.request(this.url, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'submit', name, mode, moves, seconds })
        });
    }
}

// Local records are always kept (offline fallback); server records, when loaded, are shown instead.
class LeaderboardManager {
    constructor() {
        this.entries = this.load();
        this.remoteEntries = null;
    }

    load() {
        return normalizeEntries(readStorage('leaderboard'));
    }

    addEntry(name, mode, moves, seconds) {
        const entry = {
            name: sanitizePlayerName(name) || DEFAULT_PLAYER_NAME,
            mode,
            moves,
            seconds,
            date: new Date().toISOString(),
            timestamp: Date.now()
        };
        // Re-read first so records saved by another tab are not overwritten.
        this.entries = addLeaderboardEntry(this.load(), entry);
        writeStorage('leaderboard', this.entries);
    }

    getTopEntries(mode, count = 10) {
        return entriesForMode(this.remoteEntries || this.entries, mode).slice(0, count);
    }
}

class SokobanGame {
    constructor() {
        this.mode = DEFAULT_MODE;
        this.size = 8;
        this.walls = [];
        this.goals = [];
        this.boxes = [];
        this.player = 0;
        this.par = null;
        this.solution = [];
        this.pushes = 0;
        this.walks = 0;
        this.gameStatus = 'playing';
        this.baseSeconds = 0;
        this.startedAt = null;
        this.timerId = null;
        this.lastSavedSecond = -1;
        this.history = []; // unlimited undo snapshots {boxes, player, pushes, walks}
        this.hintLeft = HINT_LIMIT;
        this.hintBox = null;
        this.hintGhost = null;
        this.generation = 0;
        this.submitted = true;
        this.leaderboard = new LeaderboardManager();
        this.remote = new RemoteLeaderboard((window.SOKOBAN_CONFIG || {}).leaderboardApiUrl);
        this.remoteToken = 0;
        this.leaderboardStatusKey = '';
        this.initElements();
        this.initLanguage();
        this.loadOrStartGame();
    }

    initElements() {
        this.gameScreen = document.getElementById('gameScreen');
        this.leaderboardScreen = document.getElementById('leaderboardScreen');
        this.boardElement = document.getElementById('board');
        this.pushesElement = document.getElementById('pushes');
        this.walksElement = document.getElementById('walks');
        this.parElement = document.getElementById('par');
        this.timeElement = document.getElementById('time');
        this.bestElement = document.getElementById('best');
        this.statusElement = document.getElementById('status');
        this.deadlockWarning = document.getElementById('deadlockWarning');
        this.modeButtons = [...document.querySelectorAll('.mode-btn')];
        this.resultTitle = document.getElementById('resultTitle');
        this.finalMode = document.getElementById('finalMode');
        this.finalMoves = document.getElementById('finalMoves');
        this.finalPar = document.getElementById('finalPar');
        this.finalTime = document.getElementById('finalTime');
        this.topRecordsTitle = document.getElementById('topRecordsTitle');
        this.leaderboardEntries = document.getElementById('leaderboardEntries');
        this.leaderboardStatus = document.getElementById('leaderboardStatus');
        this.nameForm = document.getElementById('nameForm');
        this.playerNameInput = document.getElementById('playerName');
        this.skipScoreBtn = document.getElementById('skipScoreBtn');
        this.newGameBtn = document.getElementById('newGameBtn');
        this.continueBtn = document.getElementById('continueBtn');
        this.restartBtn = document.getElementById('restartBtn');
        this.restartPuzzleBtn = document.getElementById('restartPuzzleBtn');
        this.recordsBtn = document.getElementById('recordsBtn');
        this.undoBtn = document.getElementById('undoBtn');
        this.hintBtn = document.getElementById('hintBtn');
        this.hintCount = document.getElementById('hintCount');

        this.newGameBtn.addEventListener('click', () => this.startNewGame());
        this.continueBtn.addEventListener('click', () => this.showGameScreen());
        this.restartBtn.addEventListener('click', () => this.confirmNewGame());
        this.restartPuzzleBtn.addEventListener('click', () => this.restartPuzzle());
        this.recordsBtn.addEventListener('click', () => this.showResult());
        this.undoBtn.addEventListener('click', () => this.undo());
        this.hintBtn.addEventListener('click', () => this.showHint());
        this.modeButtons.forEach(button => {
            button.addEventListener('click', () => this.changeMode(button.dataset.mode));
        });
        document.querySelectorAll('.dpad button').forEach(button => {
            button.addEventListener('click', () => this.move(Number(button.dataset.dir)));
        });
        this.nameForm.addEventListener('submit', event => {
            event.preventDefault();
            this.submitScore(this.playerNameInput.value);
        });
        this.skipScoreBtn.addEventListener('click', () => this.submitScore(''));

        // Swipe + tap-adjacent on the board.
        this.pointerStart = null;
        this.boardElement.addEventListener('pointerdown', event => {
            this.pointerStart = { x: event.clientX, y: event.clientY };
        });
        this.boardElement.addEventListener('pointerup', event => {
            if (!this.pointerStart) return;
            const dx = event.clientX - this.pointerStart.x;
            const dy = event.clientY - this.pointerStart.y;
            this.pointerStart = null;
            if (Math.max(Math.abs(dx), Math.abs(dy)) >= 24) {
                this.move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 2) : (dy > 0 ? 1 : 0));
                return;
            }
            const rect = this.boardElement.getBoundingClientRect();
            const c = Math.floor((event.clientX - rect.left) / rect.width * this.size);
            const r = Math.floor((event.clientY - rect.top) / rect.height * this.size);
            const pr = Math.floor(this.player / this.size), pc = this.player % this.size;
            if (r === pr && c === pc + 1) this.move(3);
            else if (r === pr && c === pc - 1) this.move(2);
            else if (c === pc && r === pr + 1) this.move(1);
            else if (c === pc && r === pr - 1) this.move(0);
        });
        document.addEventListener('keydown', event => {
            if (this.gameScreen.classList.contains('hidden')) return;
            if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
            const map = { ArrowUp: 0, ArrowDown: 1, ArrowLeft: 2, ArrowRight: 3, w: 0, s: 1, a: 2, d: 3, W: 0, S: 1, A: 2, D: 3 };
            if (event.key in map) { event.preventDefault(); this.move(map[event.key]); }
        });

        this.howToPlayDialog = document.getElementById('howToPlayDialog');
        document.addEventListener('click', event => {
            const trigger = event.target.closest('[data-action="howToPlay"]');
            if (trigger) this.howToPlayDialog.showModal();
        });
        document.getElementById('howToPlayClose').addEventListener('click', () => this.howToPlayDialog.close());
        this.howToPlayDialog.addEventListener('click', event => {
            if (event.target === this.howToPlayDialog) this.howToPlayDialog.close();
        });
    }

    initLanguage() {
        const saved = readStorage('language');
        language = saved === 'ko' ? 'ko' : DEFAULT_LANGUAGE;
        document.querySelectorAll('.lang-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                language = btn.dataset.lang;
                writeStorage('language', language);
                this.applyLanguage();
            });
        });
        this.applyLanguage();
    }

    applyLanguage() {
        document.documentElement.lang = language;
        document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
        document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
        document.querySelectorAll('.lang-btn').forEach(btn => {
            btn.setAttribute('aria-pressed', String(btn.dataset.lang === language));
        });
        this.renderLeaderboard();
        this.setLeaderboardStatus(this.leaderboardStatusKey);
        this.render();
    }

    loadOrStartGame() {
        const saved = readStorage('game');
        if (isValidSavedGame(saved)) {
            this.mode = saved.mode;
            this.size = saved.size;
            this.walls = saved.walls; this.goals = saved.goals;
            this.boxes = saved.boxes; this.player = saved.player;
            this.par = saved.par;
            this.solution = (saved.solution || []).map(p => Array.isArray(p) ? { from: p[0], dir: DIR_BY_CODE[p[1]] } : p);
            this.initial = saved.initial || null;
            this.pushes = saved.pushes; this.walks = saved.moves;
            this.gameStatus = saved.gameStatus;
            this.baseSeconds = saved.baseSeconds || 0;
            this.hintLeft = normalizeAssistCount(saved.hintLeft);
            this.submitted = saved.gameStatus === 'playing' || saved.submitted !== false;
            this.history = [];
            if (this.gameStatus === 'won' && !this.submitted && this.pushes >= 1) {
                this.leaderboard.addEntry('', this.mode, this.pushes, this.baseSeconds);
            }
            this.submitted = true;
            this.syncModeButtons();
            this.showGameScreen();
            this.render();
            this.loadRemoteLeaderboard();
            return;
        }
        this.startNewGame();
    }

    startNewGame(mode = this.mode) {
        this.generation++;
        this.mode = mode;
        const dealt = dealPuzzle(window.SOKOBAN_PUZZLES, mode);
        this.size = dealt.size;
        this.walls = dealt.walls; this.goals = dealt.goals;
        this.boxes = dealt.boxes; this.player = dealt.player;
        this.par = dealt.par;
        this.solution = dealt.solution;
        this.initial = { boxes: dealt.boxes.slice(), player: dealt.player };
        this.pushes = 0; this.walks = 0;
        this.gameStatus = 'playing';
        this.baseSeconds = 0; this.startedAt = null;
        this.history = [];
        this.hintLeft = HINT_LIMIT;
        this.hintBox = null; this.hintGhost = null;
        this.submitted = true;
        this.stopTimer();
        this.syncModeButtons();
        this.showGameScreen();
        this.render();
        this.saveGameState();
        this.loadRemoteLeaderboard();
    }

    restartPuzzle() {
        if (!this.initial) return;
        this.generation++;
        this.boxes = this.initial.boxes.slice();
        this.player = this.initial.player;
        this.pushes = 0; this.walks = 0;
        this.gameStatus = 'playing';
        this.baseSeconds = 0; this.startedAt = null;
        this.history = [];
        this.hintLeft = HINT_LIMIT;
        this.hintBox = null; this.hintGhost = null;
        this.submitted = true;
        this.stopTimer();
        this.showGameScreen();
        this.render();
        this.saveGameState();
    }

    isInProgress() {
        return this.gameStatus === 'playing' && (this.pushes > 0 || this.walks > 0);
    }
    confirmNewGame() {
        if (this.isInProgress() && !window.confirm(t('confirmNewGame'))) return;
        this.startNewGame();
    }
    changeMode(mode) {
        if (mode === this.mode) return;
        if (this.isInProgress() && !window.confirm(t('confirmMode'))) return;
        this.startNewGame(mode);
    }
    syncModeButtons() {
        this.modeButtons.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.mode === this.mode)));
    }

    elapsedSeconds() {
        return this.baseSeconds + (this.startedAt ? (Date.now() - this.startedAt) / 1000 : 0);
    }
    startTimerIfNeeded() {
        if (this.startedAt || this.gameStatus !== 'playing') return;
        this.startedAt = Date.now();
        this.timerId = setInterval(() => {
            const sec = Math.floor(this.elapsedSeconds());
            this.timeElement.textContent = formatSeconds(sec);
            if (sec !== this.lastSavedSecond) { this.lastSavedSecond = sec; this.saveGameState(); }
        }, 250);
    }
    stopTimer() {
        if (this.timerId) clearInterval(this.timerId);
        this.timerId = null;
        if (this.startedAt) {
            this.baseSeconds = Math.floor(this.elapsedSeconds());
            this.startedAt = null;
        }
    }

    move(dir) {
        if (this.gameStatus !== 'playing') return;
        const walls = wallSet(this.size, this.walls);
        const result = step(this.size, walls, this.boxes, this.player, dir);
        if (!result) return;
        this.history.push({ boxes: this.boxes.slice(), player: this.player, pushes: this.pushes, walks: this.walks });
        this.startTimerIfNeeded();
        this.player = result.player;
        this.boxes = result.boxes;
        if (result.pushed) this.pushes++; else this.walks++;
        this.hintBox = null; this.hintGhost = null;
        if (isWon(this.goals, this.boxes)) {
            this.gameStatus = 'won';
            this.submitted = false;
            this.stopTimer();
            this.render();
            this.saveGameState();
            const gen = this.generation;
            delay(RESULT_DELAY_MS).then(() => { if (gen === this.generation) this.showResult(); });
            return;
        }
        this.render();
        this.saveGameState();
    }

    undo() {
        const prev = this.history.pop();
        if (!prev || this.gameStatus !== 'playing') return;
        this.boxes = prev.boxes; this.player = prev.player;
        this.pushes = prev.pushes; this.walks = prev.walks;
        this.hintBox = null; this.hintGhost = null;
        this.statusElement.textContent = t('undoStatus');
        this.render();
        this.saveGameState();
    }

    showHint() {
        if (this.gameStatus !== 'playing' || this.hintLeft <= 0) return;
        // Instant hint from the stored solution when still on the optimal path.
        let sol = null;
        if (this.pushes === 0 && this.walks === 0 && this.solution.length) {
            sol = { par: this.par, pushes: this.solution };
        } else {
            sol = solve(this.size, this.walls, this.goals, this.boxes, this.player);
        }
        if (!sol || !sol.pushes.length) {
            this.statusElement.textContent = t('hintDeadlock');
            this.deadlockWarning.textContent = t('hintDeadlock');
            return; // hint not consumed
        }
        this.hintLeft--;
        const first = sol.pushes[0];
        this.hintBox = first.from;
        this.hintGhost = neighbor(this.size, first.from, first.dir);
        this.statusElement.textContent = t('hintStatus', sol.par);
        this.render();
        this.saveGameState();
    }

    async loadRemoteLeaderboard() {
        if (!this.remote.enabled) { this.renderLeaderboard(); this.renderBest(); return; }
        const token = ++this.remoteToken;
        this.setLeaderboardStatus('loading');
        try {
            const entries = await this.remote.list();
            if (token !== this.remoteToken) return;
            this.leaderboard.remoteEntries = entries;
            this.setLeaderboardStatus('');
        } catch (error) {
            if (token !== this.remoteToken) return;
            console.warn('Failed to load the server leaderboard.', error);
            this.leaderboard.remoteEntries = null;
            this.setLeaderboardStatus('offline');
        }
        this.renderLeaderboard();
        this.renderBest();
    }

    showResult() {
        this.renderResultTitle();
        this.finalMode.textContent = t(MODE_KEYS[this.mode]);
        this.finalMoves.textContent = this.pushes;
        this.finalPar.textContent = this.par === null ? '-' : this.par;
        this.finalTime.textContent = formatSeconds(this.elapsedSeconds());
        this.renderLeaderboard();

        const awaitingName = this.gameStatus === 'won' && !this.submitted;
        this.nameForm.classList.toggle('hidden', !awaitingName);
        if (awaitingName) {
            const remembered = readStorage('playerName');
            this.playerNameInput.value = typeof remembered === 'string' ? remembered : '';
        }

        this.gameScreen.classList.add('hidden');
        this.leaderboardScreen.classList.remove('hidden');
        // During a game the records screen can be closed; after a win only a new game is offered.
        this.continueBtn.classList.toggle('hidden', this.gameStatus !== 'playing');
        if (awaitingName) {
            this.playerNameInput.focus();
        } else {
            (this.gameStatus === 'playing' ? this.continueBtn : this.newGameBtn).focus();
        }
        this.refreshRemote();
    }

    renderResultTitle() {
        const keys = { won: 'won', playing: 'inProgress' };
        this.resultTitle.textContent = t(keys[this.gameStatus]);
        this.finalMode.textContent = t(MODE_KEYS[this.mode]);
    }

    // Takes a translation key (or '' to clear) so the text can be re-translated when the language changes.
    setLeaderboardStatus(key) {
        this.leaderboardStatusKey = key;
        const text = key ? t(key) : '';
        if (this.leaderboardStatus.textContent !== text) {
            this.leaderboardStatus.textContent = text;
        }
    }

    // Loads the server leaderboard; on failure the local records stay on screen.
    async refreshRemote() {
        if (!this.remote.enabled) {
            return;
        }
        const token = ++this.remoteToken;
        this.setLeaderboardStatus('loading');
        try {
            const entries = await this.remote.list();
            if (token !== this.remoteToken) {
                return;
            }
            this.leaderboard.remoteEntries = entries;
            this.setLeaderboardStatus('');
        } catch (error) {
            if (token !== this.remoteToken) {
                return;
            }
            console.warn('Failed to load the server leaderboard.', error);
            this.leaderboard.remoteEntries = null;
            this.setLeaderboardStatus('offline');
        }
        this.renderLeaderboard();
        this.renderBest();
    }

    // Records the won game under the entered name: always locally, and on the server when configured.
    async submitScore(rawName) {
        if (this.gameStatus !== 'won' || this.submitted) {
            return;
        }
        const name = sanitizePlayerName(rawName) || DEFAULT_PLAYER_NAME;
        const result = {
            name,
            mode: this.mode,
            moves: this.pushes,
            seconds: this.baseSeconds
        };
        if (name !== DEFAULT_PLAYER_NAME) {
            writeStorage('playerName', name);
        }

        this.submitted = true;
        if (result.moves >= 1) {
            this.leaderboard.addEntry(result.name, result.mode, result.moves, result.seconds);
        }
        this.saveGameState();
        this.nameForm.classList.add('hidden');
        this.newGameBtn.focus();
        this.renderLeaderboard();
        this.renderBest();

        if (!this.remote.enabled || result.moves < 1) {
            return;
        }
        const token = ++this.remoteToken;
        this.setLeaderboardStatus('submitting');
        try {
            const entries = await this.remote.submit(result);
            if (token === this.remoteToken) {
                this.leaderboard.remoteEntries = entries;
                this.setLeaderboardStatus('saved');
            }
        } catch (error) {
            if (token === this.remoteToken) {
                console.warn('Failed to submit to the server leaderboard.', error);
                this.leaderboard.remoteEntries = null;
                this.setLeaderboardStatus('saveFailed');
            }
        }
        if (token === this.remoteToken) {
            this.renderLeaderboard();
            this.renderBest();
        }
    }

    // Best (fewest moves) record for the current mode, or '-'.
    renderBest() {
        const [topEntry] = this.leaderboard.getTopEntries(this.mode, 1);
        this.bestElement.textContent = topEntry ? topEntry.moves : '-';
    }

    renderLeaderboard() {
        const entries = this.leaderboard.getTopEntries(this.mode);
        this.topRecordsTitle.textContent = t('topRecords', t(MODE_KEYS[this.mode]));
        this.leaderboardEntries.replaceChildren();

        if (entries.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'entries-empty';
            empty.textContent = t('noRecords');
            this.leaderboardEntries.appendChild(empty);
            return;
        }

        entries.forEach((entry, index) => {
            const date = new Date(entry.date);
            const dateStr = `${date.getMonth() + 1}/${date.getDate()}`;

            const item = document.createElement('div');
            item.className = `entry rank-${index + 1}`;

            const rank = document.createElement('div');
            rank.className = 'entry-rank';
            rank.textContent = index + 1;

            const details = document.createElement('div');
            details.className = 'entry-details';

            const name = document.createElement('div');
            name.className = 'entry-name';
            name.textContent = entry.name;

            const score = document.createElement('div');
            score.className = 'entry-score';
            score.textContent = `${entry.moves} ${t('movesUnit')}`;

            const info = document.createElement('div');
            info.className = 'entry-info';
            info.textContent = `${dateStr} · ${formatSeconds(entry.seconds)}`;

            details.append(name, score, info);
            item.append(rank, details);
            this.leaderboardEntries.appendChild(item);
        });
    }

    showGameScreen() {
        this.gameScreen.classList.remove('hidden');
        this.leaderboardScreen.classList.add('hidden');
    }

    render() {
        const size = this.size;
        const walls = wallSet(size, this.walls);
        const goalSet = new Set(this.goals);
        const dead = deadSquares(size, walls, this.goals);
        const pct = 100 / size;
        const frag = document.createDocumentFragment();
        for (let i = 0; i < size * size; i++) {
            const cell = document.createElement('div');
            cell.className = 'cell' + (walls.has(i) ? ' wall' : goalSet.has(i) ? ' goal' : '');
            cell.style.left = (i % size) * pct + '%';
            cell.style.top = Math.floor(i / size) * pct + '%';
            cell.style.width = pct + '%';
            cell.style.height = pct + '%';
            frag.appendChild(cell);
        }
        if (this.hintGhost !== null && this.hintGhost >= 0) {
            const ghost = document.createElement('div');
            ghost.className = 'hint-ghost';
            ghost.style.left = (this.hintGhost % size) * pct + '%';
            ghost.style.top = Math.floor(this.hintGhost / size) * pct + '%';
            ghost.style.width = pct + '%';
            ghost.style.height = pct + '%';
            frag.appendChild(ghost);
        }
        let anyDead = false;
        for (const b of this.boxes) {
            const el = document.createElement('div');
            const isDead = dead.has(b);
            if (isDead) anyDead = true;
            el.className = 'box' + (goalSet.has(b) ? ' on-goal' : '') + (isDead ? ' dead' : '') + (b === this.hintBox ? ' hint' : '');
            el.style.left = (b % size) * pct + '%';
            el.style.top = Math.floor(b / size) * pct + '%';
            el.style.width = pct + '%';
            el.style.height = pct + '%';
            frag.appendChild(el);
        }
        const playerEl = document.createElement('div');
        playerEl.className = 'player';
        playerEl.style.left = (this.player % size) * pct + pct * 0.12 + '%';
        playerEl.style.top = Math.floor(this.player / size) * pct + pct * 0.12 + '%';
        playerEl.style.width = pct * 0.76 + '%';
        playerEl.style.height = pct * 0.76 + '%';
        frag.appendChild(playerEl);
        this.boardElement.replaceChildren(frag);
        this.deadlockWarning.textContent = anyDead && this.gameStatus === 'playing' ? t('deadlock') : '';
        this.pushesElement.textContent = this.pushes;
        this.walksElement.textContent = this.walks;
        this.parElement.textContent = this.par === null ? '-' : this.par;
        this.timeElement.textContent = formatSeconds(this.elapsedSeconds());
        this.hintCount.textContent = this.hintLeft;
        this.hintBtn.disabled = this.hintLeft <= 0 || this.gameStatus !== 'playing';
        this.undoBtn.disabled = this.history.length === 0 || this.gameStatus !== 'playing';
        this.statusElement.textContent = t('status', this.pushes, this.par === null ? '-' : this.par);
        this.renderBest();
    }

    saveGameState() {
        writeStorage('game', {
            mode: this.mode, size: this.size,
            walls: this.walls, goals: this.goals, boxes: this.boxes, player: this.player,
            par: this.par, solution: this.solution.map(p => [p.from, DIRS[p.dir].code]),
            initial: this.initial,
            pushes: this.pushes, moves: this.walks,
            gameStatus: this.gameStatus,
            baseSeconds: Math.floor(this.elapsedSeconds()),
            hintLeft: this.hintLeft,
            submitted: this.submitted
        });
    }
}

let game;
if (document.getElementById('board')) {
    document.addEventListener('DOMContentLoaded', () => {
        game = new SokobanGame();
    });
}

if ('serviceWorker' in navigator && /^https:|^http:\/\/localhost/.test(location.href)) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(error => console.warn('Service worker failed.', error));
    });
}
