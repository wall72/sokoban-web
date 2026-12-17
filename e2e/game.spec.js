const { test, expect } = require('@playwright/test');

// One box one push from its goal: player 27, box 28, goal 29 on an 8x8 board
// (row 3). One ArrowRight / dpad-right wins with 1 push.
const simpleGame = overrides => JSON.stringify({
    mode: 'normal', size: 8, walls: [], goals: [29], boxes: [28], player: 27,
    par: 1, solution: [[28, 'R']], initial: { boxes: [28], player: 27 },
    pushes: 0, moves: 0, gameStatus: 'playing', baseSeconds: 0,
    hintLeft: 3, submitted: true, ...overrides
});

const seed = (page, value) =>
    page.addInitScript(v => {
        if (!sessionStorage.getItem('seeded')) {
            localStorage.setItem('sokoban.game', v);
            sessionStorage.setItem('seeded', '1');
        }
    }, value);

test.beforeEach(async ({ page }) => {
    // The shipped config.js may point at the real leaderboard; tests must never read or write it.
    await page.route('**/config.js', route => route.fulfill({
        contentType: 'text/javascript',
        body: "window.SOKOBAN_CONFIG = { leaderboardApiUrl: '' };"
    }));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => msg.type() === 'error' && errors.push(msg.text()));
    test.info().errors = errors;
});

test.afterEach(() => {
    expect(test.info().errors).toEqual([]);
});

test('starts a new normal game from the puzzle bank', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.box')).toHaveCount(3);
    await expect(page.locator('.player')).toHaveCount(1);
    await expect(page.locator('#pushes')).toHaveText('0');
    await expect(page.locator('#time')).toHaveText('0:00');
    const par = Number(await page.locator('#par').textContent());
    expect(par).toBeGreaterThanOrEqual(6);
    expect(par).toBeLessThanOrEqual(9);
});

test('hard mode deals a 5-box par 12-15 puzzle', async ({ page }) => {
    await page.goto('/');
    await page.locator('.mode-btn[data-mode="hard"]').click();
    await expect(page.locator('.box')).toHaveCount(5);
    const par = Number(await page.locator('#par').textContent());
    expect(par).toBeGreaterThanOrEqual(12);
    expect(par).toBeLessThanOrEqual(15);
});

test('keyboard push wins and saves a record', async ({ page }) => {
    await seed(page, simpleGame());
    await page.goto('/');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#pushes')).toHaveText('1');
    await expect(page.locator('#nameForm')).toBeVisible();
    await page.locator('#playerName').fill('tester');
    await page.locator('#nameForm button[type="submit"]').click();
    await expect(page.locator('#leaderboardEntries')).toContainText('tester');
});

test('dpad walk, undo is unlimited, restart resets', async ({ page }) => {
    await seed(page, simpleGame());
    await page.goto('/');
    await page.locator('.dpad button[data-dir="0"]').click();
    await expect(page.locator('#walks')).toHaveText('1');
    await page.locator('#undoBtn').click();
    await expect(page.locator('#walks')).toHaveText('0');
    await page.locator('.dpad button[data-dir="3"]').click();
    await expect(page.locator('#nameForm')).toBeVisible();
});

test('hint highlights the next push and counts down', async ({ page }) => {
    await seed(page, simpleGame());
    await page.goto('/');
    await page.locator('#hintBtn').click();
    await expect(page.locator('.box.hint')).toHaveCount(1);
    await expect(page.locator('#hintCount')).toHaveText('2');
});

test('language toggle switches UI to Korean', async ({ page }) => {
    await page.goto('/');
    await page.locator('.lang-btn[data-lang="ko"]').first().click();
    await expect(page.locator('.mode-btn[data-mode="normal"]')).toHaveText('보통');
});
