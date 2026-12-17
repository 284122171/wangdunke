// Inventory, crafting and build bonuses. All values used in a recipe come from the save.
const Outfit = (() => {
  'use strict';
  const en=typeof harborEnglish!=='undefined'&&harborEnglish;
  const t=(zh,eng)=>en?eng:zh;
  const materials={iron:t('寒铁','Frost Iron'),hide:t('雪兽皮','Snow Hide'),core:t('极光核心','Aurora Core'),page:t('技能书','Skill Book')};
  const slots={weapon:t('武器','Weapon'),armor:t('防具','Armor'),charm:t('饰品','Charm')};
  const itemName=(zh,eng)=>({name:t(zh,eng),zh});
  const items={
    rifle:{...itemName('巡夜步枪','Night Rifle'),slot:'weapon',cost:{iron1:4,hide1:1},main:'iron',
      desc:t('加快换弹，提升枪械与车队火力。','Boosts gun and convoy damage and shortens reloads.')},
    cannon:{...itemName('霜纹重炮','Frost Cannon'),slot:'weapon',cost:{iron1:7,core1:1},main:'iron',
      desc:t('提高火力并增加防线与车队耐久。','Adds firepower and gives your defenses and convoy more HP.')},
    jacket:{...itemName('绒雪大衣','Snow Coat'),slot:'armor',cost:{hide1:4,iron1:1},main:'hide',
      desc:t('抵御寒风，提高耐久与营地生产效率。','Keeps out the cold and boosts HP and camp output.')},
    plate:{...itemName('寒铁重甲','Iron Plate'),slot:'armor',cost:{iron1:6,hide1:3},main:'iron',
      desc:t('削减每次受到的伤害，提高耐久。','Adds HP and reduces damage from each hit.')},
    scope:{...itemName('极地瞄镜','Polar Scope'),slot:'charm',cost:{iron1:3,core1:1},main:'iron',
      desc:t('加快换弹，达到 3 星后额外提高攻击。','Reload faster. Gain extra attack at 3 stars.')},
    pendant:{...itemName('远航吊坠',"Sailor's Charm"),slot:'charm',cost:{hide1:3,core1:1},main:'hide',
      desc:t('副本额外获得金币，船队归来多带回冰晶。','Earn extra coins in dungeons and bring back more gems from voyages.')},
    aurora:{...itemName('极光铳','Aurora Gun'),slot:'weapon',main:'iron',
      desc:t('极地远征队的珍藏，兼具火力与换弹速度。','A polar expedition relic with high attack and a quick reload.'),
      source:t('冰港尸潮、雪原守卫、无尽尸潮','Icebound Horde, Convoy Guard, Endless Horde')},
    aegis:{...itemName('凛冬战甲','Winter Aegis'),slot:'armor',main:'iron',
      desc:t('重型护甲同时增强耐久和营地生产。','Heavy armor that also boosts HP and camp output.'),
      source:t('矿洞寻宝、雪橇淘金','Gem Mine, Gold Rush')},
    polaris:{...itemName('北辰星徽','North Star'),slot:'charm',main:'hide',
      desc:t('随星光导航，强化攻击、换弹和远征收益。','Adds attack, speeds up reloads and increases dungeon and voyage rewards.'),
      source:t('冰海领航、每日海图','Ice Pilot, Daily Chart')},
    thorn:{...itemName('荆棘弩','Thorn Bow'),slot:'weapon',main:'iron',map:1,source:t('苍翠林海','Greenveil Woods'),
      desc:t('藤蔓缠紧弩臂，提升攻击和换弹速度，也能提高营地产量。','Vine-bound limbs boost attack and reload speed. Camp output also rises.')},
    copper:{...itemName('赤铜铠','Copper Plate'),slot:'armor',main:'iron',map:2,source:t('赤铜矿渊','Copper Depths'),
      desc:t('铆接铜板提高护甲与耐久，升至 3 星后额外增加攻击。','Riveted plates add armor and HP. Gain extra attack at 3 stars.')},
    bone:{...itemName('骨纹戒','Bone Ring'),slot:'charm',main:'hide',map:3,source:t('白骨遗城','Bonekeep'),
      desc:t('古老的骨纹强化攻击与护甲，缩短换弹时间。','Ancient carvings boost attack and armor and shorten reloads.')},
    ember:{...itemName('熔火炮','Ember Cannon'),slot:'weapon',main:'iron',map:4,source:t('熔火裂谷','Ember Rift'),
      desc:t('以熔岩为炮芯的重武器，大幅提高攻击与耐久。','A heavy cannon with a molten core. Greatly boosts attack and HP.')},
    tide:{...itemName('潮汐甲','Tide Armor'),slot:'armor',main:'hide',map:5,source:t('沉船海湾','Shipwreck Bay'),
      desc:t('贝鳞护身，提高护甲、耐久和产量。船队归来多带回冰晶。','Shell scales add armor, HP and camp output. Voyages bring back more gems.')},
    star:{...itemName('星辉坠','Star Pendant'),slot:'charm',main:'hide',map:6,source:t('星辉神殿','Starfall Temple'),
      desc:t('星光照亮航道，提升攻击与产量，增加副本金币与远征冰晶。','Starlight boosts attack and camp output. Earn more dungeon coins and voyage gems.')}
  };
  const chineseName=id=>items[id]?.zh;
  const mapItems=Object.keys(items).filter(id=>items[id].map);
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
    grenade:{name:t('深寒冰爆','Deep Freeze'),desc:t('冰爆弹每级增加 1 伤害，减速时间延长 0.15 秒。','Each level adds 1 grenade damage and slows enemies for 0.15s longer.')},
    repair:{name:t('战地抢修','Field Repairs'),desc:t('雪原守卫每级多修复 4 耐久，盾反伤害增加 1。','In Convoy Guard, each level restores 4 more HP per repair and adds 1 damage to shield counters.')},
    mining:{name:t('精准采矿','Precision Mining'),desc:t('矿洞寻宝每级多 1 步，三星目标保持不变。','Each level grants 1 extra move in Gem Mine. The three-star target stays the same.')}
  };
  const talents={
    assault:{name:t('强攻','Assault'),desc:t('每点缩短 2% 换弹时间，达到 3 点时攻击再加 1。','Each point cuts reload time by 2%. Gain 1 attack at 3 points.')},
    bulwark:{name:t('坚守','Bulwark'),desc:t('每点增加 3 耐久，达到 3 点时护甲再加 1。','Each point adds 3 HP. Gain 1 armor at 3 points.')},
    logistics:{name:t('后勤','Logistics'),desc:t('每点额外增加 5% 营地产量。','Each point raises camp output by 5%.')}
  };
  const labels={attack:t('攻击','Attack'),armor:t('护甲','Armor'),hp:t('耐久','HP'),reload:t('换弹耗时','Reload'),
    production:t('产量','Output'),coins:t('副本金币','Dungeon coins'),gem:t('远征冰晶','Voyage gems')};
  // Socket 0 is empty. Each item keeps its learned tiers when another rune is selected.
  const runes=[
    {name:t('赤焰','Flame'),bonus:l=>({attack:l})},
    {name:t('坚冰','Ice'),bonus:l=>({hp:5*l,armor:+(l>=2)})},
    {name:t('疾风','Gale'),bonus:l=>({reload:3*l,production:4*l})}
  ];
  const engravingCosts=[{shards:3},{shards:6,coins:10},{shards:12,coins:25}];
  const mapKeys=(object,make)=>Object.fromEntries(Object.keys(object).map(k=>[k,make(k)]));
  const emptyGear=()=>({copies:0,level:0,stars:0});
  const emptySocket=()=>({active:0,levels:runes.map(()=>0)});
  const qualities=[1,2,3];
  function create() {
    const mats={};
    for(const k in materials) for(const l of qualities)mats[k+l]=0;
    Object.assign(mats,{iron1:10,hide1:6,core1:1,page1:2});
    return {
      mats,pity:counters(),shards:0,runes:mapKeys(items,emptySocket),
      gear:mapKeys(items,emptyGear),equipped:mapKeys(slots,()=>''),
      skills:mapKeys(skills,()=>0),talents:mapKeys(talents,()=>0)
    };
  }
  function migrate(s) {
    if(!Object.hasOwn(s,'bag'))s.bag=create();
    if(!Object.hasOwn(s.bag,'pity')){
      s.bag.pity=counters();
      for(const id of Object.keys(s.bag.pity))s.bag.gear[id]=emptyGear();
    }
    // A pre-expansion inventory lacks the entire set. Do not repair a partially corrupted set.
    const {gear,runes}=s.bag;
    if(mapItems.every(id=>!Object.hasOwn(gear,id)&&(!runes||!Object.hasOwn(runes,id)))){
      for(const id of mapItems){
        gear[id]=emptyGear();
        if(runes)runes[id]=emptySocket();
      }
    }
    if(!Object.hasOwn(s.bag,'shards') && !Object.hasOwn(s.bag,'runes')){
      s.bag.shards=0;
      s.bag.runes=mapKeys(items,emptySocket);
    }
  }
  const points=s=>Math.min(10,s.rank+Math.floor(Object.values(s.records).flat().reduce((x,y)=>x+y,0)/12));
  const free=s=>points(s)-Object.values(s.bag.talents).reduce((x,y)=>x+y,0);
  function valid(s) {
    const b=s.bag;
    if(Object.values(b.pity).some(n=>n>3))return false;
    if(!Number.isSafeInteger(b.shards)||b.shards<0||!b.runes||Object.keys(b.runes).length!==Object.keys(items).length)return false;
    for(const [slot,id] of Object.entries(b.equipped)){
      if(id!=='' && (!Object.hasOwn(items,id)||items[id].slot!==slot||!b.gear[id].copies))return false;
    }
    for(const id of Object.keys(items)){
      const {copies,level,stars}=b.gear[id];
      if(level>10 || stars>5 || !!copies!==!!level || !!copies!==!!stars)return false;
      const socket=b.runes[id];
      if(!socket || !Array.isArray(socket.levels) || socket.levels.length!==runes.length)return false;
      const {active,levels}=socket;
      if(!Number.isInteger(active)||active<0||active>runes.length||(active && !levels[active-1]))return false;
      if(levels.some(l=>!Number.isInteger(l)||l<0||l>engravingCosts.length||(!copies && l)))return false;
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
      case 'thorn':return {attack:2+grade,reload:2+level+stars,production:level+stars-1};
      case 'copper':return {armor:2+grade,hp:6+level+stars*2,attack:+(stars>=3)};
      case 'bone':return {attack:1+Number(stars>=3),armor:1,reload:level+stars*2};
      case 'ember':return {attack:3+grade,hp:6+level+stars*2};
      case 'tide':return {armor:1+grade,hp:8+level+stars*3,production:2+level+stars,gem:stars};
      case 'star':return {attack:1,production:level+stars,coins:level+stars+2,gem:stars+1};
      default:return {};
    }
  }
  function gearStats(s,id,level=s.bag.gear[id].level,stars=s.bag.gear[id].stars) {
    const result=itemStats(id,level,stars);
    const {active,levels}=s.bag.runes[id];
    if(active){
      const bonus=runes[active-1].bonus(levels[active-1]);
      for(const [k,n] of Object.entries(bonus))result[k]=(result[k]||0)+n;
    }
    return result;
  }
  function stats(s) {
    const {equipped,skills,talents:t}=s.bag;
    const result={attack:+(t.assault>=3),hp:3*t.bulwark,armor:+(t.bulwark>=3),production:5*t.logistics,
      reload:t.assault*2,coins:0,gem:0,...skills,weapon:items[equipped.weapon]?.name||''};
    for(const id of Object.values(equipped)) if(id){
      for(const [k,n] of Object.entries(gearStats(s,id)))result[k]+=n;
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
  const count=(s,k)=>k==='coins'?s.coins:k==='shards'?s.bag.shards:Object.hasOwn(s.stock,k)?s.stock[k]:s.bag.mats[k];
  const canPay=(s,cost)=>Object.entries(cost).every(([k,n])=>count(s,k)>=n);
  const tier=n=>n<=4?1:n<=7?2:3;

  // A plan describes the exact cost displayed by the UI. It is always rebuilt at purchase time.
  function plan(s,action,k,n) {
    const b=s.bag;
    if(action==='synth' && n===undefined)n=1;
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
      return {cost:{},msg:t('天赋点已全部返还','All talent points refunded'),apply:()=>b.talents=mapKeys(talents,()=>0)};
    }
    if(!Object.hasOwn(items,k))return null;
    const item=items[k], g=b.gear[k], name=item.name, slot=item.slot;
    if(action==='craft' && item.cost){
      return {cost:item.cost,msg:t('已锻造','Forged ')+name,apply:()=>grant(s,k)};
    }
    if(!g.copies)return null;
    if(action==='engrave'){
      if(!Number.isInteger(n)||n<0||n>runes.length)return null;
      const socket=b.runes[k];
      if(!n)return socket.active?{cost:{},msg:t('已取下符文，保留铭刻等级','Rune removed. Its level is saved.'),apply:()=>socket.active=0}:null;
      const rune=runes[n-1],level=socket.levels[n-1];
      if(level && socket.active!==n)return {cost:{},msg:t('已镶嵌','Set ')+rune.name+' Lv.'+level,apply:()=>socket.active=n};
      if(level>=engravingCosts.length)return null;
      return {cost:{...engravingCosts[level]},msg:rune.name+' Lv.'+(level+1),apply:()=>{
        socket.levels[n-1]++;
        socket.active=n;
      }};
    }
    if(action==='wear'){
      const remove=b.equipped[slot]===k;
      return {cost:{},msg:(remove?t('已卸下','Unequipped '):t('已装备','Equipped '))+name,apply:()=>b.equipped[slot]=remove?'':k};
    }
    if(action==='temper' && g.level<10){
      const next=g.level+1;
      return {cost:{[item.main+tier(next)]:1+(next%2),coins:next*2},msg:name+' Lv.'+next,apply:()=>g.level++};
    }
    if(action==='promote' && g.stars<5){
      const next=g.stars+1,spares=g.stars;
      return {cost:{['core'+Math.max(1,next-2)]:1},spares,msg:name+t('升至 ',' reached ')+next+t(' 星',' stars'),apply:()=>{
        g.copies-=spares;
        g.stars=next;
      }};
    }
    return null;
  }
  function act(s,action,k,n){
    const p=plan(s,action,k,n);
    const fail=msg=>({ok:false,msg,sound:'warning'});
    if(!p)return fail(t('当前无法执行','Unavailable right now'));
    if(p.spares && s.bag.gear[k].copies<=p.spares){
      if(items[k].map)return fail(t('副件不足，前往'+items[k].source+'击败守关首领','Need more copies. Beat the boss in '+items[k].source+'.'));
      return fail(items[k].source?t('副件不足，继续挑战对应副本','Earn more copies in the listed dungeons.'):t('同款副件不足，请先锻造','Forge more copies first.'));
    }
    if(!canPay(s,p.cost))return fail(t('材料或金币不足','Not enough materials or coins'));
    for(const [key,value] of Object.entries(p.cost)){
      if(key==='coins')s.coins-=value;
      else if(key==='shards')s.bag.shards-=value;
      else if(Object.hasOwn(s.stock,key))s.stock[key]-=value;
      else s.bag.mats[key]-=value;
    }
    p.apply();
    return {ok:true,msg:p.msg,sound:action==='wear'?'tap':'upgrade'};
  }
  return {materials,slots,items,skills,talents,labels,qualities,create,points,free,valid,itemStats,stats,drop,plan,act,count,canPay,
    rankGifts,lootTable,rankUp,dungeonDrop,migrate,runes,gearStats,grant,mapItems,chineseName};
})();
if(typeof module!=='undefined')module.exports=Outfit;
