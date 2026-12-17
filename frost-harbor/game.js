// The simulation runs on whole foreground seconds. No system clock or DOM dependencies.
const Harbor = (() => {
  'use strict';
  const gear=typeof module!=='undefined'?require('./gear.js'):Outfit;
  const DAY = 75, STORM = 57, MAX_LEVEL = 5;
  const names = {wood:'木材', food:'口粮', coal:'煤炭', gem:'冰晶'};
  const buildings = {
    tower: {name:'暖光塔', desc:'灯火庇护居民，也为归航的船队引路。升级可降低燃料消耗，照亮更远的航道。'},
    mill: {name:'伐木场', desc:'把漂来的原木锯成木材，用于建造和升级。', resource:'wood', time:10, yield:12},
    kiln: {name:'炭火坊', desc:'生产煤炭，给暖光塔添煤就能维持供暖。', resource:'coal', time:12, yield:8},
    garden: {name:'暖棚', desc:'种植蔬菜，储备远征和度过暴风雪所需的口粮。', resource:'food', time:12, yield:9},
    lodge: {name:'渔家旅舍', desc:'为海上获救的居民提供住所。每次升级将迎来两名新居民，可以分派到生产岗位。'}
  };
  const jobs = ['mill','kiln','garden'];
  const projects = {
    sled: {name:'雪橇站',desc:'雪橇犬每 20 秒自动收取所有产出。',price:{wood:90,food:20}},
    stove: {name:'蓄热炉',desc:'热量不足 40 时自动用 9 煤炭补充供暖。',price:{wood:110,coal:28}},
    buoy: {name:'引航浮标',desc:'为远征船指路，之后的航行时间缩短一半。',price:{wood:70,gem:12}}
  };
  const routes = [
    {name:'白帆浅滩',time:16,food:8,loot:{wood:32,coal:10,gem:3},desc:'捞起搁浅在浮冰之间的补给箱。'},
    {name:'蓝冰拱门',time:28,food:14,loot:{coal:40,gem:8},desc:'穿过冰拱，寻找旧矿场的燃料。'},
    {name:'极光群岛',time:42,food:22,loot:{wood:110,food:30,gem:15},desc:'跟着北极光，寻找失散的破冰船。'}
  ];
  const trades = [
    [{wood:36},{coal:16}], [{food:20},{wood:32}], [{coal:15},{food:18}],
    [{gem:5},{wood:55,food:10}], [{gem:5},{coal:30}], [{wood:90},{gem:4}]
  ];
  const goals = [
    ['收取木材','点击伐木场上方的木材气泡，收取第一批木材。','mill',s=>s.woodTaken>0,{wood:24,gem:3}],
    ['升级暖光塔','将暖光塔升至 2 级，让灯火照得更远。','tower',s=>s.level.tower>=2,{coal:18,gem:3}],
    ['为灯塔添煤','在暖光塔里添一次煤，抵御即将到来的风雪。','tower',s=>s.fires>0,{food:18,gem:3}],
    ['首次远征','派一艘船出海，等它归港后收取物资。','voyage',s=>s.trips>0,{wood:60,gem:4}],
    ['安置新居民','将渔家旅舍升至 2 级，安置两名新居民。','lodge',s=>s.level.lodge>=2,{coal:20,gem:5}],
    ['搭建雪橇站','建造雪橇站，让雪橇犬帮你收取各处的物资。','build',s=>s.built.sled,{wood:55,gem:5}],
    ['点亮远海','暖光塔达到 3 级就能照亮前往极光群岛的航路。','tower',s=>s.level.tower>=3,{food:35,gem:6}],
    ['穿越极光','完成一次极光群岛远征，迎接远方的同伴。','voyage',s=>s.visited[2],{coal:50,gem:8}],
    ['守住避风港','成功抵御三场暴风雪，让港口成为永久的避风港。','weather',s=>s.day>3,{wood:150,gem:20}]
  ];

  const trialNames = {zombie:'冰港尸潮',gold:'雪橇淘金',ice:'冰海领航',guard:'雪原守卫',mine:'矿洞寻宝'};
  const stages = 12;
  const maxStars=Object.keys(trialNames).length*stages*3;
  // Voyage seasons start after the tutorial and use the simulation clock only.
  const climates = [
    {name:'融雪季',degrees:5,job:'garden',food:6,desc:'暖棚产量提高 50%，每晚多消耗 6 口粮。'},
    {name:'寒潮季',degrees:-8,job:'kiln',heat:30,desc:'炭火坊产量提高 50%，过夜需 30 热量。'},
    {name:'顺风季',degrees:2,food:8,desc:'每次远征归港多带回 12 冰晶，每晚多消耗 8 口粮。'},
    {name:'漂木季',degrees:-4,job:'mill',heat:25,desc:'伐木场产量提高 50%，过夜需 25 热量。'}
  ];
  const weekOf = s => Math.floor((s.day-4)/7)+1;
  const climate = s => s.day<4 ? null : climates[(weekOf(s)-1)%climates.length];
  const weekStart = () => ({trips:0, clears:0, cargo:0});
  const journeyStart = () => ({wave:0,chart:0,shipments:0,week:weekStart()});
  const beacons = s => Math.floor(s.journey.shipments/3);
  function season(s) {
    if(s.day<4) return null;
    const week=weekOf(s), modes=Object.keys(trialNames), focus=modes[(week-1)%modes.length];
    const targets=[
      ['trips','完成远征',2+week%3,'voyage'],
      ['clears','通关'+trialNames[focus],1+week%2,'trials'],
      ['cargo','运送物资',3,'relief']
    ];
    return {week,day:1+(s.day-4)%7,climate:climate(s),focus,targets};
  }
  function cargo(s) {
    const count=s.journey.shipments, index=beacons(s);
    const ports=['白桦湾','海雀岛','极昼港','蓝鲸角','雾松峡','鲸落湾'];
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
    const msg=label+'达标，+25 金币、10 冰晶'+(complete?'，全周完成 +3 勋章':'');
    note(s,msg);
    return msg;
  }
  const offers=[{cost:15,get:{wood:72}},{cost:20,get:{coal:48}},{cost:20,get:{food:55}},{cost:40,get:{gem:12}}];
  const starCount = s=>Object.values(s.records).flat().reduce((a,b)=>a+b,0);
  const achievements = [
    ['初燃','为灯塔添煤 3 次',s=>s.fires>=3,{wood:55,gem:4}],
    ['满载而归','累计收取 500 木材',s=>s.woodTaken>=500,{coal:35,gem:8}],
    ['灯火通明','暖光塔升至 5 级',s=>s.level.tower>=5,{gem:20}],
    ['安居乐业','接纳 12 位居民',s=>population(s)>=12,{wood:100,gem:8}],
    ['海上先锋','探索全部三条航线',s=>s.visited.every(Boolean),{gem:10,food:60}],
    ['建造大师','建成全部三项设施',s=>Object.values(s.built).every(Boolean),{gem:10,coal:60}],
    ['寻星者','副本累计获得 9 星',s=>starCount(s)>=9,{wood:90,gem:12}],
    ['雪境探险家','五种副本各通过 4 关',s=>Object.values(s.records).every(a=>a[3]),{food:90,gem:30}],
    ['长夜守望','守住港口 7 天',s=>s.day>7,{wood:200,gem:40}],
    ['极光传说','集齐全部 '+maxStars+' 颗星',s=>starCount(s)===maxStars,{gem:100}]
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
      blocked:false, victory:false, field:newField(), log:['破冰船已靠岸。守住灯塔，渡过三场暴风雪。']
    };
  }

  function restore(raw) {
    try {
      const s = JSON.parse(raw);
      if(s?.v===1 && !Object.hasOwn(s,'journey')) s.journey=journeyStart();
      if(s?.v===1)gear.migrate(s);
      if(s?.v===1 && !Object.hasOwn(s,'field'))s.field=newField();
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
      const f=s.field;
      if(f.x<64||f.y<64||f.x>2336||f.y>1736||f.hp>300||f.round<1||
        (f.rests!==null && (!Array.isArray(f.rests)||f.rests.length>512||
          f.rests.some(e=>!valid(e,[0,0])||e[0]>999||e[1]>f.clock+150))))return null;
      const active=season(s);
      if(!gear.valid(s) || s.journey.chart>s.day || (active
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
  const need = (s,p) => Object.entries(p).filter(([k,n])=>s.stock[k]<n).map(([k,n])=>(n-s.stock[k])+' '+names[k]).join('、');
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
    s.level.tower<required(s) && '暖光塔需升到 '+required(s)+' 级',
    s.heat<minHeat(s) && '热量不足 '+minHeat(s),
    s.stock.food<ration(s) && '缺少 '+(ration(s)-s.stock.food)+' 口粮'
  ].filter(Boolean);
  function change(s,items,sign=1) {
    for(const [key,n] of Object.entries(items)) s.stock[key]+=n*sign;
  }
  function note(s,msg) {
    s.log.unshift('第 '+s.day+' 天 · '+msg);
    s.log.length=Math.min(s.log.length,12);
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
        if(!jobs.includes(k) || !s.bin[k]) return fail('还在生产中');
        return done('',buildings[k].resource,harvest(s,k));
      }
      case 'upgrade': {
        if(!Object.hasOwn(buildings,k)) return fail('无效建筑');
        const cost=price(s,k);
        if(!cost) return fail('已达到最高等级');
        if(!enough(s,cost)) return fail('还需 '+need(s,cost));
        pay(cost);
        s.level[k]++;
        const msg=buildings[k].name+'升至 '+s.level[k]+' 级';
        note(s,msg);
        return done(msg,'upgrade');
      }
      case 'construct': {
        if(!Object.hasOwn(projects,k) || s.built[k]) return fail('无法重复建造');
        const project=projects[k];
        if(!enough(s,project.price)) return fail('还需 '+need(s,project.price));
        pay(project.price);
        s.built[k]=true;
        note(s,project.name+'建造完成');
        return done(project.name+'建造完成','upgrade');
      }
      case 'fuel':
        if(s.heat>=100) return fail('热量已满');
        if(s.stock.coal<9) return fail('还需 '+(9-s.stock.coal)+' 煤炭');
        fuel(s);
        return done('暖光塔热量已补至 '+s.heat,'coal');
      case 'crew':
        if(!jobs.includes(k) || ![1,-1].includes(delta)) return fail('无法分配');
        if(delta>0 && idle(s)<1) return fail('没有空闲居民，请从其他岗位调配');
        if(delta<0 && s.crew[k]===0) return fail('此处已无人值守');
        if(delta>0 && s.crew[k]>=5) return fail('岗位已满');
        s.crew[k]+=delta;
        return done('');
      case 'depart': {
        const r=routes[k];
        if(!Number.isInteger(k)||!r||s.trip) return fail('已有船队在外');
        if(s.level.tower<k+1) return fail('请先升级暖光塔');
        if(s.stock.food<r.food) return fail('远征口粮不足');
        pay({food:r.food});
        s.trip={id:k,left:duration(s,k),total:duration(s,k)};
        note(s,'远征队驶向'+r.name);
        return done('启航前往'+r.name,'horn');
      }
      case 'return': {
        if(!s.trip || s.trip.left>0) return fail('船队尚未归港');
        const i=s.trip.id;
        s.visited[i]=true;
        s.trips++;
        s.trip=null;
        note(s,'收回'+routes[i].name+'的物资');
        return {...done(progress(s,'trips') || '远征归来','quest',loot(s,i)),materials:gear.drop(s,'voyage',i+1)};
      }
      case 'deliver': {
        const order=cargo(s);
        if(s.day<4 || k!==s.journey.shipments)return fail('请先查看当前援建计划');
        if(!enough(s,order.price))return fail('还需 '+need(s,order.price));
        pay(order.price);
        s.journey.shipments++;
        s.coins+=15;
        const msg=order.step===2?'点亮'+order.name+'灯塔，远征永久多带回 1 冰晶':'物资已送抵'+order.name+'，+15 金币';
        note(s,msg);
        return done(progress(s,'cargo') || msg,'quest');
      }
      case 'trade': {
        if(!Number.isInteger(k)||!trades[k]) return fail('交易不存在');
        const [give,get]=trades[k];
        if(!enough(s,give)) return fail('还需 '+need(s,give));
        pay(give);
        return done('交易成功','quest',get);
      }
      case 'claim': {
        const g=goals[s.goal];
        if(!g || !g[3](s)) return fail('任务尚未完成');
        note(s,'完成「'+g[0]+'」');
        s.goal++;
        return done('任务奖励','quest',g[4]);
      }
      case 'shop':
        if(!Number.isInteger(k) || !offers[k] || s.coins<offers[k].cost) return fail('金币不足，挑战副本可获得金币');
        s.coins-=offers[k].cost;
        return done('兑换成功','quest',offers[k].get);
      case 'award':
        if(!Number.isInteger(k) || !achievements[k] || s.awards[k] || !achievements[k][2](s)) return fail('尚不可领取');
        s.awards[k]=true;
        return done('成就奖励','quest',achievements[k][3]);
      case 'rank': {
        if(s.rank>=8 || s.medals<s.rank*2) return fail('勋章不足或已满级');
        s.medals-=s.rank*2;
        s.rank++;
        const equipment=gear.rankUp(s);
        const msg='船长升至 '+s.rank+' 级，获赠'+gear.items[equipment].name;
        note(s,msg);
        return {...done(msg,'upgrade'),equipment};
      }
      case 'gift':
        if(s.day===s.gift) return fail('今日补给已领取');
        s.gift=s.day;
        return {...done('港口补给','quest',gift(s)),materials:gear.drop(s,'gift',2)};
      default: return fail('当前无法执行');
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
    note(s,trialNames[k]+' 第 '+(stage+1)+' 关 · '+stars+' 星');
    s.started=true;
    const equipment=gear.dungeonDrop(s,k,old===0&&(stage+1)%3===0);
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
    note(s,daily?'破解今日海图':'守住无尽尸潮第 '+wave+' 波');
    const equipment=gear.dungeonDrop(s,mode,bonusWave);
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
      if(s.elapsed===STORM) events.push({msg:'暴风雪来临，检查灯塔与口粮',sound:'warning'});
    }
    if(s.built.stove && s.heat<40 && s.stock.coal>=9) fuel(s);
    if(s.trip && s.trip.left>0 && --s.trip.left===0) events.push({msg:'远征队已归港，点击船只收货',sound:'horn'});
    for(const k of jobs) {
      if(s.bin[k]<capacity(s,k) && ++s.work[k]>=period(s,k)) {
        s.bin[k]=Math.min(capacity(s,k),s.bin[k]+batch(s,k));
        s.work[k]=0;
      }
      if(s.built.sled && s.ticks%20===0 && s.bin[k]) change(s,harvest(s,k));
    }
    if(s.elapsed===DAY) {
      if(blockers(s).length) {
        if(!s.blocked) events.push({msg:'风雪封港，请点击天气查看缺少的物资',sound:'warning'});
        s.blocked=true;
      } else {
        const cost=ration(s);
        s.stock.food-=cost;
        s.stock.gem+=5;
        note(s,'渡过风雪，消耗 '+cost+' 口粮，获得 5 冰晶');
        s.blocked=false;
        s.day++;
        s.elapsed=0;
        if(s.day>=4 && (s.day-4)%7===0) {
          s.journey.week=weekStart();
          const msg='第 '+weekOf(s)+' 航季 · '+climate(s).name+'，新委托已送达';
          note(s,msg);
          events.push({msg,sound:'horn'});
        }
        s.victory=s.day===4;
        events.push({msg:'风雪已过，迎来第 '+s.day+' 天',sound:s.victory?'win':'quest'});
      }
    }
    return events;
  }
  return {DAY,STORM,MAX_LEVEL,names,buildings,jobs,projects,routes,trades,goals,create,restore,population,idle,
    storm,temperature,ration,required,enough,need,batch,capacity,period,duration,gift,price,blockers,act,tick,
    trialNames,stages,starCount,achievements,finishTrial,maxStars,offers,finishChallenge,season,cargo,loot,minHeat,beacons};
})();
if(typeof module!=='undefined') module.exports=Harbor;
