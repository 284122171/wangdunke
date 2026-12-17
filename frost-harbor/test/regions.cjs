// Map selection, control and travel through the same UI used by offline players.
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {list}=require('../regions.js');
async function test(browser){
  const p=await browser.newPage({locale:'zh-CN',viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true});
  const errors=[],html=readFileSync(process.argv[2]),url='https://harbor.invalid/';
  p.setDefaultTimeout(5500);
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  await p.route('**/*',r=>{
    if(r.request().url()===url)return r.fulfill({body:html,contentType:'text/html;charset=utf-8'});
    errors.push(r.request().url());return r.abort();
  });
  const tap=selector=>p.locator(selector).tap();
  const cmd=id=>tap('#content [data-do="'+id+'"]');
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('frost-harbor.v1')));
  const shot=async name=>{
    if(!process.env.SNAP_DIR)return;
    await p.waitForTimeout(350);
    await p.screenshot({path:join(process.env.SNAP_DIR,'zone-'+name+'.png')});
  };
  await p.goto(url);
  await p.waitForSelector('#trail');
  await shot('town');
  await tap('#worldGate');
  await p.waitForSelector('.regionCard');
  assert.equal(await p.locator('.regionCard').count(),7);
  await shot('world');
  for(let i=1;i<=6;i++){
    if(i>1)await p.keyboard.press('g');
    await cmd('region:'+i);
    await p.getByText(list[i].name+' · 安全区').waitFor();
    assert.equal((await saved()).travel.id,i);
    await p.waitForTimeout(1600);
    await shot(i);
    await tap('.radar');
    await p.waitForSelector('#bigMap');
    if(i===1||i===4)await shot(i+'-atlas');
    await tap('.panelHead [data-do=close]');
    if(i===1){
      await tap('#wild [data-do=follow]');
      await p.waitForFunction(()=>JSON.parse(localStorage.getItem('frost-harbor.v1')).field.trees>=1);
      const old=await saved();
      await p.reload();
      await p.getByText('采伐林木 1/2',{exact:false}).waitFor();
      assert.equal((await saved()).field.trees,old.field.trees);
      await tap('#wildBag');
      await cmd('inspect:thorn');
      await shot('item');
      await tap('.panelHead [data-do=close]');
    }
  }
  await p.keyboard.press('g');
  await cmd('region:1');
  assert.equal((await saved()).field.trees,1);
  // Enter the portal itself by tapping the animated gate next to the player.
  await p.waitForTimeout(500);
  await p.touchscreen.tap(143,386);
  await cmd('region:0');
  await p.getByText('海灯镇 · 安全区').waitFor();
  assert.equal((await saved()).field.trees,0);
  assert.equal((await saved()).travel.saved[1].trees,1);
  await p.setViewportSize({width:320,height:568});await shot('small');
  await tap('#worldGate');
  await shot('small-world');
  assert.equal(await p.locator('#content').evaluate(e=>e.scrollWidth>e.clientWidth),false);
  await cmd('region:6');
  await p.setViewportSize({width:1280,height:800});
  await p.waitForTimeout(1700);
  await shot('temple');
  assert.deepEqual(errors,[]);
  console.log('Passed map selection, six regional scenes and atlases, new gear source, persistence, return portal and compact UI');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{await test(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
