// The simulation runs on whole foreground seconds. No system clock or DOM dependencies.
const Harbor = (() => {
  'use strict';
  const gear=typeof module!=='undefined'?require('./gear.js'):Outfit;
  const rpg=typeof module!=='undefined'?require('./rpg.js'):FrostRPG;
  const regions=typeof module!=='undefined'?require('./regions.js'):HarborRegions;
  const en=typeof harborEnglish!=='undefined' && harborEnglish;
  const t=(zh,eng)=>en?eng:zh;

  // Preserve the original journal strings in saves. Only the displayed text changes
  // when the player switches languages, including for entries from older saves.
  const englishNames=new Map(), savedNames=new Map();
  function title(zh,eng) {
    if(en) {
      englishNames.set(zh,eng);
      savedNames.set(eng,zh);
    }
    return t(zh,eng);
  }
  const savedName=value=>savedNames.get(value)??value;
  if(en) {
    for(const id of gear.rankGifts)if(id)title(gear.chineseName(id),gear.items[id].name);
  }

  const DAY = 75, STORM = 57, MAX_LEVEL = 5;
  const names = {wood:t('木材','Wood'), food:t('口粮','Food'), coal:t('煤炭','Coal'), gem:t('冰晶','Gems')};
  const buildings = {
    tower: {name:title('暖光塔','Beacon'), desc:t('灯火庇护居民，也为归航的船队引路。升级可降低燃料消耗，照亮更远的航道。','The Beacon warms the camp and guides ships home. Upgrade it to save fuel and light new routes.')},
    mill: {name:title('伐木场','Sawmill'), desc:t('把漂来的原木锯成木材，用于建造和升级。','Cuts driftwood into planks for buildings and upgrades.'), resource:'wood', time:10, yield:12},
    kiln: {name:title('炭火坊','Kiln'), desc:t('生产煤炭，给暖光塔添煤就能维持供暖。','Makes coal to keep the Beacon burning.'), resource:'coal', time:12, yield:8},
    garden: {name:title('暖棚','Greenhouse'), desc:t('种植蔬菜，储备远征和度过暴风雪所需的口粮。','Grows food for voyages and blizzards.'), resource:'food', time:12, yield:9},
    lodge: {name:title('渔家旅舍','Lodge'), desc:t('为海上获救的居民提供住所。每次升级将迎来两名新居民，可以分派到生产岗位。','Shelters survivors rescued at sea. Each upgrade brings two new residents you can put to work.')}
  };
  const jobs = ['mill','kiln','garden'];
  const projects = {
    sled: {name:title('雪橇站','Sled Station'),desc:t('雪橇犬每 20 秒自动收取所有产出。','Sled dogs collect all supplies every 20 seconds.'),price:{wood:90,food:20}},
    stove: {name:title('蓄热炉','Furnace'),desc:t('热量不足 40 时自动用 9 煤炭补充供暖。','Automatically burns 9 Coal when Heat drops below 40.'),price:{wood:110,coal:28}},
    buoy: {name:title('引航浮标','Buoy'),desc:t('为远征船指路，之后的航行时间缩短一半。','Guides your fleet and halves the time of future voyages.'),price:{wood:70,gem:12}}
  };
  const routes = [
    {name:title('白帆浅滩','White Sail Shoals'),time:16,food:8,loot:{wood:32,coal:10,gem:3},desc:t('捞起搁浅在浮冰之间的补给箱。','Salvage supply crates trapped between ice floes.')},
    {name:title('蓝冰拱门','Blue Ice Arch'),time:28,food:14,loot:{coal:40,gem:8},desc:t('穿过冰拱，寻找旧矿场的燃料。','Sail under the ice arch to find fuel at the old mine.')},
    {name:title('极光群岛','Aurora Isles'),time:42,food:22,loot:{wood:110,food:30,gem:15},desc:t('跟着北极光，寻找失散的破冰船。','Follow the northern lights to find a missing icebreaker.')}
  ];
  const trades = [
    [{wood:36},{coal:16}], [{food:20},{wood:32}], [{coal:15},{food:18}],
    [{gem:5},{wood:55,food:10}], [{gem:5},{coal:30}], [{wood:90},{gem:4}]
  ];
  const goals = [
    [title('收取木材','Collect Wood'),t('点击伐木场上方的木材气泡，收取第一批木材。','Tap the wood bubble above the Sawmill to collect your first batch.'),'mill',s=>s.woodTaken>0,{wood:24,gem:3}],
    [title('升级暖光塔','Upgrade the Beacon'),t('将暖光塔升至 2 级，让灯火照得更远。','Upgrade the Beacon to Lv.2 so ships can see it from farther away.'),'tower',s=>s.level.tower>=2,{coal:18,gem:3}],
    [title('为灯塔添煤','Fuel the Beacon'),t('在暖光塔里添一次煤，抵御即将到来的风雪。','Add coal to the Beacon once before the blizzard hits.'),'tower',s=>s.fires>0,{food:18,gem:3}],
    [title('首次远征','First Voyage'),t('派一艘船出海，等它归港后收取物资。','Send a ship to sea and collect its cargo when it returns.'),'voyage',s=>s.trips>0,{wood:60,gem:4}],
    [title('安置新居民','New Neighbors'),t('将渔家旅舍升至 2 级，安置两名新居民。','Upgrade the Lodge to Lv.2 to welcome two new residents.'),'lodge',s=>s.level.lodge>=2,{coal:20,gem:5}],
    [title('搭建雪橇站','Build a Sled Station'),t('建造雪橇站，让雪橇犬帮你收取各处的物资。','Build a Sled Station so the dogs can collect supplies for you.'),'build',s=>s.built.sled,{wood:55,gem:5}],
    [title('点亮远海','Light the Way'),t('暖光塔达到 3 级就能照亮前往极光群岛的航路。','Upgrade the Beacon to Lv.3 to open the route to the Aurora Isles.'),'tower',s=>s.level.tower>=3,{food:35,gem:6}],
    [title('穿越极光','Chase the Aurora'),t('完成一次极光群岛远征，迎接远方的同伴。','Complete a voyage to the Aurora Isles and meet your fellow sailors.'),'voyage',s=>s.visited[2],{coal:50,gem:8}],
    [title('守住避风港','Safe Harbor'),t('成功抵御三场暴风雪，让港口成为永久的避风港。','Weather three blizzards to make the harbor a lasting refuge.'),'weather',s=>s.day>3,{wood:150,gem:20}]
  ];

  const trialNames = {zombie:title('冰港尸潮','Icebound Horde'),gold:title('雪橇淘金','Gold Rush'),ice:title('冰海领航','Ice Pilot'),guard:title('雪原守卫','Convoy Guard'),mine:title('矿洞寻宝','Gem Mine')};
  const tripsTitle=title('完成远征','Complete voyages');
  const cargoTitle=title('运送物资','Deliver supplies');
  const clearTitles=Object.fromEntries(Object.entries(trialNames).map(([id,name])=>
    [id,title('通关'+savedName(name),'Clear '+name)]));
  const stages = 12;
  const maxStars=Object.keys(trialNames).length*stages*3;
  // Voyage seasons start after the tutorial and use the simulation clock only.
  const climates = [
    {name:title('融雪季','Thaw'),degrees:5,job:'garden',food:6,desc:t('暖棚产量提高 50%，每晚多消耗 6 口粮。','Greenhouse output rises by 50%. Each night costs 6 extra Food.')},
    {name:title('寒潮季','Cold Snap'),degrees:-8,job:'kiln',heat:30,desc:t('炭火坊产量提高 50%，过夜需 30 热量。','Kiln output rises by 50%. You need 30 Heat overnight.')},
    {name:title('顺风季','Fair Winds'),degrees:2,food:8,desc:t('每次远征归港多带回 12 冰晶，每晚多消耗 8 口粮。','Voyages bring back 12 extra Gems. Each night costs 8 extra Food.')},
    {name:title('漂木季','Driftwood'),degrees:-4,job:'mill',heat:25,desc:t('伐木场产量提高 50%，过夜需 25 热量。','Sawmill output rises by 50%. You need 25 Heat overnight.')}
  ];
  const ports=[title('白桦湾','Birch Bay'),title('海雀岛','Puffin Isle'),title('极昼港','Sunlit Port'),title('蓝鲸角','Blue Whale Point'),title('雾松峡','Mistpine Sound'),title('鲸落湾','Whalefall Bay')];
  const weekOf = s => Math.floor((s.day-4)/7)+1;
  const climate = s => s.day<4 ? null : climates[(weekOf(s)-1)%climates.length];
  const weekStart = () => ({trips:0, clears:0, cargo:0});
  const journeyStart = () => ({wave:0,chart:0,shipments:0,week:weekStart()});
  const beacons = s => Math.floor(s.journey.shipments/3);
  function season(s) {
    if(s.day<4) return null;
    const week=weekOf(s), modes=Object.keys(trialNames), focus=modes[(week-1)%modes.length];
    const targets=[
      ['trips',tripsTitle,2+week%3,'voyage'],
      ['clears',clearTitles[focus],1+week%2,'trials'],
      ['cargo',cargoTitle,3,'relief']
    ];
    return {week,day:1+(s.day-4)%7,climate:climate(s),focus,targets};
  }
  function cargo(s) {
    const count=s.journey.shipments, index=beacons(s);
    const scale=1+Math.min(15,index)*.5;
    const price={wood:Math.floor(120*scale),food:Math.floor(36*scale),coal:Math.floor(24*scale),gem:Math.floor(6*scale)};
    price[['wood','food','coal'][(count+index)%3]]*=2;
    return {index,name:ports[index%ports.length],price,step:count%3};
  }
  function progress(s,key,mode) {
    const active=season(s);
    if(!active || (key==='clears' && active.focus!==mode))return '';
    const w=s.journey.week, [,label,goal]=active.targets.find(([id])=>id===key);
    if(w[key]>=goal || ++w[key]<goal)return '';
    const complete=active.targets.every(([id,,n])=>w[id]===n);
    s.coins+=25;
    s.stock.gem+=10;
    if(complete)s.medals+=3;
    return complete?log.week(s,label):log.order(s,label);
  }
  const offers=[{cost:15,get:{wood:72}},{cost:20,get:{coal:48}},{cost:20,get:{food:55}},{cost:40,get:{gem:12}}];
  const starCount = s=>Object.values(s.records).flat().reduce((a,b)=>a+b,0);
  const achievements = [
    [t('初燃','First Spark'),t('为灯塔添煤 3 次','Fuel the Beacon 3 times'),s=>s.fires>=3,{wood:55,gem:4}],
    [t('满载而归','Full Hold'),t('累计收取 500 木材','Collect 500 Wood'),s=>s.woodTaken>=500,{coal:35,gem:8}],
    [t('灯火通明','Bright Lights'),t('暖光塔升至 5 级','Upgrade the Beacon to Lv.5'),s=>s.level.tower>=5,{gem:20}],
    [t('安居乐业','Home Sweet Home'),t('接纳 12 位居民','Welcome 12 residents'),s=>population(s)>=12,{wood:100,gem:8}],
    [t('海上先锋','Trailblazer'),t('探索全部三条航线','Explore all 3 routes'),s=>s.visited.every(Boolean),{gem:10,food:60}],
    [t('建造大师','Master Builder'),t('建成全部三项设施','Build all 3 facilities'),s=>Object.values(s.built).every(Boolean),{gem:10,coal:60}],
    [t('寻星者','Stargazer'),t('副本累计获得 9 星','Earn 9 dungeon stars'),s=>starCount(s)>=9,{wood:90,gem:12}],
    [t('雪境探险家','Polar Explorer'),t('五种副本各通过 4 关','Clear 4 stages in each of the 5 dungeons'),s=>Object.values(s.records).every(a=>a[3]),{food:90,gem:30}],
    [t('长夜守望','Night Watch'),t('守住港口 7 天','Defend the harbor for 7 days'),s=>s.day>7,{wood:200,gem:40}],
    [t('极光传说','Aurora Legend'),t('集齐全部 '+maxStars+' 颗星','Collect all '+maxStars+' stars'),s=>starCount(s)===maxStars,{gem:100}]
  ];
  const newField=()=>({x:1200,y:930,hp:100,clock:0,kills:0,round:1,trees:0,ores:0,defeated:0,
    burning:false,rests:null});
  function create() {
    return {
      v:1, started:false, day:1, elapsed:0, ticks:0, heat:72, stock:{wood:48,food:36,coal:24,gem:15},
      level:{tower:1,mill:1,kiln:1,garden:1,lodge:1}, crew:{mill:2,kiln:1,garden:1},
      bin:{mill:36,kiln:18,garden:15}, work:{mill:0,kiln:0,garden:0}, built:{sled:false,stove:false,buoy:false},
      trip:null, trips:0, visited:[false,false,false], goal:0, gift:0, fires:0, woodTaken:0, read:false,
      rank:1, medals:0, coins:0, awards:achievements.map(()=>false), journey:journeyStart(), bag:gear.create(),
      records:Object.fromEntries(Object.keys(trialNames).map(k=>[k,Array(stages).fill(0)])),
      blocked:false, victory:false, field:newField(), rpg:rpg.create(),travel:regions.create(), log:[welcome]
    };
  }

  function restore(raw) {
    try {
      const s = JSON.parse(raw);
      if(s?.v===1 && !Object.hasOwn(s,'journey')) s.journey=journeyStart();
      if(s?.v===1)gear.migrate(s);
      if(s?.v===1 && !Object.hasOwn(s,'field'))s.field=newField();
      if(s?.v===1 && !Object.hasOwn(s,'travel'))s.travel=regions.create();
      if(s?.v===1 && !Object.hasOwn(s,'rpg'))s.rpg=rpg.create();
      if(s?.v===1 && s.rpg && !Object.hasOwn(s.rpg,'hunt')&&!Object.hasOwn(s.rpg,'bounties')){
        s.rpg.hunt=[false,false,false];s.rpg.bounties=0;
      }
      function valid(x, schema) {
        if (Array.isArray(schema)) return Array.isArray(x) && (schema===template.log || x.length===schema.length) && schema.every((v,i)=>valid(x[i],v));
        if (schema === null) return true;
        if (typeof schema === 'object') return x && Object.keys(x).length===Object.keys(schema).length && Object.keys(schema).every(k=>valid(x[k],schema[k]));
        if (typeof schema === 'number') return Number.isSafeInteger(x) && x>=0 && x<=1e12;
        return typeof x===typeof schema;
      }
      const template=create();
      if (!valid(s,template) || s.v!==1 || s.day<1 || s.goal>goals.length || s.heat>100 || s.elapsed>DAY ||
          s.rank<1 || s.rank>8 || s.log.length>12 || s.log.some(x=>x.length>150) ||
          Object.values(s.records).some(a=>a.some((n,i)=>n>3 || (i>0 && n && !a[i-1]))) ||
          s.log.some(x=>typeof x!=='string') || s.visited.length!==3 || idle(s)<0 ||
          Object.values(s.level).some(n=>n<1 || n>MAX_LEVEL) || jobs.some(k=>s.crew[k]>5 || s.bin[k]>capacity(s,k)) ||
          (s.trip!==null && (!valid(s.trip,{id:0,left:0,total:0}) || !routes[s.trip.id] || s.trip.left>s.trip.total ||
            ![routes[s.trip.id].time,duration(s,s.trip.id)].includes(s.trip.total)))) return null;
      const validField=f=>valid(f,template.field)&&f.x>=64&&f.y>=64&&f.x<=2336&&f.y<=1736&&
        f.hp<=300&&f.round>=1&&(f.rests===null||Array.isArray(f.rests)&&f.rests.length<=512&&
          f.rests.every(e=>valid(e,[0,0])&&e[0]<=999&&e[1]<=f.clock+150));
      if(!validField(s.field)||!regions.valid(s.travel,validField))return null;
      const active=season(s);
      if(!rpg.valid(s) || !gear.valid(s) || s.journey.chart>s.day || (active
        ? active.targets.some(([id,,n])=>s.journey.week[id]>n)
        : s.journey.shipments || Object.values(s.journey.week).some(Boolean)))return null;
      return s;
    } catch { return null; }
  }

  const population = s => 4 + 2*s.level.lodge;
  const idle = s => population(s) - jobs.reduce((total,k)=>total+s.crew[k],0);
  const storm = s => s.elapsed>=STORM;
  const temperature = s => -(20 + Math.min(s.day,8)*3 + (storm(s)?14:0)) + (climate(s)?.degrees||0);
  const ration = s => 12 + 6*Math.min(s.day-1,4) + (climate(s)?.food||0);
  const minHeat = s => climate(s)?.heat||20;
  const loot = (s,i) => {
    const base=routes[i].loot;
    return {...base,gem:base.gem+beacons(s)+gear.stats(s).gem+(climate(s)===climates[2]?12:0)};
  };
  const required = s => Math.min(3,s.day);
  const enough = (s,p) => Object.entries(p).every(([k,n])=>s.stock[k]>=n);
  const need = (s,p) => Object.entries(p).filter(([k,n])=>s.stock[k]<n).map(([k,n])=>{
    const count=n-s.stock[k];
    return count+' '+(en && k==='gem' && count===1?'Gem':names[k]);
  }).join(t('、',', '));
  const output = (s,k) => buildings[k].yield * (s.crew[k]+1) * (s.level[k]+1)/2;
  const batch = (s,k) => Math.floor(output(s,k) * (100+(s.rank-1)*5+gear.stats(s).production) * (climate(s)?.job===k?1.5:1)/100);
  const capacity = (s,k) => buildings[k].yield * 12 * (s.level[k]+1)/2;
  const period = (s,k) => buildings[k].time * (s.heat ? 1 : 2);
  const duration = (s,i) => routes[i].time/(s.built.buoy?2:1);
  const gift = s => ({wood:30,food:10,coal:10,gem:3});
  const price = (s,k) => {
    const n=s.level[k];
    if(n>=MAX_LEVEL) return null;
    if(k==='tower') return {wood:72*n,coal:12*n};
    if(k==='lodge') return {wood:55*n,food:15*n};
    return {wood:40*n,coal:6*n};
  };
  const blockers = s => [
    s.level.tower<required(s) && t('暖光塔需升到 '+required(s)+' 级','Upgrade the Beacon to Lv.'+required(s)),
    s.heat<minHeat(s) && t('热量不足 '+minHeat(s),'Keep Heat at '+minHeat(s)+' or higher'),
    s.stock.food<ration(s) && t('缺少 '+(ration(s)-s.stock.food)+' 口粮','Collect '+(ration(s)-s.stock.food)+' more Food')
  ].filter(Boolean);
  function change(s,items,sign=1) {
    for(const [key,n] of Object.entries(items)) s.stock[key]+=n*sign;
  }
  const welcome='破冰船已靠岸。守住灯塔，渡过三场暴风雪。';
  const formats=[];
  // Each %s is a number or a title in the same order in both languages.
  function journalEntry(zh,eng) {
    function fill(template,values) {
      let i=0;
      return template.replace(/%s/g,()=>values[i++]);
    }
    if(en) {
      const pattern=zh.split('%s').map(part=>part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('(.+?)');
      formats.push([new RegExp('^'+pattern+'$'),values=>fill(eng,values.map(v=>englishNames.get(v)??v))]);
    }
    return (s,...values)=>{
      const text=fill(zh,values.map(savedName));
      s.log.unshift('第 '+s.day+' 天 · '+text);
      s.log.length=Math.min(s.log.length,12);
      return en?fill(eng,values):text;
    };
  }
  const log={
    order:journalEntry('%s达标，+25 金币、10 冰晶','%s ✓ +25 Coins, +10 Gems'),
    week:journalEntry('%s达标，+25 金币、10 冰晶，全周完成 +3 勋章','%s ✓ +25 Coins, +10 Gems. All orders complete! +3 Medals'),
    upgrade:journalEntry('%s升至 %s 级','%s upgraded to Lv.%s'),
    built:journalEntry('%s建造完成','%s built'),
    depart:journalEntry('远征队驶向%s','Fleet bound for %s'),
    cargo:journalEntry('收回%s的物资','Collected cargo from %s'),
    beacon:journalEntry('点亮%s灯塔，远征永久多带回 1 冰晶','Beacon lit at %s. +1 Gem on every voyage.'),
    delivery:journalEntry('物资已送抵%s，+15 金币','Supplies delivered to %s. +15 Coins'),
    goal:journalEntry('完成「%s」','Completed “%s”'),
    rank:journalEntry('船长升至 %s 级，获赠%s','Captain reached Lv.%s and received %s'),
    trial:journalEntry('%s 第 %s 关 · %s 星','%s · Stage %s · %s ★'),
    daily:journalEntry('破解今日海图','Solved the Daily Chart'),
    wave:journalEntry('守住无尽尸潮第 %s 波','Survived Endless Horde wave %s'),
    night:journalEntry('渡过风雪，消耗 %s 口粮，获得 5 冰晶','Survived the blizzard. −%s Food, +5 Gems'),
    season:journalEntry('第 %s 航季 · %s，新委托已送达','Season %s · %s. New orders available!')
  };
  function formatLog(line) {
    if(!en)return line;
    if(line===welcome)return 'The icebreaker has docked. Guard the Beacon through three blizzards.';
    const day=/^第 (\d+) 天 · (.+)$/.exec(line);
    if(day)for(const [pattern,render] of formats) {
      const parts=pattern.exec(day[2]);
      if(parts)return 'Day '+day[1]+' · '+render(parts.slice(1));
    }
    return line;
  }
  function harvest(s,k) {
    const amount=s.bin[k];
    s.bin[k]=0;
    if(k==='mill') s.woodTaken+=amount;
    return {[buildings[k].resource]:amount};
  }
  function fuel(s) {
    s.stock.coal-=9;
    s.heat=Math.min(100,s.heat+50);
    s.fires++;
  }

  // All purchases are validated against the current state, including those from a stale panel.
  function act(s,action,k,delta) {
    const fail=msg=>({ok:false,msg,sound:'warning'});
    const pay=p=>change(s,p,-1);
    const done=(msg,sound='tap',gain=null)=>{
      if(gain) change(s,gain);
      if(!['info','crew'].includes(action)) s.started=true;
      return {ok:true,msg,sound,gain};
    };
    switch(action) {
      case 'collect': {
        if(!jobs.includes(k) || !s.bin[k]) return fail(t('还在生产中','Still in production'));
        return done('',buildings[k].resource,harvest(s,k));
      }
      case 'upgrade': {
        if(!Object.hasOwn(buildings,k)) return fail(t('无效建筑','Unknown building'));
        const cost=price(s,k);
        if(!cost) return fail(t('已达到最高等级','Already at max level'));
        if(!enough(s,cost)) return fail(t('还需 ','Need ')+need(s,cost));
        pay(cost);
        s.level[k]++;
        return done(log.upgrade(s,buildings[k].name,s.level[k]),'upgrade');
      }
      case 'construct': {
        if(!Object.hasOwn(projects,k) || s.built[k]) return fail(t('无法重复建造','Already built'));
        const project=projects[k];
        if(!enough(s,project.price)) return fail(t('还需 ','Need ')+need(s,project.price));
        pay(project.price);
        s.built[k]=true;
        return done(log.built(s,project.name),'upgrade');
      }
      case 'fuel':
        if(s.heat>=100) return fail(t('热量已满','Heat is full'));
        if(s.stock.coal<9) return fail(t('还需 ','Need ')+need(s,{coal:9}));
        fuel(s);
        return done(t('暖光塔热量已补至 ','Beacon Heat restored to ')+s.heat,'coal');
      case 'crew':
        if(!jobs.includes(k) || ![1,-1].includes(delta)) return fail(t('无法分配','Cannot assign residents'));
        if(delta>0 && idle(s)<1) return fail(t('没有空闲居民，请从其他岗位调配','Everyone is busy. Move a resident from another job.'));
        if(delta<0 && s.crew[k]===0) return fail(t('此处已无人值守','No one is working here'));
        if(delta>0 && s.crew[k]>=5) return fail(t('岗位已满','All positions filled'));
        s.crew[k]+=delta;
        return done('');
      case 'depart': {
        const r=routes[k];
        if(!Number.isInteger(k)||!r||s.trip) return fail(t('已有船队在外','Your fleet is already at sea'));
        if(s.level.tower<k+1) return fail(t('请先升级暖光塔','Upgrade the Beacon first'));
        if(s.stock.food<r.food) return fail(t('远征口粮不足','Not enough Food for this voyage'));
        pay({food:r.food});
        s.trip={id:k,left:duration(s,k),total:duration(s,k)};
        log.depart(s,r.name);
        return done(t('启航前往','Setting sail for ')+r.name,'horn');
      }
      case 'return': {
        if(!s.trip || s.trip.left>0) return fail(t('船队尚未归港','Your fleet is still at sea'));
        const i=s.trip.id;
        s.visited[i]=true;
        s.trips++;
        s.trip=null;
        log.cargo(s,routes[i].name);
        return {...done(progress(s,'trips') || t('远征归来','Fleet returned'),'quest',loot(s,i)),materials:gear.drop(s,'voyage',i+1)};
      }
      case 'deliver': {
        const order=cargo(s);
        if(s.day<4 || k!==s.journey.shipments)return fail(t('请先查看当前援建计划','Check the current relief order first'));
        if(!enough(s,order.price))return fail(t('还需 ','Need ')+need(s,order.price));
        pay(order.price);
        s.journey.shipments++;
        s.coins+=15;
        const msg=order.step===2?log.beacon(s,order.name):log.delivery(s,order.name);
        return done(progress(s,'cargo') || msg,'quest');
      }
      case 'trade': {
        if(!Number.isInteger(k)||!trades[k]) return fail(t('交易不存在','Trade unavailable'));
        const [give,get]=trades[k];
        if(!enough(s,give)) return fail(t('还需 ','Need ')+need(s,give));
        pay(give);
        return done(t('交易成功','Trade complete'),'quest',get);
      }
      case 'claim': {
        const g=goals[s.goal];
        if(!g || !g[3](s)) return fail(t('任务尚未完成','Quest incomplete'));
        log.goal(s,g[0]);
        s.goal++;
        return done(t('任务奖励','Quest reward'),'quest',g[4]);
      }
      case 'shop':
        if(!Number.isInteger(k) || !offers[k] || s.coins<offers[k].cost) return fail(t('金币不足，挑战副本可获得金币','Not enough Coins. Earn more in dungeons.'));
        s.coins-=offers[k].cost;
        return done(t('兑换成功','Purchase complete'),'quest',offers[k].get);
      case 'award':
        if(!Number.isInteger(k) || !achievements[k] || s.awards[k] || !achievements[k][2](s)) return fail(t('尚不可领取','Reward unavailable'));
        s.awards[k]=true;
        return done(t('成就奖励','Achievement reward'),'quest',achievements[k][3]);
      case 'rank': {
        if(s.rank>=8 || s.medals<s.rank*2) return fail(t('勋章不足或已满级','Too few Medals or already at max level'));
        s.medals-=s.rank*2;
        s.rank++;
        const equipment=gear.rankUp(s);
        const msg=log.rank(s,s.rank,gear.items[equipment].name);
        return {...done(msg,'upgrade'),equipment};
      }
      case 'gift':
        if(s.day===s.gift) return fail(t('今日补给已领取','Daily supplies already claimed'));
        s.gift=s.day;
        return {...done(t('港口补给','Harbor supplies'),'quest',gift(s)),materials:gear.drop(s,'gift',2)};
      default: return fail(t('当前无法执行','Action unavailable'));
    }
  }

  function finishTrial(s,k,stage,stars,picked=0) {
    if(!Object.hasOwn(trialNames,k) || !Number.isInteger(stage) || stage<0 || stage>=stages ||
      !Number.isInteger(stars) || stars<1 || stars>3 || (stage>0 && s.records[k][stage-1]===0)) return null;
    const old=s.records[k][stage], better=Math.max(0,stars-old);
    const coins=(k==='gold' && Number.isSafeInteger(picked) && picked>0?picked:stars*3)+gear.stats(s).coins;
    s.coins+=coins;
    const medals=better+(old===0?1:0);
    const gain={wood:stars*5+(old?0:20),food:stars*2,coal:stars*3};
    if(better) gain.gem=better*2;
    s.records[k][stage]=Math.max(old,stars);
    s.medals+=medals;
    change(s,gain);
    log.trial(s,trialNames[k],stage+1,stars);
    s.started=true;
    const equipment=gear.dungeonDrop(s,k,old===0&&(stage+1)%3===0);
    rpg.record(s,'trial');
    return {stars,medals,gain,coins,equipment,materials:gear.drop(s,k,stars),bonus:progress(s,'clears',k)};
  }

  // The attempt number prevents a late callback from settling an earlier wave twice.
  function finishChallenge(s,mode,attempt,stars) {
    const daily=mode==='daily', wave=s.journey.wave+1;
    if(daily) {
      if(attempt!==s.day || s.journey.chart===s.day || !Number.isInteger(stars) || stars<1 || stars>3)return null;
      s.journey.chart=s.day;
    } else {
      if(mode!=='endless'||attempt!==wave)return null;
      s.journey.wave=wave;
    }
    const bonusWave=!daily && wave%3===0;
    const coins=(daily?15+stars*5:bonusWave?30:12)+gear.stats(s).coins;
    const medals=daily||bonusWave?1:0;
    const gain=daily?{food:30,gem:5}:{wood:30,coal:20,gem:bonusWave?10:3};
    s.coins+=coins;
    s.medals+=medals;
    change(s,gain);
    s.started=true;
    if(daily)log.daily(s);
    else log.wave(s,wave);
    const equipment=gear.dungeonDrop(s,mode,bonusWave);
    rpg.record(s,'trial');
    return {stars:daily?stars:0,coins,medals,gain,equipment,materials:gear.drop(s,mode,daily?stars:bonusWave?3:1),bonus:progress(s,'clears',daily?'ice':'zombie')};
  }

  function tick(s) {
    if(!s.started || s.victory) return [];
    const events=[];
    s.ticks++;
    // When the storm has blocked a crossing, stop heat loss, but keep all jobs running.
    if(s.elapsed<DAY) {
      s.elapsed++;
      if(s.ticks%2===0) s.heat=Math.max(0,s.heat-1);
      if(storm(s) && s.elapsed%(s.level.tower+1)===0) s.heat=Math.max(0,s.heat-1);
      if(s.elapsed===STORM) events.push({msg:t('暴风雪来临，检查灯塔与口粮','Blizzard! Check the Beacon and your Food.'),sound:'warning'});
    }
    if(s.built.stove && s.heat<40 && s.stock.coal>=9) fuel(s);
    if(s.trip && s.trip.left>0 && --s.trip.left===0) events.push({msg:t('远征队已归港，点击船只收货','Fleet home! Tap the ship to collect cargo.'),sound:'horn'});
    for(const k of jobs) {
      if(s.bin[k]<capacity(s,k) && ++s.work[k]>=period(s,k)) {
        s.bin[k]=Math.min(capacity(s,k),s.bin[k]+batch(s,k));
        s.work[k]=0;
      }
      if(s.built.sled && s.ticks%20===0 && s.bin[k]) change(s,harvest(s,k));
    }
    if(s.elapsed===DAY) {
      if(blockers(s).length) {
        if(!s.blocked) events.push({msg:t('风雪封港，请点击天气查看缺少的物资','Port closed. Tap the weather to see what you need.'),sound:'warning'});
        s.blocked=true;
      } else {
        const cost=ration(s);
        s.stock.food-=cost;
        s.stock.gem+=5;
        log.night(s,cost);
        s.blocked=false;
        s.day++;
        s.elapsed=0;
        if(s.day>=4 && (s.day-4)%7===0) {
          s.journey.week=weekStart();
          const msg=log.season(s,weekOf(s),climate(s).name);
          events.push({msg,sound:'horn'});
        }
        s.victory=s.day===4;
        events.push({msg:t('风雪已过，迎来第 '+s.day+' 天','The storm has passed. Day '+s.day+' begins.'),sound:s.victory?'win':'quest'});
      }
    }
    return events;
  }
  return {DAY,STORM,MAX_LEVEL,names,buildings,jobs,projects,routes,trades,goals,create,restore,population,idle,
    formatLog,storm,temperature,ration,required,enough,need,batch,capacity,period,duration,gift,price,blockers,act,tick,
    enterRegion:(s,id)=>regions.enter(s,id,newField),
    trialNames,stages,starCount,achievements,finishTrial,maxStars,offers,finishChallenge,season,cargo,loot,minHeat,beacons};
})();
if(typeof module!=='undefined') module.exports=Harbor;
