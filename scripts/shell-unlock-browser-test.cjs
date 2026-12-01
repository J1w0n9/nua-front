const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {session}=require('./shell-browser-helpers.cjs');
async function run(browser,mobile){
 const {page,errors,button,press,start,take,deliver}=await session(browser,mobile);
 page.setDefaultTimeout(30000);
 const card=kind=>page.getByTestId('choose-item-'+kind);
 await page.goto((process.env.BASE_URL||'http://localhost:8082')+'/games/fruitstore');
 await page.getByTestId('shell-item-selection').waitFor();
 for(const kind of ['pufferfish','clownfish','fish','seaweed'])assert.equal(await card(kind).getAttribute('aria-disabled'),'true');
 assert.notEqual(await card('shell').getAttribute('aria-disabled'),'true');
 await page.screenshot({path:`/private/tmp/nua-unlock-${mobile?'mobile':'web'}-locked.png`});
 await start(['shell']);
 for(let customer=0;customer<3;customer++){
  await take('shell',customer+2);await deliver();
  await page.getByTestId('fruitstore-screen-15').waitFor();
  console.log(`${mobile?'mobile':'web'}: customer ${customer+1} correct`);
  if(customer<2)await page.getByTestId('fruitstore-screen-8').waitFor();
 }
 await page.getByTestId('aquarium-unlock-reward').waitFor();
 assert.equal(await page.getByTestId('aquarium-unlock-reward').getAttribute('aria-label'),'복어 열렸어요');
 assert.equal(await page.getByTestId('shellstore-total').innerText(),'9');
 await page.screenshot({path:`/private/tmp/nua-unlock-${mobile?'mobile':'web'}-reward.png`});
 await page.getByTestId('shell-item-selection').waitFor();
 assert.notEqual(await card('pufferfish').getAttribute('aria-disabled'),'true');
 for(const kind of ['clownfish','fish','seaweed'])assert.equal(await card(kind).getAttribute('aria-disabled'),'true');
 await page.screenshot({path:`/private/tmp/nua-unlock-${mobile?'mobile':'web'}-open.png`});
 // A real home round trip preserves unlocks without reload or injected progress.
 await press(button('게임 선택으로 돌아가기'));
 const skip=button('소개 건너뛰고 게임 선택');if(await skip.isVisible())await press(skip);
 await button('다음 게임').waitFor();
 await press(button('다음 게임'));await press(button('다음 게임'));await page.waitForTimeout(750);
 await press(button('꼬마 수족관'));await page.getByTestId('shell-item-selection').waitFor();
 assert.notEqual(await card('pufferfish').getAttribute('aria-disabled'),'true');
 await press(card('shell'));await press(card('pufferfish'));await press(button('고른 물품으로 가게 시작'));
 await page.getByTestId('fruitstore-screen-8').waitFor();
 await take('shell',2);await take('pufferfish',1);await deliver();
 await page.getByTestId('fruitstore-screen-15').waitFor();
 assert.deepEqual(errors,[]);
 console.log(`${mobile?'mobile':'web'}: unlock, home return, and mixed order passed`);
 await page.close();
}
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});try{await Promise.all([run(browser,false),run(browser,true)]);}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
