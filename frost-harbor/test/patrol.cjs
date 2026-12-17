// Exercise live touch and keyboard input against the packed game in an isolated browser.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve,join}=require('node:path');
const html=readFileSync(resolve(process.argv[2]));
const url='https://snow.invalid/';
async function test(browser){
  const ctx=await browser.newContext({locale:'zh-CN',viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(6500);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  await p.route('**/*',r=>{
    if(r.request().url()===url)return r.fulfill({body:html,contentType:'text/html;charset=utf-8'});
    errors.push(r.request().url());return r.abort();
  });
  const tap=id=>p.locator(id).tap();
  const screenshot=async name=>{
    if(process.env.SNAP_DIR)await p.screenshot({path:join(process.env.SNAP_DIR,'patrol-'+name+'.png')});
  };
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('frost-harbor.v1')));
  const saved=async(key,value)=>p.waitForFunction(([k,n])=>JSON.parse(localStorage.getItem('frost-harbor.v1'))?.field[k]>=n,[key,value]);
  const center=async selector=>{
    const b=await p.locator(selector).boundingBox();
    return {x:b.x+b.width/2,y:b.y+b.height/2};
  };
  const client=await ctx.newCDPSession(p);
  const touch=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
  await p.goto(url);
  await p.getByText('找镇守沈舟').waitFor();
  await p.waitForTimeout(450);
  assert.equal(await p.isVisible('#panel'),false);
  await screenshot('phone');
  await p.touchscreen.tap(77,412);
  await saved('trees',1);
  const first=await state();
  assert.equal(first.stock.wood,72);
  assert.ok(first.field.x<1150);
  const fire=await center('#fire');
  const stick=await center('#fieldStick');
  await touch('Start',[{...stick,id:1}]);
  const fingers=[{x:stick.x+40,y:stick.y,id:1},{...fire,id:2}];
  await touch('Start',fingers);
  await touch('Move',fingers);
  await p.waitForSelector('#fire.pressed');
  await p.waitForSelector('#fieldStick.pressed');
  await saved('kills',1);
  await screenshot('fire');
  await p.waitForFunction(x=>JSON.parse(localStorage.getItem('frost-harbor.v1')).field.x>x,first.field.x+80);
  await touch('End',[]);
  await tap('#wildBag');
  const snapshot=await state();
  await p.waitForTimeout(1200);
  assert.deepEqual(await state(),snapshot);
  await tap('.panelHead [data-do=close]');
  await tap('#toCamp');
  await p.waitForSelector('#mark-mill');
  assert.equal(await p.innerText('#res-wood'),'72');
  await screenshot('town');
  await tap('#toField');
  await p.waitForSelector('#trail');
  await p.reload();
  await p.waitForSelector('#fieldStick');
  assert.equal((await state()).field.trees,1);
  assert.ok((await state()).field.kills>=1);
  await p.setViewportSize({width:1280,height:800});
  await p.waitForTimeout(400);
  const prior=await state();
  await p.keyboard.down('KeyS');
  await p.keyboard.press('Shift');
  await p.waitForTimeout(300);
  await p.keyboard.up('KeyS');
  await p.keyboard.down('Space');
  await saved('kills',prior.field.kills+1);
  await p.keyboard.up('Space');
  await p.keyboard.press('KeyE');
  await p.waitForSelector('#use.cooling');
  await screenshot('ice');
  const next=await state();
  assert.ok(next.field.y>prior.field.y+45);
  assert.equal(await p.isVisible('#panel'),false);
  assert.deepEqual(errors,[]);
  console.log('PASS: start on field, tap to harvest, multi-touch run/fire, pause, town, persistence, keyboard dash and ice');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{await test(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
