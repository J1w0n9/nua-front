const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const out=path.join(require('node:os').tmpdir(),'nua-shell-presentation');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});try{
 for(const mobile of [false,true]){
  const viewport=mobile?{width:390,height:844}:{width:1440,height:900};
  const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const [screen,id,text] of [[1,'shop-dialogue-customer','안녕!'],[2,'shop-dialogue-cashier','어서 와!'],[3,'shop-dialogue-cashier','주문 받았어!'],[14,'shop-dialogue-cashier','여기 있어!'],[15,'shop-customer-thanks','고마워!'],[24,'shop-dialogue-cashier','또 만나!']]){
   await page.goto(`${process.env.BASE_URL||'http://localhost:8082'}/games/fruitstore?screen=${screen}`);const line=page.getByTestId(id);await line.waitFor();assert.equal(await line.innerText(),text);
   const r=await line.boundingBox();assert(r.x>=0&&r.y>=0&&r.x+r.width<=viewport.width&&r.y+r.height<=viewport.height);
   assert.match(await line.evaluate(el=>getComputedStyle(el).fontFamily),/Jua/);
   await page.waitForTimeout(600);await page.screenshot({path:path.join(out,`${mobile?'mobile':'web'}-${screen}.png`)});
  }
  await page.goto(`${process.env.BASE_URL||'http://localhost:8082'}/games/fruitstore?screen=16`);await page.getByTestId('order-feedback-excess').waitFor();assert.equal(await page.getByTestId('shop-customer-thanks').count(),0);assert.deepEqual(errors,[]);await page.close();
  console.log(`PASS ${mobile?'portrait':'landscape'}: greeting, acknowledgement, handover, thanks only on success, goodbye and Jua text within screen`);
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
