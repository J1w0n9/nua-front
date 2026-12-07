const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { session } = require('./shell-browser-helpers.cjs');

async function run(browser, mobile) {
  const s = await session(browser, mobile);
  const { page, button, press, drag } = s;
  try {
    await s.start(['shell']);
    const order = await s.readOrder();
    await s.take('shell', order.shell);
    // Deliberately separate the host snapshot from its notification. This is a
    // lifecycle fault simulation, not a claim that Chrome naturally lost an event.
    // Orders, inventory, scene transitions and progress are never injected.
    await page.evaluate(() => {
      window.__counterVisibility = 'visible';
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => window.__counterVisibility });
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__counterVisibility === 'hidden' });
    });
    const activity = (value, notify) => page.evaluate(({ value, notify }) => {
      window.__counterVisibility = value;
      if (notify) document.dispatchEvent(new Event('visibilitychange'));
    }, { value, notify });
    const cases = [
      { name: 'missed resume notification', pause: true, resume: false },
      { name: 'normal pause and resume', pause: true, resume: true },
      { name: 'missed background notification', pause: false, resume: true },
    ];
    for (const [index, scenario] of cases.entries()) {
      await press(button('봉지 담기 완료'));
      await page.getByTestId('fruitstore-screen-12').waitFor();
      await activity('hidden', scenario.pause);
      await page.waitForTimeout(2200);
      assert.equal(await button('손님에게 건넬 봉지').count(), 0, 'never deliver while inactive');
      await activity('visible', scenario.resume);
      await button('손님에게 건넬 봉지').waitFor({ timeout: 6000 });
      console.log(`PASS ${mobile ? 'touch' : 'mouse'} ${scenario.name}`);
      if (index < cases.length - 1) {
        await drag(button('손님에게 건넬 봉지'), button('수족관 홈으로 돌아가기'));
        await button('봉지 담기 완료').waitFor();
      }
    }
    await drag(button('손님에게 건넬 봉지'), page.getByTestId('shell-delivery-target'));
    await page.getByTestId('order-feedback-correct').waitFor();
    await page.getByTestId('fruitstore-screen-24').waitFor();
    assert.deepEqual(s.errors, []);
    console.log(`PASS ${mobile ? 'touch' : 'mouse'} resumed delivery and reward`);
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH });
  try { await run(browser, false); await run(browser, true); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
