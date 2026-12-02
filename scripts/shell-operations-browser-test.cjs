const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { session, names } = require('./shell-browser-helpers.cjs');

async function run(browser, mobile) {
  const { page, errors, button, press, stock, spot, floor, basket, drag, readOrder, deliver } = await session(browser, mobile);
  try {
  await page.goto((process.env.BASE_URL || 'http://localhost:8082') + '/games/fruitstore');
  for (let served = 0; served < 13; served++) {
    if (served % 3 === 0) {
      await page.getByTestId('shell-item-selection').waitFor();
      for (const kind of Object.keys(names).slice(0, Math.min(5, 1 + served / 3))) await press(page.getByTestId('choose-item-' + kind));
      await press(button('고른 물품으로 가게 시작'));
    }
    await page.getByTestId('fruitstore-screen-8').waitFor();
    const order = await readOrder();
    assert.equal(await page.locator('[data-testid^="aquarium-compartment-"]').count(), 6);
    let merges = 0, splits = 0;
    for (const [kind, quantity] of Object.entries(order)) {
      // Read visible stock, then choose the fewest bundles that can satisfy the
      // order, preferring no leftovers. Do not inject progress or game state.
      const options = await stock(kind).all();
      const labels = await Promise.all(options.map(el => el.getAttribute('aria-label')));
      const sizes = labels.map(label => Number(label.match(/, (\d+)개/)[1]));
      let plan, best = Infinity;
      for (let mask = 1; mask < 1 << sizes.length; mask++) {
        const indices = sizes.map((_, i) => i).filter(i => mask & (1 << i));
        const total = indices.reduce((n, i) => n + sizes[i], 0);
        const cost = (total - quantity) * 10 + indices.length;
        if (total >= quantity && cost < best) { best = cost; plan = { indices, total }; }
      }
      assert(plan, `solvable ${kind} x${quantity}`);
      let first = true;
      for (const index of plan.indices) {
        await drag(button(labels[index]), spot(first ? 0 : 1));
        if (!first) { await drag(floor(1), spot(0), true); merges++; }
        first = false;
      }
      for (let n = quantity; n < plan.total; n++) {
        await drag(floor(0).getByRole('button', { name: new RegExp(`^${names[kind]} 한 개 꺼내기 `) }).first(), spot(1));
        splits++;
      }
      assert.equal(await floor(0).getByRole('button', { name: new RegExp(`^${names[kind]} 한 개 꺼내기 `) }).count(), quantity);
      await drag(floor(0), await basket().count() ? basket() : page.getByTestId('empty-shell-basket'), true);
      assert.match(await basket().getAttribute('aria-label'), new RegExp(`${names[kind]} ${quantity}개`));
      if (await floor(1).count()) await drag(floor(1), page.getByTestId('shell-stock-shelf'), true);
    }
    if (served === 0) { assert.equal(merges, 0); assert.equal(splits, 0); }
    if (served === 1 || served === 2) { assert(merges >= 1); assert.equal(splits, 0); }
    if (served >= 3 && served < 6) { assert.equal(merges, 0); assert(splits >= 1); }
    if (served >= 6 && served < 9) { assert(merges >= 2); assert.equal(splits, 0); }
    if (served >= 9) { assert(merges >= 1); assert(splits >= (served >= 12 ? 2 : 1)); }
    if ([1, 3, 6, 9, 12].includes(served)) await page.screenshot({ path: `/private/tmp/nua-operations-${mobile ? 'mobile' : 'web'}-${served}.png` });
    await deliver();
    await page.getByTestId('order-feedback-correct').waitFor();
    await page.getByTestId('fruitstore-screen-24').waitFor();
    assert.equal(await page.getByTestId('shellstore-coins').innerText(), String((served % 3 + 1) * 3));
    console.log(`PASS ${mobile ? 'touch' : 'mouse'} customer ${served + 1}: ${merges} merges, ${splits} splits, correct delivery`);
  }
  assert.deepEqual(errors, []);
  } catch (error) {
    await page.screenshot({ path: `/private/tmp/nua-operations-failed-${mobile ? 'mobile' : 'web'}.png` });
    console.error(mobile ? 'touch' : 'mouse', await page.locator('[data-testid^="fruitstore-screen-"]').getAttribute('data-testid'), await page.locator('body').innerText());
    throw error;
  }
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH });
  try { await Promise.all([run(browser, false), run(browser, true)]); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
