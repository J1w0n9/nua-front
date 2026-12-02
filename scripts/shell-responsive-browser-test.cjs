const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {session}=require('./shell-browser-helpers.cjs');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});try{
 for(const mobile of [false,true]){
  const {page,errors,button,press,spot,floor,basket,stock,drag,start,take,deliver,readOrder}=await session(browser,mobile);
  await start(['shell','pufferfish','clownfish']);const order=await readOrder();
  // Different kinds cannot share a floor slot, either as a whole bundle or one item.
  await drag(stock('shell').first(),spot(0));const original=await floor(0).getAttribute('aria-label');
  const pufferPacks=await stock('pufferfish').count();await drag(stock('pufferfish').first(),spot(0));assert.equal(await floor(0).getAttribute('aria-label'),original);assert.equal(await stock('pufferfish').count(),pufferPacks);
  await drag(stock('pufferfish').first(),spot(1));await drag(floor(1),spot(0),true);assert.equal(await floor(0).getAttribute('aria-label'),original);
  await drag(page.getByRole('button',{name:/^복어 한 개 꺼내기 /}).first(),spot(0));assert.equal(await floor(0).getAttribute('aria-label'),original);
  for(const slot of [0,1])await drag(floor(slot),page.getByTestId('shell-stock-shelf'),true);
  // Same total, wrong composition -> retain items -> correct with individual drags.
  await take('shell',order.shell+1);await take('clownfish',order.clownfish);await deliver();
  await page.getByTestId('order-feedback-excess').waitFor();assert.match(await page.getByTestId('order-feedback-excess').getAttribute('aria-label'),/조개 1개 빼 주세요, 복어 1개 더 담아 주세요/);
  await basket().waitFor();await drag(basket(),spot(0));
  for(const slot of [0,1])await floor(slot).waitFor();
  await drag(page.getByRole('button',{name:/^조개 한 개 꺼내기 /}).first(),page.getByTestId('shell-stock-shelf'));
  await take('pufferfish',order.pufferfish,3);
  for(const slot of [0,1])await drag(floor(slot),await basket().count()?basket():page.getByTestId('empty-shell-basket'),true);
  await button(`봉지 조개 ${order.shell}개, 복어 ${order.pufferfish}개, 니모 ${order.clownfish}개 꺼내기`).waitFor();
  if(!mobile){await page.setViewportSize({width:390,height:844});await page.getByTestId('shellstore-portrait').waitFor();await basket().waitFor();await page.setViewportSize({width:1440,height:900});await page.getByTestId('shellstore-wide').waitFor();}
  await deliver();await page.getByTestId('order-feedback-correct').waitFor();await page.getByTestId('fruitstore-screen-24').waitFor();
  await page.getByTestId('fruitstore-screen-5').waitFor();assert.match(await page.getByTestId('shell-order-contents').getAttribute('aria-label'),/조개 2개, 복어 5개, 니모 2개/);
  assert.deepEqual(errors,[]);console.log(`PASS ${mobile?'touch':'mouse'}: reject mixed stack, split large bundle, return stock, wrong order, correction, resize, reward and next order`);await page.close();
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
