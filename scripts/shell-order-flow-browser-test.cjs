const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { session } = require('./shell-browser-helpers.cjs');

async function run(browser, mobile, reduced = false) {
  const { page, errors, button, press, waitSelection, chooseForCustomer, readOrder, take, deliver } = await session(browser, mobile);
  if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  const tag = `${mobile ? 'mobile' : 'web'}${reduced ? '-reduced' : ''}`;
  // Record actual frames, including the first frame before protocol polling catches up.
  await page.addInitScript(() => {
    window.flowFrames = [];
    const sample = () => {
      const stage = document.querySelector('[data-testid^="fruitstore-screen-"]');
      const paper = stage?.querySelector('[data-testid="shell-order-paper"]');
      const selection = stage?.querySelector('[data-testid="shell-selection-notebook"]');
      if (stage) window.flowFrames.push({ scene: stage.dataset.testid, x: paper?.getBoundingClientRect().x, selection: !!selection, contents: !!stage.querySelector('[data-testid="shell-order-contents"]') });
      requestAnimationFrame(sample);
    }; requestAnimationFrame(sample);
  });
  try {
    await page.goto((process.env.BASE_URL || 'http://localhost:8082') + '/games/fruitstore');
    await press(page.getByTestId('aquarium-stage-1'));
    await page.getByTestId('fruitstore-screen-1').waitFor();
    assert.equal(await page.getByTestId('shell-item-selection').count(), 0);
    await page.getByTestId('shop-dialogue-customer').waitFor();
    assert.equal(await page.getByTestId('shop-dialogue-customer').innerText(), '안녕!');
    await page.getByTestId('fruitstore-screen-2').waitFor();
    assert.equal(await page.getByTestId('shop-dialogue-cashier').innerText(), '어서 와!');
    assert.equal(await page.getByTestId('shell-order-paper').count(), 0);
    await page.getByTestId('fruitstore-screen--2').waitFor();
    assert.match(await page.getByTestId('shop-dialogue-cashier').innerText(), /어떤 물고기를/);
    await waitSelection();
    assert(await button('고른 물품 주문서 건네기').isDisabled());
    assert.equal(await page.getByTestId('choose-item-pufferfish').getAttribute('aria-disabled'), 'true');
    await page.waitForTimeout(3500);
    assert(await page.getByTestId('shell-item-selection').isVisible(), 'selection never auto-advances');
    const frame = await page.getByTestId('shell-selection-notebook').boundingBox();
    for (const card of await page.locator('[data-testid^="choose-item-"]').all()) {
      const r = await card.boundingBox();
      assert(r.x >= frame.x && r.y >= frame.y && r.x + r.width <= frame.x + frame.width && r.y + r.height <= frame.y + frame.height);
      assert(r.width >= 44 && r.height >= 44);
    }
    await page.screenshot({ path: `/private/tmp/nua-order-flow-${tag}-selection.png` });
    await press(page.getByTestId('choose-item-shell'));
    await press(button('고른 물품 주문서 건네기'));
    await page.getByTestId('shell-selection-closing').waitFor();
    await page.getByTestId('fruitstore-screen--3').waitFor();
    assert.equal(await page.getByTestId('shell-order-contents').count(), 0);
    await page.getByTestId('fruitstore-screen-3').waitFor();
    assert.equal(await page.getByTestId('shop-dialogue-cashier').innerText(), '주문 받았어!');
    assert.equal(await page.getByTestId('shell-order-contents').count(), 0);
    const frames = await page.evaluate(() => window.flowFrames);
    if (!reduced) {
      for (const [scene, direction] of [['fruitstore-screen--2', 1], ['fruitstore-screen--3', -1]]) {
        const xs = frames.filter(f => f.scene === scene && f.x !== undefined).map(f => f.x);
        assert(xs.length > 10);
        assert((xs.at(-1) - xs[0]) * direction > 70, `${scene}: notebook travels in the correct direction`);
      }
    }
    assert(frames.filter(f => ['fruitstore-screen-1', 'fruitstore-screen-2', 'fruitstore-screen--2', 'fruitstore-screen--3'].includes(f.scene)).every(f => !f.contents && !f.selection));
    await page.getByTestId('shell-order-contents').waitFor();
    await page.getByTestId('fruitstore-screen-8').waitFor();
    if (!reduced) {
      for (let customer = 0; customer < 3; customer++) {
        if (customer) await chooseForCustomer(['shell']);
        await take('shell', (await readOrder()).shell);
        await deliver();
        await page.getByTestId('order-feedback-correct').waitFor();
        await page.getByTestId('fruitstore-screen-24').waitFor();
        console.log(`PASS ${tag}: customer ${customer + 1} completed`);
      }
      await waitSelection();
      assert.notEqual(await page.getByTestId('choose-item-shell').getAttribute('aria-checked'), 'true');
      assert(await button('고른 물품 주문서 건네기').isDisabled());
      assert.notEqual(await page.getByTestId('choose-item-pufferfish').getAttribute('aria-disabled'), 'true');
      await chooseForCustomer(['pufferfish']);
      const order = await readOrder();
      assert.deepEqual(Object.keys(order), ['pufferfish']);
      await take('pufferfish', order.pufferfish);
      await deliver(); await page.getByTestId('order-feedback-correct').waitFor();
      await page.getByTestId('fruitstore-screen-24').waitFor();
      await waitSelection();
      assert.notEqual(await page.getByTestId('choose-item-pufferfish').getAttribute('aria-checked'), 'true');
      assert(await button('고른 물품 주문서 건네기').isDisabled());
      await chooseForCustomer(['shell']);
      assert.deepEqual(Object.keys(await readOrder()), ['shell']);
    }
    assert.deepEqual(errors, []);
    console.log(`PASS ${tag}: greetings, offer, paused selection, close and return, concealed quantities, ${reduced ? 'reduced motion' : 'real delivery, unlock and fresh selection for each guest'}`);
  } catch (error) {
    await page.screenshot({ path: `/private/tmp/nua-order-flow-${tag}-failed.png` });
    console.error(tag, await page.locator('body').innerText()); throw error;
  } finally { await page.close(); }
}
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH });
  try { await Promise.all([run(browser, false), run(browser, true)]); await run(browser, true, true); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
