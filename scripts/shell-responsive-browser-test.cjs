const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const out=path.join(require('node:os').tmpdir(),'nua-shell-mixed');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});try{
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});const cdp=await page.context().newCDPSession(page);
  const button=name=>page.getByRole('button',{name,exact:true});
  const center=async el=>{const r=await el.boundingBox();assert(r);return [r.x+r.width/2,r.y+r.height/2];};
  const drag=async(a,b,group=false)=>{const box=await a.boundingBox();const [x,y]=group?[box.x+box.width/2,box.y+box.height-7]:await center(a),[tx,ty]=await center(b);
   if(mobile){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=25;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(tx-x)*i/25,y:y+(ty-y)*i/25}]});await page.waitForTimeout(16);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(tx,ty,{steps:25});await page.mouse.up();}
   await page.waitForTimeout(350);
  };
  const press=async el=>mobile?el.tap():el.click();
  const spot=n=>page.getByTestId((mobile?'shell-floor-':'shell-web-floor-')+n);
  const floor=n=>page.getByRole('group',{name:new RegExp(`^바닥 묶음 ${n+1},`)});
  const basket=()=>page.getByRole('button',{name:/^바구니 조개 .* 꺼내기$/});
  const pack=(kind,n,quantity)=>button(`${kind} 묶음 ${n}, ${quantity}개 바닥에 놓기`);
  await page.goto((process.env.BASE_URL||'http://localhost:8082')+'/games/fruitstore');
  await page.getByTestId(mobile?'shellstore-portrait':'shellstore-wide').waitFor();
  if(!mobile){const r=await page.getByTestId('shellstore-web-background').boundingBox();assert.equal(r.width,1440);assert.equal(r.height,900);}
  for(const kind of ['shell','coral','pearl'])await press(page.getByTestId('choose-item-'+kind));
  await press(button('고른 물품으로 가게 시작'));
  // Orders appear and proceed without a confirmation button.
  await pack('조개',3,3).waitFor();
  assert.equal(await button('계산대로 이동').count(),0);
  assert.equal(await button('바구니 담기 완료').isDisabled(),true);
  assert.equal(await button('선택한 바닥 묶음에서 하나 떼기').count(),0);
  await press(button('주문서 다시 보기'));await press(button('조개 2개, 산호 3개, 진주 1개 주문 확인'));
  await drag(pack('조개',1,1),spot(0));await drag(pack('조개',2,2),spot(0));
  await drag(pack('산호',5,2),spot(0));await pack('산호',5,2).waitFor(); // rejected shelf cross-kind drop
  await drag(pack('산호',5,2),spot(1));await drag(floor(1),spot(0),true);
  await floor(1).waitFor();assert.match(await floor(0).getAttribute('aria-label'),/조개 3개/);
  await drag(pack('진주',7,1),spot(2));
  for(const i of [0,1,2])await drag(floor(i),await basket().count()?basket():page.getByTestId('empty-shell-basket'),true);
  const beforeCheckout = await basket().boundingBox();await press(button('바구니 담기 완료'));await page.waitForTimeout(240);const duringCheckout = await basket().boundingBox();assert(duringCheckout.x > beforeCheckout.x + 10);await button('손님에게 건넬 바구니').waitFor();await drag(button('손님에게 건넬 바구니'),page.getByTestId('shell-delivery-target'));
  await page.getByTestId('order-feedback-excess').waitFor();assert.match(await page.getByTestId('order-feedback-excess').getAttribute('aria-label'),/조개 1개 빼 주세요, 산호 1개 더 담아 주세요/);
  await page.getByTestId('customer-reaction-retry').waitFor();await page.screenshot({path:path.join(out,`${mobile?'mobile':'web'}-correction.png`)});
  await basket().waitFor(); // automatically returns to shelf after picture feedback
  await drag(basket(),spot(0));
  for(const i of [0,1,2])await floor(i).waitFor();
  assert.match(await floor(0).getAttribute('aria-label'),/조개 3개/);
  assert.match(await floor(1).getAttribute('aria-label'),/산호 2개/);
  assert.match(await floor(2).getAttribute('aria-label'),/진주 1개/);
  const single=page.getByRole('button',{name:/^조개 한 개 꺼내기 /}).first();
  await drag(single,spot(1));assert.match(await floor(0).getAttribute('aria-label'),/조개 3개/);
  await drag(single,spot(3));await floor(3).waitFor();assert.match(await floor(0).getAttribute('aria-label'),/조개 2개/);
  await drag(floor(3),pack('조개',3,3),true); // return just the extracted shell
  await drag(pack('산호',4,1),spot(1));
  for(const i of [0,1,2])await drag(floor(i),await basket().count()?basket():page.getByTestId('empty-shell-basket'),true);
  await button('바구니 조개 2개, 산호 3개, 진주 1개 꺼내기').waitFor();
  await page.screenshot({path:path.join(out,`${mobile?'mobile':'web'}-basket.png`)});
  if(!mobile){await page.setViewportSize({width:390,height:844});await page.getByTestId('shellstore-portrait').waitFor();await basket().waitFor();await page.setViewportSize({width:1280,height:720});await page.getByTestId('shellstore-wide').waitFor();}
  await press(button('바구니 담기 완료'));await button('손님에게 건넬 바구니').waitFor();await drag(button('손님에게 건넬 바구니'),page.getByTestId('shell-delivery-target'));await page.getByTestId('order-feedback-correct').waitFor();await page.getByTestId('customer-reaction-correct').waitFor();await page.screenshot({path:path.join(out,`${mobile?'mobile':'web'}-correct.png`)});
  await page.getByTestId('fruitstore-screen-24').waitFor();await page.screenshot({path:path.join(out,`${mobile?'mobile':'web'}-reward.png`)});
  await page.getByTestId('fruitstore-screen-5').waitFor(); // next order also automatic
  assert.match(await page.getByTestId('fruitstore-screen-5').innerText(),/×1/);
  assert.deepEqual(errors,[]);
  console.log(`PASS ${mobile?'mobile touch':'desktop mouse'}: same-kind stacking, single-item drag, basket separation, check-button basket animation, correct/retry reactions, delivery and next order`);await page.close();
 }
}finally{await browser.close()}})();
