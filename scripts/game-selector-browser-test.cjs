const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const titles = ['수리공', '마트', '꼬마 수족관'];
const mod = value => (value % titles.length + titles.length) % titles.length;

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  try {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 852, height: 393 }]) {
      const touch = viewport.width < 900;
      const page = await browser.newPage({ viewport, hasTouch: touch });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(process.env.BASE_URL || 'http://localhost:8082');
      await page.getByRole('button', { name: '소개 건너뛰고 게임 선택', exact: true }).click();
      await page.getByTestId('selector-mascot').waitFor();
      const card = index => page.getByRole('button', { name: titles[mod(index)], exact: true });
      const press = (x, y) => touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
      let current = 0;
      for (const direction of [-1, 1]) {
        for (let step = 0; step < 7; step++) {
          const next = current + direction;
          const target = card(next);
          const rect = await target.boundingBox();
          const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
          // Capture rendered motion, not just the final modulo index: the old bug
          // ended on the correct game but travelled the wrong way around the ring.
          await target.evaluate(el => {
            window.selectorTrace = [];
            const started = performance.now();
            const sample = () => {
              const rect = el.getBoundingClientRect();
              window.selectorTrace.push(rect.x + rect.width / 2);
              if (performance.now() - started < 500) requestAnimationFrame(sample);
            };
            sample();
          });
          await press(x, y);
          await page.waitForTimeout(1100);
          const trace = await page.evaluate(() => window.selectorTrace);
          const firstMovement = trace.find(value => Math.abs(value - x) > 2);
          assert.notEqual(firstMovement, undefined, 'side card moves');
          assert((firstMovement - x) * direction < 0, `card ${titles[mod(next)]} moves toward center in direction ${direction}`);
          const settled = await target.boundingBox();
          assert(Math.abs(settled.x + settled.width / 2 - viewport.width / 2) < 2, 'selected card settles in center');
          assert.equal(new URL(page.url()).pathname, '/', 'side taps do not enter a game');
          current = next;
        }
      }
      // Arrow input and side-card input share the same continuous position.
      for (let step = 0; step < 4; step++) {
        await page.getByRole('button', { name: '이전 게임', exact: true }).click();
        current--;
        await page.waitForTimeout(1100);
      }
      const target = card(current + 1);
      const rect = await target.boundingBox();
      await press(rect.x + rect.width / 2, rect.y + rect.height / 2);
      await page.waitForTimeout(60);
      // Tap the moving card a second time at its visible location.
      const moving = await target.boundingBox();
      await press(moving.x + moving.width / 2, moving.y + moving.height / 2);
      await page.waitForTimeout(1100);
      assert.equal(new URL(page.url()).pathname, '/', 'double tap while moving does not launch');
      current++;
      // Repeated taps at each side's fixed screen position must remain navigation.
      for (const direction of [-1, 1]) {
        const side = await card(current + direction).boundingBox();
        const x = side.x + side.width / 2, y = side.y + side.height / 2;
        for (let tap = 0; tap < 12; tap++) { await press(x, y); await page.waitForTimeout(100); }
        await page.waitForTimeout(1100);
        assert.equal(new URL(page.url()).pathname, '/', 'rapid side taps stay on selector');
        const centers = await Promise.all(titles.map(async (_, i) => {
          const bounds = await card(i).boundingBox();
          return Math.abs(bounds.x + bounds.width / 2 - viewport.width / 2);
        }));
        current = centers.indexOf(Math.min(...centers));
        assert(centers[current] < 2, 'rapid input settles on a game');
      }
      await card(current).click();
      await page.waitForURL(url => url.pathname.startsWith('/games/'));
      assert.deepEqual(errors, []);
      console.log(`PASS ${viewport.width}x${viewport.height}: left/right repeated wraps, arrows, double tap, rapid side taps, center entry`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
