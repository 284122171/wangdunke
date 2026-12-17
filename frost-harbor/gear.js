// Inventory, crafting and build bonuses. All values used in a recipe come from the save.
const Outfit = (() => {
  'use strict';
  const materials={iron:'寒铁',hide:'雪兽皮',core:'极光核心',page:'技能书'};
  const slots={weapon:'武器',armor:'防具',charm:'饰品'};
  const items={
    rifle:{name:'巡夜步枪',slot:'weapon',cost:{iron1:4,hide1:1},main:'iron',desc:'加快换弹，提升枪械与车队火力。'},
    cannon:{name:'霜纹重炮',slot:'weapon',cost:{iron1:7,core1:1},main:'iron',desc:'提高火力并增加防线与车队耐久。'},
    jacket:{name:'绒雪大衣',slot:'armor',cost:{hide1:4,iron1:1},main:'hide',desc:'抵御寒风，提高耐久与营地生产效率。'},
    plate:{name:'寒铁重甲',slot:'armor',cost:{iron1:6,hide1:3},main:'iron',desc:'削减每次受到的伤害，提高耐久。'},
    scope:{name:'极地瞄镜',slot:'charm',cost:{iron1:3,core1:1},main:'iron',desc:'加快换弹，达到 3 星后额外提高攻击。'},
    pendant:{name:'远航吊坠',slot:'charm',cost:{hide1:3,core1:1},main:'hide',desc:'副本额外获得金币，船队归来多带回冰晶。'},
    aurora:{name:'极光铳',slot:'weapon',main:'iron',desc:'极地远征队的珍藏，兼具火力与换弹速度。',source:'冰港尸潮、雪原守卫、无尽尸潮'},
    aegis:{name:'凛冬战甲',slot:'armor',main:'iron',desc:'重型护甲同时增强耐久和营地生产。',source:'矿洞寻宝、雪橇淘金'},
    polaris:{name:'北辰星徽',slot:'charm',main:'hide',desc:'随星光导航，强化攻击、换弹和远征收益。',source:'冰海领航、每日海图'}
  };
  const rankGifts=['','','rifle','jacket','scope','cannon','plate','pendant','rifle'];
  const lootTable={zombie:'aurora',guard:'aurora',endless:'aurora',mine:'aegis',gold:'aegis',ice:'polaris',daily:'polaris'};
  const counters=()=>({aurora:0,aegis:0,polaris:0});
  function grant(s,id) {
    const g=s.bag.gear[id];
    if(!g.copies)g.level=g.stars=1;
    g.copies++;
    return id;
  }
  // Only settled dungeon wins advance a counter. Milestones give the item early.
  function dungeonDrop(s,mode,milestone) {
    const id=lootTable[mode];
    if(!id)return '';
    if(++s.bag.pity[id]<4 && !milestone)return '';
    s.bag.pity[id]=0;
    return grant(s,id);
  }
  function rankUp(s) {
    return grant(s,rankGifts[s.rank]);
  }
  const skills={
    grenade:{name:'深寒冰爆',desc:'冰爆弹每级增加 1 伤害，减速时间延长 0.15 秒。'},
    repair:{name:'战地抢修',desc:'雪原守卫每级多修复 4 耐久，盾反伤害增加 1。'},
    mining:{name:'精准采矿',desc:'矿洞寻宝每级多 1 步，三星目标保持不变。'}
  };
  const talents={
    assault:{name:'强攻',desc:'每点缩短 2% 换弹时间，达到 3 点时攻击再加 1。'},
    bulwark:{name:'坚守',desc:'每点增加 3 耐久，达到 3 点时护甲再加 1。'},
    logistics:{name:'后勤',desc:'每点额外增加 5% 营地产量。'}
  };
  const labels={attack:'攻击',armor:'护甲',hp:'耐久',reload:'换弹耗时',production:'产量',coins:'副本金币',gem:'远征冰晶'};
  const mapKeys=(object,make)=>Object.fromEntries(Object.keys(object).map(k=>[k,make(k)]));
  const qualities=[1,2,3];
  function create() {
    const mats={};
    for(const k in materials) for(const l of qualities)mats[k+l]=0;
    Object.assign(mats,{iron1:10,hide1:6,core1:1,page1:2});
    return {
      mats,pity:counters(),gear:mapKeys(items,()=>({copies:0,level:0,stars:0})),equipped:mapKeys(slots,()=>''),
      skills:mapKeys(skills,()=>0),talents:mapKeys(talents,()=>0)
    };
  }
  function migrate(s) {
    if(!Object.hasOwn(s,'bag'))s.bag=create();
    if(!Object.hasOwn(s.bag,'pity')){
      s.bag.pity=counters();
      for(const id of Object.keys(s.bag.pity))s.bag.gear[id]={copies:0,level:0,stars:0};
    }
  }
  const points=s=>Math.min(10,s.rank+Math.floor(Object.values(s.records).flat().reduce((x,y)=>x+y,0)/12));
  const free=s=>points(s)-Object.values(s.bag.talents).reduce((x,y)=>x+y,0);
  function valid(s) {
    const b=s.bag;
    if(Object.values(b.pity).some(n=>n>3))return false;
    for(const [slot,id] of Object.entries(b.equipped)){
      if(id!=='' && (!Object.hasOwn(items,id)||items[id].slot!==slot||!b.gear[id].copies))return false;
    }
    for(const {copies,level,stars} of Object.values(b.gear)){
      if(level>10 || stars>5 || !!copies!==!!level || !!copies!==!!stars)return false;
    }
    return free(s)>=0 && [...Object.values(b.skills),...Object.values(b.talents)].every(n=>n<=5);
  }
  function itemStats(id,level,stars) {
    if(!level)return {};
    const grade=Math.floor((stars-1)/2);
    switch(id){
      case 'rifle':return {attack:1+grade,reload:level+stars-1};
      case 'cannon':return {attack:2+grade,hp:level+stars-1};
      case 'jacket':return {hp:4+level+stars*3,production:level+stars-1};
      case 'plate':return {armor:1+grade,hp:level+stars*2};
      case 'scope':return {reload:level+stars*2,attack:stars>=3?1:0};
      case 'pendant':return {coins:level+stars,gem:stars};
      case 'aurora':return {attack:3+grade,reload:5+level+stars};
      case 'aegis':return {armor:2+grade,hp:10+level+stars*3,production:level+stars};
      case 'polaris':return {attack:1+Number(stars>=4),reload:level+stars,coins:level+stars+3,gem:stars+2};
      default:return {};
    }
  }
  function stats(s) {
    const {equipped,gear,skills,talents:t}=s.bag;
    const result={attack:+(t.assault>=3),hp:3*t.bulwark,armor:+(t.bulwark>=3),production:5*t.logistics,
      reload:t.assault*2,coins:0,gem:0,...skills,weapon:items[equipped.weapon]?.name||''};
    for(const id of Object.values(equipped)) if(id){
      const {level,stars}=gear[id];
      for(const [k,n] of Object.entries(itemStats(id,level,stars)))result[k]+=n;
    }
    return result;
  }
  function drop(s,mode,strength=1) {
    const primary={gold:'hide',zombie:'iron',endless:'iron',mine:'iron',guard:'hide',ice:'page',daily:'page',voyage:'hide',gift:'iron'}[mode];
    const gain={[primary+'1']:Math.min(3,Math.max(1,strength))};
    if(mode==='daily'||mode==='gift'||mode==='voyage'||strength>=3)gain.core1=1;
    if(mode==='endless'||mode==='gift')gain.page1=1;
    for(const [id,n] of Object.entries(gain))s.bag.mats[id]+=n;
    return gain;
  }
  const recipes={
    iron:{wood:32,coal:6},hide:{food:12,wood:18},core:{iron1:2,hide1:1,gem:2},page:{hide1:1,gem:2}
  };
  const count=(s,k)=>k==='coins'?s.coins:Object.hasOwn(s.stock,k)?s.stock[k]:s.bag.mats[k];
  const canPay=(s,cost)=>Object.entries(cost).every(([k,n])=>count(s,k)>=n);
  const tier=n=>n<=4?1:n<=7?2:3;

  // A plan describes the exact cost displayed by the UI. It is always rebuilt at purchase time.
  function plan(s,action,k,n=1) {
    const b=s.bag;
    if(action==='synth' && Object.hasOwn(b.mats,k) && [1,5].includes(n)){
      const id=k.slice(0,-1),lv=Number(k.at(-1));
      const price=lv===1?recipes[id]:{[id+(lv-1)]:3};
      const cost=mapKeys(price,r=>price[r]*n);
      return {cost,msg:materials[id]+' Lv.'+lv+' ×'+n,apply:()=>b.mats[k]+=n};
    }
    if(action==='learn' && Object.hasOwn(skills,k) && b.skills[k]<5){
      const next=b.skills[k]+1;
      return {cost:{['page'+Math.ceil(next/2)]:1,gem:next},msg:skills[k].name+' Lv.'+next,apply:()=>b.skills[k]++};
    }
    if(action==='talent' && Object.hasOwn(talents,k) && b.talents[k]<5 && free(s)>0){
      return {cost:{},msg:talents[k].name+' +1',apply:()=>b.talents[k]++};
    }
    if(action==='respec' && free(s)<points(s)){
      return {cost:{},msg:'天赋点已全部返还',apply:()=>b.talents=mapKeys(talents,()=>0)};
    }
    if(!Object.hasOwn(items,k))return null;
    const item=items[k], g=b.gear[k], name=item.name, slot=item.slot;
    if(action==='craft' && item.cost){
      return {cost:item.cost,msg:'已锻造'+name,apply:()=>grant(s,k)};
    }
    if(!g.copies)return null;
    if(action==='wear'){
      const remove=b.equipped[slot]===k;
      return {cost:{},msg:(remove?'已卸下':'已装备')+name,apply:()=>b.equipped[slot]=remove?'':k};
    }
    if(action==='temper' && g.level<10){
      const next=g.level+1;
      return {cost:{[item.main+tier(next)]:1+(next%2),coins:next*2},msg:name+' Lv.'+next,apply:()=>g.level++};
    }
    if(action==='promote' && g.stars<5){
      const next=g.stars+1,spares=g.stars;
      return {cost:{['core'+Math.max(1,next-2)]:1},spares,msg:name+'升至 '+next+' 星',apply:()=>{
        g.copies-=spares;
        g.stars=next;
      }};
    }
    return null;
  }
  function act(s,action,k,n){
    const p=plan(s,action,k,n);
    const fail=msg=>({ok:false,msg,sound:'warning'});
    if(!p)return fail('当前无法执行');
    if(p.spares && s.bag.gear[k].copies<=p.spares)return fail(items[k].source?'副件不足，继续挑战对应副本':'同款副件不足，请先锻造');
    if(!canPay(s,p.cost))return fail('材料或金币不足');
    for(const [key,value] of Object.entries(p.cost)){
      if(key==='coins')s.coins-=value;
      else if(Object.hasOwn(s.stock,key))s.stock[key]-=value;
      else s.bag.mats[key]-=value;
    }
    p.apply();
    return {ok:true,msg:p.msg,sound:action==='wear'?'tap':'upgrade'};
  }
  return {materials,slots,items,skills,talents,labels,qualities,create,points,free,valid,itemStats,stats,drop,plan,act,count,canPay,
    rankGifts,lootTable,rankUp,dungeonDrop,migrate};
})();
if(typeof module!=='undefined')module.exports=Outfit;
