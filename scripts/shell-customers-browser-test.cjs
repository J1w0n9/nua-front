const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {session}=require('./shell-browser-helpers.cjs');
async function run(browser,mobile){
 const {page,errors,button,press,take,deliver}=await session(browser,mobile);
 await page.goto((process.env.BASE_URL||'http://localhost:8082')+'/games/fruitstore');
 await press(page.getByTestId('choose-item-shell'));await press(button('고른 물품으로 가게 시작'));
 const sources=[];
 const customer=i=>page.getByTestId('shell-delivery-target').getByTestId(`aquarium-customer-${i}`);
 for(let i=0;i<3;i++){
  await page.getByTestId('fruitstore-screen-1').waitFor();
  const image=customer(i);await image.waitFor();
  const source=await image.locator('img').getAttribute('src');sources.push(source);
  assert(await image.locator('img').evaluate(async el=>{await el.decode();return el.complete&&el.naturalWidth>0;}));
  await image.screenshot({path:`/private/tmp/nua-customer-${mobile?'mobile':'web'}-${i+1}.png`});
  await page.getByTestId('fruitstore-screen-8').waitFor();
  if(i===1){
   await take('shell',1);await deliver();await page.getByTestId('order-feedback-short').waitFor();
   assert.equal(await customer(i).locator('img').getAttribute('src'),source);
   await page.getByRole('button',{name:/^봉지 .* 꺼내기$/}).waitFor();
   await take('shell',2);
  }else await take('shell',i+2);
  await deliver();await page.getByTestId('order-feedback-correct').waitFor();
  assert.equal(await customer(i).locator('img').getAttribute('src'),source);
  await page.getByTestId('fruitstore-screen-24').waitFor();
  console.log(`${mobile?'mobile':'web'}: customer ${i+1} outfit consistent`);
 }
 assert.equal(new Set(sources).size,3);
 await page.getByTestId('fruitstore-screen-25').waitFor();
 for(let i=0;i<3;i++)assert(await page.getByTestId(`aquarium-customer-${i}`).count()>=2);
 await page.getByTestId('shell-item-selection').waitFor();
 await press(page.getByTestId('choose-item-shell'));await press(button('고른 물품으로 가게 시작'));
 await customer(0).waitFor();assert.equal(await customer(0).locator('img').getAttribute('src'),sources[0]);
 assert.deepEqual(errors,[]);console.log(`PASS ${mobile?'touch':'mouse'}: original first guest, two outfits, retry/success continuity, summary and next stage`);await page.close();
}
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});try{await Promise.all([run(b,false),run(b,true)]);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
