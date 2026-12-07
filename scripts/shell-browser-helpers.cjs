const assert = require('node:assert/strict');
const names = {shell:'조개',pufferfish:'복어',clownfish:'니모',fish:'물고기',seaweed:'해초'};
async function session(browser, mobile) {
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile});
 // Allow real handover animations to complete on slower mobile browser runs.
 page.setDefaultTimeout(60000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 const cdp=await page.context().newCDPSession(page);
 const button=name=>page.getByRole('button',{name,exact:true});
 const press=el=>mobile?el.tap():el.click();
 const spot=n=>page.getByTestId((mobile?'shell-floor-':'shell-web-floor-')+n);
 const floor=n=>page.getByRole('group',{name:new RegExp(`^바닥 묶음 ${n+1},`)});
 const basket=()=>page.getByRole('button',{name:/^봉지 .* 꺼내기$/});
 const stock=kind=>page.getByRole('group',{name:new RegExp(`^${kind?names[kind]:'(?:조개|복어|니모|물고기|해초)'} 묶음 .* 옮기기$`)});
 const drag=async(a,b,group=false)=>{
  const isStock=await a.getByTestId('stock-group-handle').count()>0;
  const r=await (group?a.getByTestId('floor-group-handle'):a).boundingBox(),t=await b.boundingBox();assert(r&&t);const x=r.x+r.width*(isStock ? .06 : .5),y=r.y+r.height*(isStock ? .5 : group ? .88 : .5),tx=t.x+t.width/2,ty=t.y+t.height/2;
  if(mobile){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=25;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(tx-x)*i/25,y:y+(ty-y)*i/25}]});await page.waitForTimeout(16);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(tx,ty,{steps:25});await page.mouse.up();}
  await page.waitForTimeout(250);
 };
 const waitSelection=async()=>{
  await page.bringToFront();
  await page.waitForFunction(()=>document.querySelector('[data-testid="aquarium-home"]')||document.querySelector('[data-testid="shell-item-selection"]'));
  if(await page.getByTestId('aquarium-home').count())await press(page.getByRole('button',{name:/^\d단계 .* (시작|이어하기),/}).first());
  await page.getByTestId('shell-item-selection').waitFor();
  await page.waitForFunction(()=>document.querySelector('[data-testid="choose-item-shell"]')?.getAttribute('aria-disabled')!=='true');
 };
 const chooseForCustomer=async kinds=>{
  await waitSelection();
  for(const kind of kinds)await press(page.getByTestId('choose-item-'+kind));
  await press(button('고른 물품 주문서 건네기'));
  await page.getByTestId('fruitstore-screen-8').waitFor();
 };
 const prepare=async kinds=>{
  await page.goto((process.env.BASE_URL||'http://localhost:8082')+'/games/fruitstore');
  await waitSelection();assert(await button('고른 물품 주문서 건네기').isDisabled());
  assert.equal(await page.getByTestId('shell-stock-shelf').count(),0);
  // Earn prerequisite unlocks through real gameplay; never inject game state.
  const last=[...kinds].sort((a,b)=>Object.keys(names).indexOf(a)-Object.keys(names).indexOf(b)).at(-1);
  while(await page.getByTestId('choose-item-'+last).getAttribute('aria-disabled')==='true'){
   for(let customer=0;customer<3;customer++){
    await chooseForCustomer(['shell']);
    const order=await readOrder();await take('shell',order.shell);await deliver();await page.getByTestId('fruitstore-screen-24').waitFor();
   }
   await waitSelection();
  }
 };
 const start=async kinds=>{await prepare(kinds);await chooseForCustomer(kinds);};
 const readOrder=async()=>{
  await press(button('주문서 다시 보기'));
  const label=await page.getByTestId('shell-order-contents').getAttribute('aria-label');
  const counts={};for(const [kind,name] of Object.entries(names)){const match=label.match(new RegExp(`${name} (\\d+)개`));if(match)counts[kind]=Number(match[1]);}
  await press(page.getByRole('button',{name:/주문 확인$/}));return counts;
 };
 const take=async(kind,quantity,slot=0)=>{
  let remaining=quantity;
  while(remaining){
   const pack=stock(kind).first();assert(await pack.count(),`stock for ${kind} x ${remaining}`);
   const label=await pack.getAttribute('aria-label'),amount=Math.min(remaining,Number(label.match(/, (\d+)개/)[1]));
   await drag(pack,spot(slot));
   for(let i=0;i<amount;i++)await drag(floor(slot).getByRole('button',{name:new RegExp(`^${names[kind]} 한 개 꺼내기 `)}).first(),await basket().count()?basket():page.getByTestId('empty-shell-basket'));
   remaining-=amount;
   if(await floor(slot).count())await drag(floor(slot),page.getByTestId('shell-stock-shelf'),true);
  }
 };
 const deliver=async()=>{
  // Observe scene commits in the page; protocol polling can notice arrival late under load.
  await page.evaluate(()=>{
   window.__shellDeliveryTiming={};
   window.__shellDeliveryObserver=new MutationObserver(()=>{
    for(const scene of [12,13])if(document.querySelector(`[data-testid="fruitstore-screen-${scene}"]`)&&!window.__shellDeliveryTiming[scene])window.__shellDeliveryTiming[scene]=performance.now();
   });
   window.__shellDeliveryObserver.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-testid']});
  });
  await press(button('봉지 담기 완료'));await page.getByTestId('fruitstore-screen-12').waitFor();
  await button('손님에게 건넬 봉지').waitFor();
  const elapsed=await page.evaluate(()=>{window.__shellDeliveryObserver.disconnect();return window.__shellDeliveryTiming[13]-window.__shellDeliveryTiming[12];});
  assert(elapsed>=1650,`counter arrival lasts ${elapsed} ms`);
  await drag(button('손님에게 건넬 봉지'),page.getByTestId('shell-delivery-target'));
 };
 return {page,errors,button,press,spot,floor,basket,stock,drag,waitSelection,chooseForCustomer,prepare,start,take,deliver,readOrder};
}
module.exports={session,names};
