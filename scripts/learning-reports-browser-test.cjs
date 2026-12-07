// Real UI completion earns the coins used below. No progress or wallet injection.
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const resolve = Module._resolveFilename;
Module._resolveFilename = function(request, ...args) { return resolve.call(this, request.startsWith('@/') ? path.join(__dirname, '../src', request.slice(2)) : request, ...args); };
require.extensions['.ts'] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, file);
const { STAGES, buildPuzzle } = require('../src/games/repairman/game/stages.ts');
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { session } = require('./shell-browser-helpers.cjs');
const base = process.env.BASE_URL || 'http://localhost:8082';
async function unlock(page) {
  const hold = page.getByRole('button', { name: '보호자 확인, 1.5초 동안 누르기' });
  await hold.waitFor(); const r = await hold.boundingBox();
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down(); await page.waitForTimeout(1650); await page.mouse.up();
  const nums = (await page.getByTestId('parent-challenge').innerText()).match(/\d+/g).map(Number);
  await page.getByLabel('보호자 확인 답').fill(String(nums[0] * nums[1]));
  await page.getByRole('button', { name: '보호자 확인', exact: true }).click();
  await page.getByTestId('wallet-all').waitFor();
}
async function read(page) { return page.evaluate(() => JSON.parse(localStorage.getItem('nua.learning.v1'))); }
async function waitCoins(page, expected) { await page.waitForFunction(n => JSON.parse(localStorage.getItem('nua.learning.v1') || '{}').lots?.reduce((sum, l) => sum + l.remaining, 0) === n, expected); }
async function repair(page, enter = true) {
  if (enter) {
    await page.goto(base + '/games/repairman'); await page.getByText('1', { exact: true }).click(); await page.getByRole('button', { name: '시작', exact: true }).click();
  } else await page.getByRole('button', { name: '다시', exact: true }).click();
  const board = page.getByTestId('repairman-workbench'); await board.waitFor(); await page.waitForTimeout(1800);
  const box = await board.boundingBox(); const puzzle = buildPuzzle(STAGES[0], { width: Math.round(box.width), height: Math.round(box.height) });
  for (const piece of puzzle.pieces) {
    const r = await page.getByTestId('repair-piece-' + piece.id).boundingBox();
    await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down();
    await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2 - 45, { steps: 10 });
    await page.mouse.move(box.x + piece.slot.x + piece.width / 2, box.y + piece.slot.y + piece.height / 2, { steps: 25 });
    await page.mouse.up(); await page.waitForTimeout(500);
  }
  await page.getByTestId('repairman-complete').waitFor();
}
if (require.main === module) (async () => {
 const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
 try {
  const s = await session(browser, false); const p = s.page; const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(base + '/reports');
  assert.equal(await p.getByTestId('report-card-repairman').count(), 0, 'direct URL is gated');
  const hold = p.getByRole('button', { name: '보호자 확인, 1.5초 동안 누르기' }); await hold.click();
  assert.equal(await p.getByTestId('parent-challenge').count(), 0, 'short click is not enough');
  await unlock(p);
  assert(await p.getByRole('button', { name: '수리공 리포트 구매, 10코인' }).isDisabled());
  await repair(p); await waitCoins(p, 5); console.log('PASS repairman real assembly earns 5 coins');
  await p.goto(base + '/games/mart/stage/' + encodeURIComponent('우유'));
  await p.getByLabel('다음', { exact: true }).click();
  // One deliberate meaning error, then finish all three learning steps.
  const wrong = p.locator('[aria-label]').filter({ hasText: /^(오이|포도|두부|고기|자두|가지|치즈|사과|과자|배추|새우|바나나|토마토|고구마|요거트|당근|버섯|수박|설탕|달걀|밀가루|콩나물|양배추)$/ });
  if (await wrong.count()) await wrong.first().click();
  await p.getByLabel('우유', { exact: true }).click();
  await p.getByLabel('소리 듣기', { exact: true }).waitFor();
  await p.getByLabel('소리 듣기', { exact: true }).click();
  await p.getByLabel('우유', { exact: true }).click();
  await p.getByLabel('ㅇ', { exact: true }).waitFor();
  await p.getByLabel('ㅇ', { exact: true }).click(); await p.getByLabel('ㅠ', { exact: true }).click();
  await p.getByLabel('다음', { exact: true }).click(); await waitCoins(p, 10);
  assert.equal((await read(p)).tasks.filter(t => t.game === 'mart' && t.finishedAt).length, 1);
  console.log('PASS mart quizzes and jamo assembly earn 5 coins');
  await p.goto(base + '/games/fruitstore'); await s.chooseForCustomer(['shell']);
  const order = await s.readOrder(); await s.take('shell', order.shell); await s.deliver(); await waitCoins(p, 13);
  assert.equal((await read(p)).tasks.filter(t => t.game === 'fruitstore' && t.finishedAt).length, 1);
  console.log('PASS aquarium drag, delivery and reward earn 3 coins');
  await p.goto(base + '/reports'); await unlock(p);
  await p.getByRole('button', { name: '수리공 리포트 구매, 10코인' }).click();
  await p.getByRole('button', { name: '10코인으로 구매 확정' }).dblclick();
  await p.getByTestId('purchased-report').waitFor(); await waitCoins(p, 3);
  let data = await read(p); assert.equal(data.reports.length, 1); assert.deepEqual(data.lots.map(l => l.remaining), [0, 0, 3]);
  await p.screenshot({ path: '/private/tmp/nua-report-purchased.png', fullPage: true });
  await p.reload(); await unlock(p);
  await p.getByRole('button', { name: '수리공 보관 리포트 다시 보기' }).click(); await p.getByTestId('purchased-report').waitFor(); await waitCoins(p, 3);
  assert.equal((await read(p)).reports.length, 1); console.log('PASS FIFO purchase, double-click defense, reload and free reopen');
  await p.getByRole('button', { name: '보호자 화면 잠그기' }).click();
  assert.equal(await p.getByTestId('purchased-report').count(), 0); await unlock(p);
  await p.getByRole('button', { name: '← 홈으로' }).click();
  await p.getByRole('button', { name: '보호자 리포트, 공통 지갑 3코인' }).waitFor();
  await repair(p); await waitCoins(p, 8); await repair(p, false); await waitCoins(p, 13);
  await p.goto(base + '/reports'); await unlock(p);
  await p.getByRole('button', { name: '수리공 리포트 구매, 10코인' }).click(); await p.getByRole('button', { name: '10코인으로 구매 확정' }).click();
  await p.getByTestId('purchased-report').waitFor(); await waitCoins(p, 3); data = await read(p);
  assert.equal(data.reports.length, 2); assert.equal(data.reports[0].tasks.length, 1); assert.equal(data.reports[1].tasks.length, 3);
  assert.deepEqual(errors, []); console.log('PASS new learning creates a new report without changing old snapshot');
  await p.setViewportSize({ width: 390, height: 844 }); await p.screenshot({ path: '/private/tmp/nua-report-mobile.png', fullPage: true });
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
  await p.close();
 } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

module.exports = { repair, unlock };
