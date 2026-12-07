const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {session}=require('./shell-browser-helpers.cjs');
async function run(browser,mobile){
 const {page,errors,start,stock,spot,floor,basket,drag,deliver,readOrder,take}=await session(browser,mobile);
 await page.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{
  window.__orderReading={};new MutationObserver(()=>{
   for(const scene of [5,6])if(document.querySelector(`[data-testid="fruitstore-screen-${scene}"]`)&&!window.__orderReading[scene])window.__orderReading[scene]=performance.now();
  }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-testid']});
 }));
 await start(['shell']);const order=await readOrder();
 const elapsed=await page.evaluate(()=>window.__orderReading[6]-window.__orderReading[5]);assert(elapsed>=2800&&elapsed<4000,`reading duration ${elapsed}`);
 const compartments=page.locator('[data-testid^="aquarium-compartment-"]');assert.equal(await compartments.count(),6);
 const frames=await compartments.evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height};}));
 const quantities=[];
 for(let i=0;i<6;i++){
  const pack=stock().nth(i),bounds=await pack.boundingBox(),frame=frames[i];
  assert(Math.abs(bounds.x-frame.x)<1&&Math.abs(bounds.y-frame.y)<1);
  const items=await pack.getByTestId('sea-item-image').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height};}));
  quantities.push(items.length);
  for(const a of items){assert(a.x>=frame.x&&a.y>=frame.y&&a.x+a.w<=frame.x+frame.w+.1&&a.y+a.h<=frame.y+frame.h+.1);for(const b of items)if(a!==b)assert(a.x+a.w<=b.x+.1||b.x+b.w<=a.x+.1||a.y+a.h<=b.y+.1||b.y+b.h<=a.y+.1);}
  for(const b of frames)if(frame!==b)assert(frame.x+frame.w+4<=b.x||b.x+b.w+4<=frame.x||frame.y+frame.h+4<=b.y||b.y+b.h+4<=frame.y);
 }
 assert.deepEqual([...new Set(quantities)].sort((a,b)=>a-b),[1,2,3,4,5,6].filter(n=>n!==order.shell));
 const findPack=async size=>{for(const p of await stock().all())if((await p.getAttribute('aria-label')).includes(`, ${size}개 `))return p;throw new Error('missing pack');};
 await drag(await findPack(6),spot(0));
 const cdp=await page.context().newCDPSession(page);
 const broadDrag=async(slot,target,rx=.15,ry=.82)=>{
  const r=await floor(slot).getByTestId('floor-group-handle').boundingBox(),t=await target.boundingBox();assert(r.height>50);
  const x=r.x+r.width*rx,y=r.y+r.height*ry,tx=t.x+t.width/2,ty=t.y+t.height/2;
  if(mobile){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=25;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(tx-x)*i/25,y:y+(ty-y)*i/25}]});await page.waitForTimeout(16);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(tx,ty,{steps:25});await page.mouse.up();}
  await page.waitForTimeout(300);
 };
 await page.screenshot({path:`/private/tmp/nua-bundles-${mobile?'mobile':'web'}.png`});
 await broadDrag(0,page.getByTestId('empty-shell-basket'));
 assert.match(await basket().getAttribute('aria-label'),/조개 6개/);assert.equal(await floor(0).count(),0);
 await drag(basket(),spot(1));
 await drag(floor(1).getByRole('button',{name:/^조개 한 개 꺼내기 /}).first(),spot(2));
 assert.match(await floor(1).getAttribute('aria-label'),/조개 5개/);assert.match(await floor(2).getAttribute('aria-label'),/조개 1개/);
 await broadDrag(2,spot(1),.85,.83);assert.match(await floor(1).getAttribute('aria-label'),/조개 6개/);
 await broadDrag(1,spot(3),.8,.82);assert.equal(await floor(1).count(),0);assert.match(await floor(3).getAttribute('aria-label'),/조개 6개/);
 await broadDrag(3,page.getByRole('button',{name:'수족관 홈으로 돌아가기',exact:true}));assert.match(await floor(3).getAttribute('aria-label'),/조개 6개/);
 await broadDrag(3,page.getByTestId('shell-stock-shelf'));assert.equal(await floor(3).count(),0);assert.equal(await stock().count(),6);
 await take('shell',order.shell);
 assert.match(await basket().getAttribute('aria-label'),new RegExp(`조개 ${order.shell}개`));await deliver();await page.getByTestId('order-feedback-correct').waitFor();
 assert.deepEqual(errors,[]);console.log(`PASS ${mobile?'touch':'mouse'}: 3-second reading, six distinct compartments, off-center group drag, individual split, merge, invalid drop, return and correct order`);await page.close();
}
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});try{await Promise.all([run(b,false),run(b,true)]);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
