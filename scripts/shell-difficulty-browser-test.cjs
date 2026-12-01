const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {session}=require('./shell-browser-helpers.cjs');
const out=path.join(require('node:os').tmpdir(),'nua-shell-difficulty');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 try {await Promise.all([false,true].map(async mobile=>{
  const {page,errors,start,take,deliver,press,button,stock}=await session(browser,mobile);
  await start(['pufferfish','clownfish']);
  for(let customer=0;customer<4;customer++){
   if(customer)await page.getByTestId('fruitstore-screen-8').waitFor();
   await press(button('주문서 다시 보기'));
   assert.equal(await page.getByTestId('shell-order-contents').getAttribute('aria-label'),`복어 ${customer+2}개, 니모 ${customer+1}개`);
   await press(page.getByRole('button',{name:/주문 확인$/}));
   const icons=await stock().locator('[data-testid="sea-item-image"]').evaluateAll(es=>es.map(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height})));
   assert(icons.every(r=>r.w>=(mobile?33:49)*.99&&r.h>=(mobile?33:49)*.99));
   assert.equal(await page.locator('[data-testid^="shop-swimming-fish-"]').count(),0);
   if(!customer)await page.screenshot({path:path.join(out,`${mobile?'mobile':'web'}-large-aquarium.png`)});
   await take('pufferfish',customer+2);await take('clownfish',customer+1);
   const bag=page.getByRole('button',{name:/^봉지 .* 꺼내기$/}).getByTestId('shell-water-bag');
   assert(await bag.isVisible());assert.equal(await bag.locator('[data-testid="sea-item-image"]').count(),customer*2+3);
   const bounds=await bag.boundingBox();for(const img of await bag.locator('[data-testid="sea-item-image"]').all()){const r=await img.boundingBox();assert(r.x>=bounds.x&&r.y>=bounds.y&&r.x+r.width<=bounds.x+bounds.width&&r.y+r.height<=bounds.y+bounds.height);}
   if(!customer||customer===3)await page.screenshot({path:path.join(out,`${mobile?'mobile':'web'}-bag-${customer+1}.png`)});
   await deliver();await page.getByTestId('order-feedback-correct').waitFor();await page.getByTestId('fruitstore-screen-24').waitFor();assert.equal(await page.getByTestId('shellstore-coins').innerText(),String((customer+1)*3));
   console.log(`PASS ${mobile?'touch':'mouse'} customer ${customer+1}: ${customer+2}+${customer+1} items, large art, visible water bag, correct delivery`);
  }
  await page.getByTestId('fruitstore-screen-25').waitFor();assert.deepEqual(errors,[]);await page.close();
 }));}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
