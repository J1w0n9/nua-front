const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {session,names}=require('./shell-browser-helpers.cjs');
const fs=require('node:fs'),path=require('node:path');
const out=path.join(require('node:os').tmpdir(),'nua-shell-selection');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});try{
 for(const {mobile,kinds} of [{mobile:false,kinds:['pufferfish']},{mobile:false,kinds:['pufferfish','clownfish']},{mobile:true,kinds:Object.keys(names)}]){
  const {page,errors,start,stock,take,deliver}=await session(browser,mobile);await start(kinds);
  assert.equal(await stock().count(),6);const quantities=[];
  for(let i=0;i<6;i++){
   const item=stock().nth(i),label=await item.getAttribute('aria-label');const count=Number(label.match(/, (\d+)개/)[1]);quantities.push(count);assert(count>=1&&count<=6);
   const boxes=await item.locator('svg, [data-testid="sea-item-image"]').evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};}));
   assert.equal(boxes.length,count);
   for(let a=0;a<boxes.length;a++)for(let b=a+1;b<boxes.length;b++){const x=boxes[a],y=boxes[b];assert(x.x+x.w<=y.x+.5||y.x+y.w<=x.x+.5||x.y+x.h<=y.y+.5||y.y+y.h<=x.y+.5,'countable, non-overlapping items');}
  }
  assert(new Set(quantities).size>=3);if(kinds.length===1)assert.deepEqual(quantities.sort((a,b)=>a-b),[1,2,3,4,5,6]);
  for(const kind of Object.keys(names))assert.equal(await stock(kind).count()>0,kinds.includes(kind));
  assert.equal(await page.locator('[data-testid^="shop-swimming-fish-"]').count(),0);
  const bubble=page.getByTestId('shop-rising-bubble-4'),before=await bubble.boundingBox();await page.waitForTimeout(1000);const after=await bubble.boundingBox();assert(after.y<before.y-5,'bubbles rise');
  const slots=await stock().evaluateAll(es=>es.map(e=>({label:e.getAttribute('aria-label'),x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y})));
  await page.getByRole('button',{name:'주문서 다시 보기',exact:true}).click();await page.getByRole('button',{name:/주문 확인$/}).click();
  assert.deepEqual(await stock().evaluateAll(es=>es.map(e=>({label:e.getAttribute('aria-label'),x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y}))),slots,'review keeps stock positions');
  await page.screenshot({path:path.join(out,`${mobile?'mobile':'web'}-${kinds.length}-shelf.png`)});
  for(const [i,kind] of kinds.entries())await take(kind,[2,1,1][i%3]);
  await deliver();const handed=Date.now();await page.getByTestId('order-feedback-correct').waitFor();assert(Date.now()-handed>=1400);
  await page.getByTestId('fruitstore-screen-24').waitFor();assert.equal(await page.getByTestId('shellstore-coins').innerText(),'3');assert.deepEqual(errors,[]);
  console.log(`PASS ${mobile?'touch':'mouse'} ${kinds.join(',')}: six chosen-kind bundles, counts 1–6, non-overlap, static background fish and rising bubbles, single-item drag, paced delivery and reward`);await page.close();
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
