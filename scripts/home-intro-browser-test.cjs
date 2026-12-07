const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const out = path.join(require('node:os').tmpdir(), 'nua-home-intro');
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  try {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 852, height: 393 }]) {
      const page = await browser.newPage({ viewport, hasTouch: viewport.width < 900 });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(process.env.BASE_URL || 'http://localhost:8082');
      for (const id of ['repairman', 'mart', 'fruitstore']) {
        const slide = page.getByTestId(`home-intro-${id}`);
        await slide.waitFor();
        assert.equal(await page.getByRole('button', { name: '다음 게임', exact: true }).count(), 0);
        await page.waitForTimeout(650);
        const bounds = await slide.boundingBox();
        assert(bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= viewport.width + 1 && bounds.y + bounds.height <= viewport.height + 1, `${id} fits ${viewport.width}`);
        await page.screenshot({ path: path.join(out, `${viewport.width}-${id}.png`) });
      }
      await page.getByRole('button', { name: '다음 게임', exact: true }).waitFor();
      assert.equal(await page.getByTestId('home-game-intro').count(), 0);
      // The normal carousel remains usable, and returning from a game does not replay.
      await page.getByRole('button', { name: '다음 게임', exact: true }).click();
      await page.getByRole('button', { name: '다음 게임', exact: true }).click();
      await page.waitForTimeout(750);
      await page.getByRole('button', { name: '꼬마 수족관', exact: true }).click();
      await page.getByTestId('aquarium-stage-1').click();
      await page.getByTestId('shell-item-selection').waitFor();
      await page.getByRole('button', { name: '수족관 홈으로 돌아가기', exact: true }).click();
      await page.getByRole('button', { name: '게임 선택으로 돌아가기', exact: true }).click();
      await page.getByTestId('selector-mascot').waitFor();
      assert.equal(await page.getByTestId('home-game-intro').count(), 0);
      assert.deepEqual(errors, []);
      console.log(`PASS ${viewport.width}×${viewport.height}: three introductions, auto finish, game entry and no replay`);
      await page.close();
    }
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    await page.goto(process.env.BASE_URL || 'http://localhost:8082');
    const first = page.getByTestId('home-intro-repairman');
    await first.waitFor();
    await page.waitForTimeout(700);
    assert.equal(await first.evaluate(el => getComputedStyle(el).opacity), '1');
    // Exercise the visibility event used by React Native Web's AppState adapter.
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(3000);
    assert(await first.isVisible());
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.getByTestId('home-intro-mart').waitFor({ timeout: 3000 });
    const skip = page.getByRole('button', { name: '소개 건너뛰고 게임 선택', exact: true });
    await skip.focus();
    await page.keyboard.press('Enter');
    await page.getByTestId('selector-mascot').waitFor();
    assert.equal(await page.getByTestId('home-game-intro').count(), 0);
    await page.waitForTimeout(2500);
    assert(await page.getByTestId('selector-mascot').isVisible());
    console.log('PASS reduced motion, background pause/resume, keyboard skip and timer cleanup');
    await page.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
