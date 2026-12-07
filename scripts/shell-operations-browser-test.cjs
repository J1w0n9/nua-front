const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { session, names } = require('./shell-browser-helpers.cjs');

async function run(browser, mobile) {
  const { page, errors, button, press, stock, spot, floor, basket, drag, readOrder, deliver, chooseForCustomer } = await session(browser, mobile);
  try {
  await page.goto((process.env.BASE_URL || 'http://localhost:8082') + '/games/fruitstore');
  const history = [];
  for (let served = 0; served < Number((mobile ? process.env.MOBILE_CUSTOMER_LIMIT : process.env.CUSTOMER_LIMIT) || process.env.CUSTOMER_LIMIT || 13); served++) {
    await chooseForCustomer(Object.keys(names).slice(0, Math.min(5, 1 + Math.floor(served / 3))));
    const order = await readOrder();
    const last = history.at(-1);
    if (last) { assert.notDeepEqual(order, last); for (const kind of Object.keys(order)) if(last[kind]) assert.notEqual(order[kind], last[kind]); }
    if (served < 3) assert.equal(Object.keys(order).length, 1);
    if (served === 3 || served === 4) assert.equal(Object.keys(order).length, 1);
    if (served === 4) assert.notDeepEqual(Object.keys(order), Object.keys(last));
    if (served === 5) assert.equal(Object.keys(order).length, 2);
    history.push(order);
    assert.equal(await page.locator('[data-testid^="aquarium-compartment-"]').count(), 6);
    if (served === 0) await page.screenshot({ path: `/private/tmp/nua-random-stock-${mobile ? 'mobile' : 'web'}.png` });
    let merges = 0, splits = 0;
    for (const [kind, quantity] of Object.entries(order)) {
      // Read visible stock, then choose the fewest bundles that can satisfy the
      // order, preferring no leftovers. Do not inject progress or game state.
      const options = await stock(kind).all();
      const labels = await Promise.all(options.map(el => el.getAttribute('aria-label')));
      const sizes = labels.map(label => Number(label.match(/, (\d+)개/)[1]));
      if (served === 0) assert.deepEqual([...new Set(sizes)].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6].filter(size => size !== quantity));
      assert(sizes.every(size => size !== quantity), `no exact ${kind} bundle for order ${quantity}`);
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
    assert(merges + splits > 0, 'every order requires combining or splitting');
    if (served === 0) await page.screenshot({ path: `/private/tmp/nua-no-exact-${mobile ? 'mobile' : 'web'}.png` });
    await deliver();
    await page.getByTestId('order-feedback-correct').waitFor();
    await page.getByTestId('fruitstore-screen-24').waitFor();
    assert.equal(await page.getByTestId('shellstore-coins').innerText(), String((served % 3 + 1) * 3));
    console.log(`PASS ${mobile ? 'touch' : 'mouse'} customer ${served + 1} ${JSON.stringify(order)}: ${merges} merges, ${splits} splits, correct delivery`);
  }
  assert.deepEqual(errors, []);
  } catch (error) {
    await page.screenshot({ path: `/private/tmp/nua-operations-failed-${mobile ? 'mobile' : 'web'}.png` });
    console.error('browser visibility', await page.evaluate(() => ({ hidden: document.hidden, visibility: document.visibilityState })));
    console.error(mobile ? 'touch' : 'mouse', await page.locator('[data-testid^="fruitstore-screen-"]').getAttribute('data-testid'), await page.locator('body').innerText());
    throw error;
  }
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH });
  try { await run(browser, false); await run(browser, true); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
