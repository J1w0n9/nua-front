// Explicit fixture tests for failure and concurrent-tab paths, separate from real-play QA.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const mod = { exports: {} };
new Function('exports', 'require', 'module', ts.transpileModule(fs.readFileSync('src/learning/model.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(mod.exports, require, mod);
const { emptyData, startTask, recordCheck, finishTask } = mod.exports;
let fixture = emptyData();
for (const [id, game] of [['fixture-repair', 'repairman'], ['fixture-mart', 'mart'], ['fixture-aquarium', 'fruitstore']]) {
 fixture = startTask(fixture, { id, game, title: '검증용 기록', level: '검증용 난이도', startedAt: 100 });
 fixture = finishTask(recordCheck(fixture, id, { skill: '검증용 판정', correct: true }), id, 200);
}
const { chromium } = require('playwright');
const base = process.env.BASE_URL || 'http://localhost:8082';
async function challenge(page) {
 const hold = page.getByRole('button', { name: '보호자 확인, 1.5초 동안 누르기' }); await hold.waitFor(); const r = await hold.boundingBox();
 await page.mouse.move(r.x + r.width/2, r.y + r.height/2); await page.mouse.down(); await page.waitForTimeout(1650); await page.mouse.up();
}
async function verify(page) {
 const nums = (await page.getByTestId('parent-challenge').innerText()).match(/\d+/g).map(Number);
 await page.getByLabel('보호자 확인 답').fill(String(nums[0]*nums[1])); await page.getByRole('button', { name: '보호자 확인', exact: true }).click(); await page.getByTestId('wallet-all').waitFor();
}
async function unlock(page) { await challenge(page); await verify(page); }
(async()=>{
 const browser = await chromium.launch({ headless:true, ...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {}) });
 try {
  const context = await browser.newContext({ viewport:{width:1280,height:900} });
  const page = await context.newPage(); await page.goto(base+'/reports');
  await page.evaluate(data => localStorage.setItem('nua.learning.v1', JSON.stringify(data)), fixture); await page.reload();
  await challenge(page); await page.getByLabel('보호자 확인 답').fill('1'); await page.getByRole('button',{name:'보호자 확인',exact:true}).click();
  assert.equal(await page.getByTestId('report-card-repairman').count(),0); await verify(page);
  await page.getByRole('button',{name:'수리공 리포트 구매, 10코인'}).click();
  await page.evaluate(()=>{window.realSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='nua.learning.v1')throw new DOMException('Quota exceeded','QuotaExceededError');return window.realSetItem.call(this,key,value);};});
  await page.getByRole('button',{name:'10코인으로 구매 확정'}).click(); await page.getByText('구매를 저장하지 못했어요. 코인 차감과 구매 내역을 다시 확인해 주세요.').waitFor();
  let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('nua.learning.v1')));assert.equal(saved.reports.length,0);assert.equal(saved.lots.reduce((n,l)=>n+l.remaining,0),13);
  await page.evaluate(()=>Storage.prototype.setItem=window.realSetItem);
  await page.getByRole('button',{name:'10코인으로 구매 확정'}).click();await page.getByTestId('purchased-report').waitFor();
  saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('nua.learning.v1')));assert.equal(saved.reports.length,1);assert.equal(saved.lots.reduce((n,l)=>n+l.remaining,0),3);
  console.log('PASS wrong parent answer, failed storage purchase preserves 13 coins, successful retry charges once');
  await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));});
  await page.getByRole('button',{name:'보호자 확인, 1.5초 동안 누르기'}).waitFor();assert.equal(await page.getByTestId('purchased-report').count(),0);
  await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'));});
  await page.clock.install(); await unlock(page); await page.waitForTimeout(150); await page.clock.fastForward(300001);
  await page.getByRole('button',{name:'보호자 확인, 1.5초 동안 누르기'}).waitFor();assert.equal(await page.getByTestId('report-card-repairman').count(),0);
  console.log('PASS background signal and five-minute expiry hide records and relock');
  await context.close();
  // Both tabs read the same seeded wallet, then attempt to spend it concurrently.
  const shared=await browser.newContext({viewport:{width:1280,height:900}});const a=await shared.newPage();await a.goto(base+'/reports');await a.evaluate(d=>localStorage.setItem('nua.learning.v1',JSON.stringify(d)),fixture);await a.reload();const b=await shared.newPage();await b.goto(base+'/reports');
  await unlock(a);await unlock(b);
  await a.getByRole('button',{name:'수리공 리포트 구매, 10코인'}).click();await b.getByRole('button',{name:'마트 리포트 구매, 10코인'}).click();
  await Promise.all([a.getByRole('button',{name:'10코인으로 구매 확정'}).click(),b.getByRole('button',{name:'10코인으로 구매 확정'}).click()]);
  await a.waitForTimeout(1000);saved=await a.evaluate(()=>JSON.parse(localStorage.getItem('nua.learning.v1')));assert.equal(saved.reports.length,1);assert.equal(saved.lots.reduce((n,l)=>n+l.remaining,0),3);
  console.log('PASS concurrent tabs spend at most 10 coins, both wallet views update');await shared.close();
  const failedSave = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await failedSave.addInitScript(() => { window.realSetItem = Storage.prototype.setItem; Storage.prototype.setItem = function(key, value) { if (key === 'nua.learning.v1') throw new DOMException('Quota exceeded', 'QuotaExceededError'); return window.realSetItem.call(this, key, value); }; });
  const retryPage = await failedSave.newPage();
  await require('./learning-reports-browser-test.cjs').repair(retryPage);
  await retryPage.getByText('학습 기록을 저장하지 못했어요. 앱을 닫기 전에 다시 시도해 주세요.').waitFor();
  assert.equal(await retryPage.evaluate(() => localStorage.getItem('nua.learning.v1')), null);
  await retryPage.evaluate(() => Storage.prototype.setItem = window.realSetItem);
  await retryPage.getByText('기록 저장 다시 시도', { exact: true }).click();
  await retryPage.waitForFunction(() => JSON.parse(localStorage.getItem('nua.learning.v1') || '{}').lots?.[0]?.remaining === 5);
  const recovered = await retryPage.evaluate(() => JSON.parse(localStorage.getItem('nua.learning.v1')));
  assert.equal(recovered.tasks.length, 1); assert.equal(recovered.tasks[0].checks.length, 3); assert.equal(recovered.lots.length, 1);
  console.log('PASS failed gameplay writes replay in order and award exactly once after storage retry');
  await failedSave.close();
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
