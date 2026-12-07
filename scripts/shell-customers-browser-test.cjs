const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {session}=require('./shell-browser-helpers.cjs');
async function run(browser,mobile){
 const {page,errors,button,press,take,deliver,chooseForCustomer,waitSelection,readOrder}=await session(browser,mobile);
 await page.addInitScript(()=>{
  window.__arrivalSamples=[];
  const sample=()=>{
   const stage=document.querySelector('[data-testid="fruitstore-screen-1"]');
   const actor=stage?.querySelector('[data-testid="shell-delivery-target"]');
   const image=actor?.querySelector('[data-testid^="aquarium-customer-"]');
   const shadow=stage?.querySelector('[data-testid="shell-customer-shadow"]');
   const greeting=stage?.querySelector('[data-testid="customer-greeting"]');
   if(image&&shadow&&greeting){const r=image.getBoundingClientRect();window.__arrivalSamples.push({id:image.getAttribute('data-testid'),x:r.x,shadowX:shadow.getBoundingClientRect().x,right:stage.getBoundingClientRect().right,opacity:Number(getComputedStyle(greeting).opacity)});}
   requestAnimationFrame(sample);
  };requestAnimationFrame(sample);
 });
 try {
 await page.goto((process.env.BASE_URL||'http://localhost:8082')+'/games/fruitstore');
 const sources=[];
 const customer=i=>page.getByTestId('shell-delivery-target').getByTestId(`aquarium-customer-${i}`);
 for(let i=0;i<3;i++){
  await page.getByTestId('fruitstore-screen-1').waitFor();
  const image=customer(i);await image.waitFor();
  await page.waitForTimeout(1200);
  const samples=await page.evaluate(id=>window.__arrivalSamples.filter(s=>s.id===id),`aquarium-customer-${i}`);
  assert(samples.length>15);const first=samples[0],last=samples.at(-1);
  assert(first.x>=first.right-8,'customer starts fully offstage');
  assert(first.x-last.x>100,'customer slides in from the right');
  assert(last.opacity>.99,'greeting appears after arrival');
  for(let n=1;n<samples.length;n++){
   assert(samples[n].x<=samples[n-1].x+1,'arrival never jumps back');
   assert(Math.abs((samples[n].x-samples[n].shadowX)-(first.x-first.shadowX))<1,'shadow travels with customer');
   if(samples[n].opacity>.01)assert(Math.abs(samples[n].x-last.x)<2,'greeting waits until stopped');
  }
  const restingX=last.x;
  const source=await image.locator('img').getAttribute('src');sources.push(source);
  assert(await image.locator('img').evaluate(async el=>{await el.decode();return el.complete&&el.naturalWidth>0;}));
  await image.screenshot({path:`/private/tmp/nua-customer-${mobile?'mobile':'web'}-${i+1}.png`});
  await chooseForCustomer(['shell']);const order=await readOrder();
  if(i===1){
   await take('shell',1);await deliver();await page.getByTestId('order-feedback-short').waitFor();
   assert.equal(await customer(i).locator('img').getAttribute('src'),source);
   await page.getByRole('button',{name:/^봉지 .* 꺼내기$/}).waitFor();
   await take('shell',order.shell-1);
  }else await take('shell',order.shell);
  await deliver();await page.getByTestId('order-feedback-correct').waitFor();
  assert.equal(await customer(i).locator('img').getAttribute('src'),source);
  assert(Math.abs((await customer(i).boundingBox()).x-restingX)<2,'counter return does not replay entrance');
  await page.getByTestId('fruitstore-screen-24').waitFor();
  console.log(`${mobile?'mobile':'web'}: customer ${i+1} outfit consistent`);
 }
 assert.equal(new Set(sources).size,3);
 await page.getByTestId('fruitstore-screen-25').waitFor();
 for(let i=0;i<3;i++)assert(await page.getByTestId(`aquarium-customer-${i}`).count()>=2);
 await waitSelection();
 await customer(0).waitFor();assert.equal(await customer(0).locator('img').getAttribute('src'),sources[0]);
 assert.deepEqual(errors,[]);console.log(`PASS ${mobile?'touch':'mouse'}: original first guest, two outfits, retry/success continuity, summary and next stage`);await page.close();
 } catch(error) { console.error('failed scene', await page.locator('[data-testid^="fruitstore-screen-"]').getAttribute('data-testid'), await page.evaluate(()=>({hidden:document.hidden, visibility:document.visibilityState})), errors); await page.screenshot({path:'/private/tmp/nua-customer-flow-failed.png'});throw error;}
}
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});try{if(process.env.MOBILE_ONLY!=='1')await run(b,false);await run(b,true);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
