const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const out=path.join(require('node:os').tmpdir(),'nua-shell-selection');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});try{
 const kinds=['shell','coral','pearl','fish','seaweed'],names=['조개','산호','진주','물고기','해초'];
 for(const mobile of [false,true]){
  const viewport=mobile?{width:390,height:844}:{width:1440,height:900};
  const p=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile});const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const cdp=await p.context().newCDPSession(p);const button=name=>p.getByRole('button',{name,exact:true});
  const press=el=>mobile?el.tap():el.click();
  const drag=async(a,b,group=false)=>{const ra=await a.boundingBox(),rb=await b.boundingBox();const x=ra.x+ra.width/2,y=ra.y+(group?ra.height-7:ra.height/2),tx=rb.x+rb.width/2,ty=rb.y+rb.height/2;
   if(mobile){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=25;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(tx-x)*i/25,y:y+(ty-y)*i/25}]});await p.waitForTimeout(16);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(tx,ty,{steps:25});await p.mouse.up();}
   await p.waitForTimeout(250);
  };
  await p.goto((process.env.BASE_URL||'http://localhost:8082')+'/games/fruitstore');
  await p.getByTestId('shell-item-selection').waitFor();assert(await button('고른 물품으로 가게 시작').isDisabled());
  await press(p.getByTestId('choose-item-fish'));await press(p.getByTestId('choose-item-fish'));assert(await button('고른 물품으로 가게 시작').isDisabled());
  const selected=mobile?kinds:['fish','seaweed'];
  for(const kind of selected)await press(p.getByTestId('choose-item-'+kind));
  await p.screenshot({path:path.join(out,`${mobile?'mobile':'web'}-selection.png`)});
  await press(button('고른 물품으로 가게 시작'));
  await p.getByTestId('fruitstore-screen-1').waitFor();
  await p.screenshot({path:path.join(out,`${mobile?'mobile':'web'}-ground.png`)});
  await p.getByTestId('shell-order-paper').waitFor();let smallWidth=Infinity,maxWidth=0;
  // Observe the same paper through handoff and expansion; no frame may leave the viewport.
  for(let i=0;i<40;i++){
   const r=await p.getByTestId('shell-order-paper').boundingBox();assert(r);assert(r.x>=-1&&r.y>=-1&&r.x+r.width<=viewport.width+1&&r.y+r.height<=viewport.height+1);
   smallWidth=Math.min(smallWidth,r.width);maxWidth=Math.max(maxWidth,r.width);await p.waitForTimeout(100);
  }
  assert(maxWidth>smallWidth*1.8);const modal=await p.getByTestId('shell-order-paper').boundingBox();assert(Math.abs(modal.x+modal.width/2-viewport.width/2)<2);
  await p.screenshot({path:path.join(out,`${mobile?'mobile':'web'}-order.png`)});
  await p.getByTestId('fruitstore-screen-8').waitFor();
  assert.equal(await p.getByRole('button',{name:/묶음 .* 바닥에 놓기$/}).count(),selected.length*3);
  for(const kind of kinds.filter(k=>!selected.includes(k)))assert.equal(await p.getByRole('button',{name:new RegExp(`^${names[kinds.indexOf(kind)]} 묶음`)}).count(),0);
  await p.screenshot({path:path.join(out,`${mobile?'mobile':'web'}-shelf.png`)});
  const floor=p.getByTestId(mobile?'shell-floor-0':'shell-web-floor-0');
  for(const [row,kind] of selected.entries()){
   const quantity=[2,3,1][row%3], index=kinds.indexOf(kind),pack=index*3+quantity;
   await drag(button(`${names[index]} 묶음 ${pack}, ${quantity}개 바닥에 놓기`),floor);
   const basket=p.getByRole('button',{name:/^바구니 .* 꺼내기$/});
   await drag(p.getByRole('group',{name:/^바닥 묶음 1,/}),await basket.count()?basket:p.getByTestId('empty-shell-basket'),true);
  }
  await press(button('바구니 담기 완료'));await button('손님에게 건넬 바구니').waitFor();
  await drag(button('손님에게 건넬 바구니'),p.getByTestId('shell-delivery-target'));await p.getByTestId('order-feedback-correct').waitFor();
  await p.getByTestId('fruitstore-screen-24').waitFor();assert.equal(await p.getByTestId('shellstore-coins').innerText(),'3');
  assert.deepEqual(errors,[]);console.log(`PASS ${mobile?'mobile five kinds':'desktop fish/seaweed'}: selection, bounded paper animation, chosen shelf, drag and reward`);await p.close();
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
