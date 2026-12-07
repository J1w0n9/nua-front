const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { session } = require('./shell-browser-helpers.cjs');

async function run(browser, mobile) {
  const s = await session(browser, mobile);
  const { page, button, press, drag } = s;
  // Inject only a missed browser callback, never game progress or inventory.
  await page.addInitScript(() => {
    const original = window.setTimeout;
    window.__dropArrivalTimer = false;
    window.__droppedArrivalTimers = 0;
    window.setTimeout = function (callback, delay, ...args) {
      if (window.__dropArrivalTimer && delay === 1800 && document.querySelector('[data-testid="fruitstore-screen-12"]')) {
        window.__dropArrivalTimer = false;
        window.__droppedArrivalTimers++;
        return original(() => {}, delay);
      }
      return original(callback, delay, ...args);
    };
  });
  try {
    await s.start(['shell']);
    const order = await s.readOrder();
    await s.take('shell', order.shell);
    for (let cycle = 0; cycle < 8; cycle++) {
      const missedTimer = cycle % 2 === 0;
      await page.evaluate(drop => {
        window.__dropArrivalTimer = drop;
        window.__counterTimes = {};
        window.__counterObserver = new MutationObserver(() => {
          for (const scene of [12, 13]) if (document.querySelector(`[data-testid="fruitstore-screen-${scene}"]`) && !window.__counterTimes[scene]) window.__counterTimes[scene] = performance.now();
        });
        window.__counterObserver.observe(document.body, { subtree: true, attributes: true, childList: true, attributeFilter: ['data-testid'] });
      }, missedTimer);
      await press(button('봉지 담기 완료'));
      await page.getByTestId('fruitstore-screen-12').waitFor();
      if (!mobile && cycle === 1) {
        await press(button('주문서 다시 보기'));
        await page.getByTestId('shell-order-contents').waitFor();
        await page.waitForTimeout(2100);
        assert.equal(await button('손님에게 건넬 봉지').count(), 0, 'order review pauses both completion paths');
        await press(page.getByRole('button', { name: /주문 확인$/ }));
      }
      if (!mobile && cycle === 3) {
        await page.setViewportSize({ width: 600, height: 900 });
        await page.setViewportSize({ width: 1440, height: 900 });
      }
      await button('손님에게 건넬 봉지').waitFor({ timeout: 8000 });
      const elapsed = await page.evaluate(() => { window.__counterObserver.disconnect(); return window.__counterTimes[13] - window.__counterTimes[12]; });
      assert(elapsed >= 1750, `arrival animation and pause last ${elapsed} ms`);
      assert.equal(await page.evaluate(() => window.__droppedArrivalTimers), Math.floor(cycle / 2) + 1);
      console.log(`PASS ${mobile ? 'touch' : 'mouse'} counter ${cycle + 1}: ${missedTimer ? 'missed timeout recovered' : 'normal transition'}`);
      if (cycle < 7) {
        await drag(button('손님에게 건넬 봉지'), button('게임 선택으로 돌아가기'));
        await button('봉지 담기 완료').waitFor();
      }
    }
    await drag(button('손님에게 건넬 봉지'), page.getByTestId('shell-delivery-target'));
    await page.getByTestId('order-feedback-correct').waitFor();
    await page.getByTestId('fruitstore-screen-24').waitFor();
    assert.deepEqual(s.errors, []);
    console.log(`PASS ${mobile ? 'touch' : 'mouse'} delivery and reward`);
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH });
  try { await run(browser, false); await run(browser, true); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
