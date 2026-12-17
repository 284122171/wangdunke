'use strict';
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const assert=require('node:assert/strict');
async function test(browser){
  const html=readFileSync(process.argv[2]),url='https://harbor.invalid/',errors=[];
  const p=await browser.newPage({viewport:{width:320,height:568},locale:'en-US',isMobile:true,hasTouch:true,offline:true});
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  p.setDefaultTimeout(6500);
  await p.route('**/*',r=>{
    if(r.request().url().split('?')[0]===url)return r.fulfill({body:html,contentType:'text/html;charset=utf-8'});
    errors.push(r.request().url());return r.abort();
  });
  const tap=selector=>p.locator(selector).tap();
  const action=id=>tap('#content [data-do="'+id+'"]');
  const close=()=>tap('.panelHead [data-do=close]');
  const current=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('frost-harbor.v1')));
  async function inspect(name){
    await p.waitForTimeout(240);
    if(process.env.SNAP_DIR)await p.screenshot({path:join(process.env.SNAP_DIR,'intl-'+name+'.png')});
    const issues=await p.evaluate(()=>{
      const body=document.querySelector('dialog[open]')||document.querySelector('body');
      const problems=[];
      if(/[\u4e00-\u9fff]/.test(body.innerText.replace(/简体中文/g,'')))problems.push('untranslated: '+body.innerText.slice(0,300));
      for(const el of body.querySelectorAll('button,#content,.panelHead,.trailGoal,.gearGrid,.regionGrid,.row')){
        if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)problems.push('overflow: '+el.innerText.slice(0,40));
      }
      if(body===document.body&&document.body.classList.contains('onFoot')){
        const controls=[...document.querySelectorAll('#wild button,#fieldStick')].filter(e=>e.offsetWidth>0);
        controls.forEach((el,i)=>{
          const a=el.getBoundingClientRect();
          if(a.left<-1||a.top<-1||a.right>innerWidth+1||a.bottom>innerHeight+1)problems.push('off screen: '+el.id);
          for(const other of controls.slice(i+1)){
            const b=other.getBoundingClientRect();
            const dx=Math.min(a.right,b.right)-Math.max(a.left,b.left);
            const dy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
            if(dx>2&&dy>2&&!el.closest('.moves'))problems.push('overlap: '+el.innerText+' and '+other.innerText);
          }
        });
      }
      return problems;
    });
    if(issues.length)errors.push([name,...issues]);
  }
  await p.goto(url);
  await p.getByText('Meet Shen',{exact:false}).waitFor();
  for(const [width,height] of [[320,568],[360,640],[390,844],[568,320],[844,390],[1280,800]]){
    await p.setViewportSize({width,height});
    await inspect('field-'+width);
    await tap('#worldGate');
    await inspect('world-'+width);
    await close();
  }
  await p.setViewportSize({width:320,height:568});
  for(const [key,sel] of [['journal','.trailGoal button:first-child'],['area','.radar'],['styles','#wild [data-do="open:schools"]'],['profile','.vitals'],['bag','#wildBag']]){
    await tap(sel);await inspect(key);await close();
  }
  await tap('#wild [data-do=follow]');await p.waitForSelector('#npcFace');await inspect('shen');
  await action('take:0');await tap('#wild [data-do=follow]');await action('turn:0');await inspect('bram');
  await action('inspect:rifle');await inspect('item');
  await close();await tap('#toCamp');await p.waitForSelector('#mark-mill');await inspect('camp');
  await tap('#toField');await tap('#worldGate');await action('region:4');
  await p.waitForTimeout(1500);await inspect('rift');
  const s=await current();
  assert.equal(s.rpg.state[0],2);
  assert.equal(s.travel.id,4);
  await tap('.vitals');await action('language');
  await p.waitForSelector('html[lang=zh-CN] #trail');
  await p.getByText('熔火裂谷 · 安全区').waitFor();
  assert.deepEqual((await current()).bag,s.bag);
  await tap('.vitals');await action('language');
  await p.getByText('Ember Rift · Safe').waitFor();
  assert.equal((await current()).rpg.state[0],2);
  assert.deepEqual(errors,[]);
  console.log('Passed English controls at 6 sizes, labels, quest and map UI, and EN–ZH–EN save continuity');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{await test(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
