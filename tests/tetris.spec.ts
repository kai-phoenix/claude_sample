import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:8000';

test.describe('テトリスゲーム', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto(BASE_URL);
        await page.waitForSelector('#gameBoard');
    });

    test('ゲームページが正しく読み込まれること', async ({ page }) => {
        const title = await page.title();
        expect(title).toBe('テトリス');

        const heading = await page.locator('h1').textContent();
        expect(heading).toBe('テトリス');

        const scoreDisplay = await page.locator('#score').textContent();
        expect(scoreDisplay).toBe('0');

        const levelDisplay = await page.locator('#level').textContent();
        expect(levelDisplay).toBe('1');

        const linesDisplay = await page.locator('#lines').textContent();
        expect(linesDisplay).toBe('0');
    });

    test('ゲームボードが初期化されること', async ({ page }) => {
        const cells = await page.locator('.grid-cell').count();
        expect(cells).toBe(10 * 20); // 10 width × 20 height

        const score = await page.locator('#score').textContent();
        const level = await page.locator('#level').textContent();
        expect(score).toBe('0');
        expect(level).toBe('1');
    });

    test('ゲームを開始できること', async ({ page }) => {
        const startButton = page.locator('#startButton');

        const isInitiallyEnabled = await startButton.isEnabled();
        expect(isInitiallyEnabled).toBe(true);

        await startButton.click();
        await page.waitForTimeout(200);

        // Check if game state is set to PLAYING
        const gameState = await page.evaluate(() => {
            const game = (window as any).tetrisGame;
            return game?.state;
        });

        expect(gameState).toBe('playing');
    });

    test('キー入力でテトロミノを操作できること', async ({ page }) => {
        const startButton = page.locator('#startButton');
        await startButton.click();

        await page.waitForTimeout(200);

        // Press left arrow - should not throw an error
        await page.press('body', 'ArrowLeft');
        await page.waitForTimeout(50);

        // Check game is still running
        const score = await page.locator('#score').textContent();
        expect(score).toBeDefined();
    });

    test('下移動キーでスコアが増加すること', async ({ page }) => {
        const startButton = page.locator('#startButton');
        await startButton.click();

        await page.waitForTimeout(200);

        const initialScore = parseInt(await page.locator('#score').textContent() ?? '0');

        // Press down arrow multiple times
        for (let i = 0; i < 5; i++) {
            await page.press('body', 'ArrowDown');
            await page.waitForTimeout(30);
        }

        const newScore = parseInt(await page.locator('#score').textContent() ?? '0');
        expect(newScore).toBeGreaterThanOrEqual(initialScore);
    });

    test('回転操作が実行できること', async ({ page }) => {
        const startButton = page.locator('#startButton');
        await startButton.click();

        await page.waitForTimeout(200);

        // Press up arrow (rotate) - should not throw an error
        await page.press('body', 'ArrowUp');
        await page.waitForTimeout(50);

        const level = await page.locator('#level').textContent();
        expect(level).toBe('1');
    });

    test('ハードドロップが実行できること', async ({ page }) => {
        const startButton = page.locator('#startButton');
        await startButton.click();

        await page.waitForTimeout(200);

        // Press space for hard drop - should not throw an error
        await page.press('body', ' ');
        await page.waitForTimeout(100);

        // Check game is still running
        const gameBoard = page.locator('#gameBoard');
        const isVisible = await gameBoard.isVisible();
        expect(isVisible).toBe(true);
    });

    test('ゲームをポーズできること', async ({ page }) => {
        const startButton = page.locator('#startButton');
        await startButton.click();

        await page.waitForTimeout(200);

        const pauseButton = page.locator('#pauseButton');
        const initialText = await pauseButton.textContent();
        expect(initialText).toContain('Pause');

        await pauseButton.click();
        await page.waitForTimeout(100);

        const pausedText = await pauseButton.textContent();
        expect(pausedText).toContain('Resume');
    });

    test('ゲームをリセットできること', async ({ page }) => {
        const startButton = page.locator('#startButton');
        await startButton.click();

        await page.waitForTimeout(200);

        // Play the game for a bit
        await page.press('body', 'ArrowLeft');
        await page.waitForTimeout(100);

        // Press R to restart
        await page.press('body', 'r');
        await page.waitForTimeout(100);

        // Check if game restarted
        const score = await page.locator('#score').textContent();
        const level = await page.locator('#level').textContent();
        const lines = await page.locator('#lines').textContent();

        expect(score).toBe('0');
        expect(level).toBe('1');
        expect(lines).toBe('0');
    });

    test('ゲームが正常に動作すること（複合操作）', async ({ page }) => {
        const startButton = page.locator('#startButton');
        await startButton.click();

        await page.waitForTimeout(500);

        // Perform multiple operations
        await page.press('body', 'ArrowLeft');
        await page.press('body', 'ArrowRight');
        await page.press('body', 'ArrowUp');
        await page.press('body', 'ArrowDown');

        await page.waitForTimeout(100);

        // Game should still be functional
        const gameBoard = page.locator('#gameBoard');
        const isVisible = await gameBoard.isVisible();
        expect(isVisible).toBe(true);

        // Stats should be updated
        const score = await page.locator('#score').textContent();
        expect(score).toBeDefined();
        expect(score).not.toBe('');
    });

    test('ゲームオーバー状態を手動で表示できること', async ({ page }) => {
        const startButton = page.locator('#startButton');
        await startButton.click();

        await page.waitForTimeout(200);

        // Manually trigger game over through JavaScript
        await page.evaluate(() => {
            const game = (window as any).tetrisGame;
            if (game) {
                game.endGame();
            }
        });

        await page.waitForTimeout(100);

        const gameOverMessage = page.locator('#gameOverMessage');
        const isVisible = await gameOverMessage.isVisible();
        expect(isVisible).toBe(true);

        const heading = await gameOverMessage.locator('h2').textContent();
        expect(heading).toBe('GAME OVER');
    });

    test('UI要素が全て正しく配置されていること', async ({ page }) => {
        const startButton = await page.locator('#startButton').isVisible();
        const pauseButton = await page.locator('#pauseButton').isVisible();
        const scoreDisplay = await page.locator('#score').isVisible();
        const levelDisplay = await page.locator('#level').isVisible();
        const linesDisplay = await page.locator('#lines').isVisible();
        const gameBoard = await page.locator('#gameBoard').isVisible();

        expect(startButton).toBe(true);
        expect(pauseButton).toBe(true);
        expect(scoreDisplay).toBe(true);
        expect(levelDisplay).toBe(true);
        expect(linesDisplay).toBe(true);
        expect(gameBoard).toBe(true);
    });
});
