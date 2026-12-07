const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {session,names}=require('./shell-browser-helpers.cjs');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});try{
 for(const mobile of process.env.TOUCH_ONLY ? [true] : [false,true]){
  const {page,errors,button,press,spot,floor,basket,stock,drag,start,take,deliver,readOrder,chooseForCustomer}=await session(browser,mobile);
  try {
  await start(['shell','pufferfish']);const order=await readOrder();
  assert.deepEqual(Object.keys(order),['shell','pufferfish']);
  for(const kind of Object.keys(order)) {
   assert.equal(await stock(kind).count(),3,'each selected kind gets three compartments');
   for(const pack of await stock(kind).all())assert.notEqual(Number((await pack.getAttribute('aria-label')).match(/, (\d+)개/)[1]),order[kind]);
  }
  const fishButtons=stock().getByRole('button',{name:/한 개 꺼내기 /});
  const boxes=await fishButtons.evaluateAll(items=>items.map(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height})));
  assert(boxes.every(b=>Math.abs(b.width-boxes[0].width)<.1&&Math.abs(b.height-boxes[0].height)<.1),'identical icon sizes across all bundles');
  await page.screenshot({path:`/private/tmp/nua-mixed-stock-${mobile?'mobile':'web'}.png`});
  const initialLabels=await stock().evaluateAll(items=>items.map(el=>el.getAttribute('aria-label')));
  const bagTarget=async()=>await basket().count()?basket():page.getByTestId('empty-shell-basket');
  const one=kind=>stock(kind).first().getByRole('button',{name:new RegExp(`^${names[kind]} 한 개 꺼내기 `)}).first();
  // Direct individual and whole-pack drags both land inside the bag.
  await drag(one('shell'),await bagTarget());assert.match(await basket().getAttribute('aria-label'),/조개 1개/);
  const pufferPack=stock('pufferfish').first(),pufferCount=Number((await pufferPack.getAttribute('aria-label')).match(/, (\d+)개/)[1]);
  await drag(pufferPack,basket());assert.match(await basket().getAttribute('aria-label'),new RegExp(`복어 ${pufferCount}개`));
  await drag(basket(),spot(0));assert.match(await floor(0).getAttribute('aria-label'),/조개 1개/);assert.match(await floor(0).getAttribute('aria-label'),/복어/);
  await drag(one('shell'),spot(0));assert.match(await floor(0).getAttribute('aria-label'),/조개 2개/);
  await drag(stock('pufferfish').first(),spot(1));await drag(floor(1),spot(0),true);assert.equal(await floor(1).count(),0);
  // Split a fish back out of a mixed bundle, then return all contents to stock.
  await drag(floor(0).getByRole('button',{name:/^조개 한 개 꺼내기 /}).first(),await bagTarget());
  await drag(basket(),spot(0));await drag(floor(0),page.getByTestId('shell-stock-shelf'),true);
  assert.deepEqual(await stock().evaluateAll(items=>items.map(el=>el.getAttribute('aria-label'))),initialLabels,'all individual IDs restored');
  // Same total but wrong composition, followed by correction of the mixed bag.
  await take('shell',order.shell-1);await take('pufferfish',order.pufferfish+1);await deliver();
  await page.getByTestId('order-feedback-excess').waitFor();
  const feedback=await page.getByTestId('order-feedback-excess').getAttribute('aria-label');
  assert(feedback.includes('복어 1개 빼 주세요'));assert(feedback.includes('조개 1개 더 담아 주세요'));
  await basket().waitFor();await drag(basket(),spot(0));
  await drag(floor(0).getByRole('button',{name:/^복어 한 개 꺼내기 /}).first(),page.getByTestId('shell-stock-shelf'));
  await drag(floor(0),await bagTarget(),true);await drag(one('shell'),basket());
  assert.deepEqual(await readOrder(),order,'correction keeps the same order');
  if(!mobile){await page.setViewportSize({width:390,height:844});await page.getByTestId('shellstore-portrait').waitFor();await basket().waitFor();await page.setViewportSize({width:1440,height:900});await page.getByTestId('shellstore-wide').waitFor();}
  await deliver();await page.getByTestId('order-feedback-correct').waitFor();await page.getByTestId('fruitstore-screen-24').waitFor();
  await chooseForCustomer(['shell','pufferfish']);const next=await readOrder();assert.deepEqual(Object.keys(next),Object.keys(order));assert.notDeepEqual(next,order);
  assert.deepEqual(errors,[]);console.log(`PASS ${mobile?'touch':'mouse'}: stage two chosen kinds, balanced uniform stock, direct single and bundle to bag, mixed merges and split, full stock restoration, wrong order correction, resize, reward, next order`);
  } catch(error) {await page.screenshot({path:`/private/tmp/nua-mixed-failed-${mobile?'mobile':'web'}.png`});throw error;}
  await page.close();
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
