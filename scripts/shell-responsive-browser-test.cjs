const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {session,names}=require('./shell-browser-helpers.cjs');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});try{
 for(const mobile of [false,true]){
  const {page,errors,button,press,spot,floor,basket,stock,drag,start,take,deliver,readOrder,chooseForCustomer}=await session(browser,mobile);
  await start(['shell','pufferfish','clownfish']);const order=await readOrder();
  // Different kinds cannot share a floor slot, either as a whole bundle or one item.
  await drag(stock('shell').first(),spot(0));const original=await floor(0).getAttribute('aria-label');
  const pufferPacks=await stock('pufferfish').count();await drag(stock('pufferfish').first(),spot(0));assert.equal(await floor(0).getAttribute('aria-label'),original);assert.equal(await stock('pufferfish').count(),pufferPacks);
  await drag(stock('pufferfish').first(),spot(1));await drag(floor(1),spot(0),true);assert.equal(await floor(0).getAttribute('aria-label'),original);
  await drag(page.getByRole('button',{name:/^복어 한 개 꺼내기 /}).first(),spot(0));assert.equal(await floor(0).getAttribute('aria-label'),original);
  for(const slot of [0,1])await drag(floor(slot),page.getByTestId('shell-stock-shelf'),true);
  // Same total, wrong composition -> keep the order and correct individual items.
  const requested=Object.keys(order)[0],wrong=['shell','pufferfish','clownfish'].find(kind=>!order[kind]);
  assert(wrong);
  for(const [kind,count] of Object.entries(order))await take(kind,count-(kind===requested?1:0));
  await take(wrong,1);await deliver();
  await page.getByTestId('order-feedback-excess').waitFor();
  const feedback=await page.getByTestId('order-feedback-excess').getAttribute('aria-label');
  assert(feedback.includes(`${names[wrong]} 1개 빼 주세요`));assert(feedback.includes(`${names[requested]} 1개 더 담아 주세요`));
  await basket().waitFor();await drag(basket(),spot(0));
  await drag(page.getByRole('button',{name:new RegExp(`^${names[wrong]} 한 개 꺼내기 `)}).first(),page.getByTestId('shell-stock-shelf'));
  for(let slot=0;slot<6;slot++)if(await floor(slot).count())await drag(floor(slot),await basket().count()?basket():page.getByTestId('empty-shell-basket'),true);
  await take(requested,1,3);
  assert.deepEqual(await readOrder(),order,'correction keeps the same order');
  if(!mobile){await page.setViewportSize({width:390,height:844});await page.getByTestId('shellstore-portrait').waitFor();await basket().waitFor();await page.setViewportSize({width:1440,height:900});await page.getByTestId('shellstore-wide').waitFor();}
  await deliver();await page.getByTestId('order-feedback-correct').waitFor();await page.getByTestId('fruitstore-screen-24').waitFor();
  await chooseForCustomer(['shell','pufferfish','clownfish']);assert.notDeepEqual(await readOrder(),order);
  assert.deepEqual(errors,[]);console.log(`PASS ${mobile?'touch':'mouse'}: reject mixed stack, split large bundle, return stock, wrong order, correction, resize, reward and next order`);await page.close();
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
