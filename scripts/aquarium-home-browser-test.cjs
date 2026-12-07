const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { session } = require('./shell-browser-helpers.cjs');
const base = process.env.BASE_URL || 'http://localhost:8082';
const read = page => page.evaluate(() => JSON.parse(localStorage.getItem('nua.learning.v1') || '{}'));
async function capture(page, path) {
 await page.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
 await page.waitForTimeout(200);
 await page.screenshot({ path });
}

(async () => {
 const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH });
 try {
  for(const mobile of [false, true]) {
   const s = await session(browser, mobile);
   const { page, press, button } = s;
   await page.goto(base + '/games/fruitstore');
   await page.getByTestId('aquarium-home').waitFor();
   assert.equal(await page.locator('[data-testid^="aquarium-stage-"]').count(), 5);
   assert(await page.getByTestId('aquarium-stage-2').isDisabled());
   await page.waitForTimeout(3000);
   assert.equal(await page.getByTestId('shell-item-selection').count(), 0, 'home does not run game timers');
   await capture(page, `/private/tmp/nua-aquarium-home-${mobile ? 'mobile' : 'web'}.png`);
   await s.chooseForCustomer(['shell']);
   const order = await s.readOrder();
   await s.take('shell', 1);
   await s.drag(s.stock('shell').first(),s.spot(1));
   const floor = await s.floor(1).getAttribute('aria-label');
   const bag = await s.basket().getAttribute('aria-label');
   const records = await read(page);
   const taskId = records.tasks.at(-1).id;
   await press(button('수족관 홈으로 돌아가기'));
   await page.getByTestId('aquarium-home').waitFor();
   assert.match(await page.getByTestId('aquarium-stage-1').getAttribute('aria-label'), /이어하기/);
   await page.waitForTimeout(2500);
   await press(page.getByTestId('aquarium-stage-1'));
   await s.stock('shell').first().waitFor();
   assert.deepEqual(await s.readOrder(), order, 'same order after resume');
   assert.equal(await s.basket().getAttribute('aria-label'), bag, 'bag survives home');
   assert.equal(await s.floor(1).getAttribute('aria-label'), floor, 'floor bundle survives home');
   await s.drag(s.floor(1),page.getByTestId('shell-stock-shelf'),true);
   assert.equal((await read(page)).tasks.at(-1).id, taskId, 'resume keeps task ID');
   await s.take('shell', order.shell - 1); await s.deliver();
   await page.waitForFunction(() => JSON.parse(localStorage.getItem('nua.learning.v1')).lots?.length === 1);
   assert.equal((await read(page)).lots[0].earned, 3);
   await press(button('수족관 홈으로 돌아가기'));
   assert.match(await page.getByTestId('aquarium-stage-1').getAttribute('aria-label'), /손님 1\/3/);
   // Leave through the app and re-enter without reloading: paused scene and progress survive.
   await press(button('게임 선택으로 돌아가기'));
   await page.waitForURL(url => url.pathname === '/');
   const skip = button('소개 건너뛰고 게임 선택');
   if(await skip.count()) await press(skip);
   await page.getByTestId('selector-mascot').waitFor();
   for(let i=0;i<2;i++){await press(button('다음 게임'));await page.waitForTimeout(700);}
   await press(button('꼬마 수족관'));
   await page.getByTestId('aquarium-home').waitFor();
   assert.match(await page.getByTestId('aquarium-stage-1').getAttribute('aria-label'), /손님 1\/3/);
   assert.equal((await read(page)).lots.length,1);
   if(!mobile) {
    for(let guest=1;guest<3;guest++) {
     await s.chooseForCustomer(['shell']); const next=await s.readOrder(); await s.take('shell',next.shell);await s.deliver();
     await page.waitForFunction(n=>JSON.parse(localStorage.getItem('nua.learning.v1')).lots.length===n,guest+1);
    }
    await page.getByTestId('aquarium-home').waitFor();
    assert.match(await page.getByTestId('aquarium-stage-1').getAttribute('aria-label'), /다시 하기, 손님 3\/3/);
    assert(!await page.getByTestId('aquarium-stage-2').isDisabled());
    assert(await page.getByTestId('aquarium-stage-3').isDisabled());
    await press(page.getByTestId('aquarium-stage-2'));
    await s.chooseForCustomer(['pufferfish']);
    const stageTwoOrder=await s.readOrder();assert(stageTwoOrder.pufferfish > 0);
    await press(button('수족관 홈으로 돌아가기'));
    await press(page.getByTestId('aquarium-stage-1'));
    await s.waitSelection();assert(await page.getByTestId('choose-item-pufferfish').isDisabled(), 'replay uses first-stage difficulty');
    await press(button('수족관 홈으로 돌아가기'));
    assert(!await page.getByTestId('aquarium-stage-2').isDisabled(), 'replay never relocks later stages');
    await press(page.getByTestId('aquarium-stage-2'));await s.stock('pufferfish').first().waitFor();
    assert.deepEqual(await s.readOrder(),stageTwoOrder,'another stage keeps its paused order');
    await press(button('수족관 홈으로 돌아가기'));
    await capture(page, '/private/tmp/nua-aquarium-home-unlocked.png');
   }
   assert.deepEqual(s.errors,[]);
   console.log(`PASS ${mobile?'touch':'mouse'}: home, locks, pause/resume order and bag, task identity, reward once, exit and re-entry${mobile?'':', three guests unlock stage 2, replay and independent paused stages'}`);
   await page.close();
  }
 } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
