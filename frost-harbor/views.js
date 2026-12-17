(function(){
  "use strict";
  const en=typeof harborEnglish!=='undefined'&&harborEnglish;
  const t=(zh,eng)=>en?eng:zh;
  const day=n=>t(`第 ${n} 天`,`Day ${n}`);
  const seconds=n=>t(n+' 秒',n+'s');
  const medals=n=>t(n+' 枚勋章',n+(n===1?' Medal':' Medals'));
  const coins=n=>t(n+' 金币',n+(n===1?' Coin':' Coins'));
  const H=Harbor, art=harborArt, svg=harborSymbol;
  const escape=t=>t.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]);
  const button=(action,label,cls='gold',off=false)=>`<button class="${cls}" data-do="${action}" ${off?'disabled':''}>${label}</button>`;
  const badge=(k,n,bad=false)=>`<span class="hudLabel${bad?' bad':''}" title="${H.names[k]}">${art(k)}${n.toLocaleString('en-US')}</span>`;
  const items=(p,s)=>Object.entries(p).map(([k,n])=>badge(k,n,s&&s.stock[k]<n)).join('');
  const wallet=s=>`<div class="wallet">${items(s.stock)}</div>`;
  const meter=(n,teal=true)=>`<div class="meter${teal?' teal':''}"><i style="width:${Math.max(0,Math.min(n,100))}%"></i></div>`;
  const stars=(n)=>`<span class="stars">${[1,2,3].map(i=>`<span class="${i<=n?'lit':''}">${svg('star')}</span>`).join('')}</span>`;
  const card=(icon,title,text)=>`<div class="info">${art(icon)}<div><h3>${title}</h3><p>${text}</p></div></div>`;
  const projects=s=>Object.entries(H.projects).map(([k,p])=>`
    <div class="box">
      ${card(k,p.name,p.desc)}
      ${s.built[k]?`<small><b>${t('已建成 · 正在运行','Built · Active')}</b></small>`:`<div class="row"><div class="tags">${items(p.price,s)}</div>${button('construct:'+k,t('建造','Build'))}</div>`}
    </div>`).join('');
  function building(s,k){
    const b=H.buildings[k],lv=s.level[k],p=H.price(s,k),n=s.bin[k],period=H.period(s,k);
    const bonus=k==='tower'?t('风雪期间更省煤','Use less Coal in blizzards')+
      (lv<3?t('，解锁「'+H.routes[lv].name+'」',' and unlock '+H.routes[lv].name):''):
      k==='lodge'?t('居民上限 +2','Room for 2 more residents'):t('每批产出提升，仓储扩大','Increase batch size and storage capacity.');
    let block='';
    if(b.resource)block=`<div class="box">
      <div class="split"><h4>${t('仓储','Stored')} ${n} / ${H.capacity(s,k)}</h4>${badge(b.resource,H.batch(s,k))} / ${seconds(period)}</div>
      ${meter(n>=H.capacity(s,k)?100:100*s.work[k]/period)}
      <div class="row">${button('open:crew',t('居民','Crew')+' '+s.crew[k]+' / 5','navBtn')}${button('collect:'+k,n?t('收取 ','Collect ')+badge(b.resource,n):t('生产中 · ','Next · ')+seconds(Math.max(1,period-s.work[k])),'cyan',!n)}</div>
      <small>${t('无人值守也有基础产量。','Production continues without workers. ')}${s.heat?t('派驻居民可以增产。','Assign residents to boost output.'):t('供暖中断，生产时间翻倍。','Without heat, each batch takes twice as long.')}</small></div>`;
    if(k==='tower')block=`<div class="box">
      <div class="split"><h4>${t('供暖热量','Heat')}</h4><b class="${s.heat<H.minHeat(s)?'bad':'ok'}">${s.heat} / 100</b></div>
      ${meter(s.heat,false)}
      <div class="row"><small>${t('每次补充 50 热量','+50 Heat per refill')}</small>${button('fuel',t('添煤 ','Refill ')+badge('coal',9),'cyan',s.heat===100)}</div>
      <small>${t(`过夜时至少保留 ${H.minHeat(s)} 热量。`,`Keep at least ${H.minHeat(s)} Heat overnight. `)}${s.built.stove?t('蓄热炉已接管自动添煤。','The Furnace refuels automatically.'):t('建造蓄热炉可自动添煤。','Build a Furnace to refuel automatically.')}</small></div>`;
    if(k==='lodge')block=button('open:crew',t(`分配居民 · ${H.idle(s)} 人待命`,`Assign crew · ${H.idle(s)} idle`),'cyan');
    return [b.name,`${wallet(s)}${card(k,`Lv.${lv}${t('　',' ')}${b.name}`,b.desc)}${block}
      ${p?`<div class="box"><h3>${t('升至','Upgrade to')} Lv.${lv+1}</h3><small>${bonus}</small>
      <div class="row"><div class="tags">${items(p,s)}</div>${button('upgrade:'+k,t('升级','Upgrade'))}</div></div>`:`<p class="center">${t('已达到最高等级','Max level reached')}</p>`}`];
  }

  function crew(s){
    return [t('居民调配','Assign Crew'),`<div class="row"><h3>${t(`港口居民　${H.population(s)} 人`,`Residents · ${H.population(s)}`)}</h3><b class="ok">${t(`待命 ${H.idle(s)} 人`,`Idle · ${H.idle(s)}`)}</b></div>
    ${H.jobs.map((k,i)=>`<div class="box"><div class="row portraitRow">${art(['logger','captain','farmer'][i])}
      <div style="flex:1"><h4>${H.buildings[k].name}</h4><small>${badge(H.buildings[k].resource,H.batch(s,k))} / ${seconds(H.period(s,k))}</small></div>
      <div class="line">${button('crew:'+k+':-1','−','round metal',!s.crew[k])}<b>${s.crew[k]}</b>${button('crew:'+k+':1','+','round metal',!H.idle(s)||s.crew[k]===5)}</div>
    </div></div>`).join('')}
    <p>${t('每个岗位最多 5 人。可以随时把工人调回待命，也能升级旅舍接纳新居民。','Assign up to 5 residents per job. You can reassign them anytime. Upgrade the Lodge to welcome more residents.')}</p>${button('open:lodge',t('查看渔家旅舍','View Lodge'),'cyan')}`];
  }

  function routeCard(s,i){
    const r=H.routes[i], locked=s.level.tower<i+1;
    return `<div class="box"><div class="row"><h3>${r.name} ${s.visited[i]?'✓':''}</h3><small>${t('往返','Round trip')} ${seconds(H.duration(s,i))}</small></div>
      <small>${r.desc}</small><div class="tags">${t('预计带回','Expected')} ${items(H.loot(s,i))}</div>
      ${s.trip?'':`<div class="row"><span>${t('消耗','Cost')} ${badge('food',r.food,s.stock.food<r.food)}</span>
        ${locked?button('open:tower',t('需暖光塔','Needs Beacon')+' Lv.'+(i+1),'navBtn'):button('depart:'+i,t('出发','Set sail'))}</div>`}</div>`;
  }
  function trip(s){
    if(!s.trip)return '';
    const {id,left,total}=s.trip;
    return `<div class="box"><div class="row"><h3>${H.routes[id].name}</h3>${left?`<b>${t(left+' 秒后归港','Back in '+seconds(left))}</b>`:button('return',t('收取物资','Collect'))}</div>${meter(100*(total-left)/total)}</div>`;
  }

  function weather(s,speed){
    const blocked=H.blockers(s);
    const status=s.blocked?t('风雪封港','Snowbound'):H.storm(s)?t('暴风雪中','Blizzard'):t('晴朗','Clear');
    const forecast=s.blocked?t('已暂停热量消耗，物资仍在生产。','Heat loss has stopped. Production continues.'):
      H.storm(s)?t(`还需坚守 ${H.DAY-s.elapsed} 秒`,`Hold out for ${H.DAY-s.elapsed}s.`):
      t(`${H.STORM-s.elapsed} 秒后暴风雪来袭，风雪持续 ${H.DAY-H.STORM} 秒。`,`Blizzard in ${H.STORM-s.elapsed}s. It lasts ${H.DAY-H.STORM}s.`);
    const needs=[
      [t('暖光塔等级','Level'),s.level.tower,H.required(s),'tower'],
      [t('灯塔热量','Heat'),s.heat,H.minHeat(s),'tower'],
      [t('居民口粮','Food'),s.stock.food,H.ration(s),'garden']
    ];
    const readiness=blocked.length?blocked.join(t('，','. '))+t('。','. '):t('当前储备符合过夜条件，留意热量消耗。','You have enough supplies for tonight. Keep an eye on Heat. ');
    return [t('港口气象站','Weather'),`
      <div class="row"><h3>${day(s.day)} · ${status}</h3><h2>${H.temperature(s)}°C</h2></div>
      ${meter(100*s.elapsed/H.DAY)}<small>${forecast}</small>
      <div class="box"><h3>${t('过夜条件','Overnight needs')}</h3>${needs.map(([label,n,req,k])=>`<div class="row"><b>${label}</b><b class="${n>=req?'ok':'bad'}">${n} / ${req}</b>${button('open:'+k,H.buildings[k].name,'navBtn')}</div>`).join('')}</div>
      <p>${readiness}${t(`夜末消耗 ${H.ration(s)} 口粮，获得 5 冰晶。连续守住三天即可完成首次挑战。`,`At dawn, the camp uses ${H.ration(s)} Food and earns 5 Gems. Survive three nights to complete your first challenge.`)}</p>
      ${seasonLink(s)}
      ${button('speed',speed===1?t('加快营地时间 · 3 倍速','Speed up camp · 3×'):t('恢复正常速度','Normal speed'),'cyan')}`];
  }

  function seasonLink(s){
    const season=H.season(s);
    return button('open:season',season?season.climate.name+t(' · 查看本周委托',' · Weekly orders'):t('航季委托 · 第 4 天开启','Orders unlock on Day 4'),'cyan');
  }
  function seasonView(s){
    const season=H.season(s);
    if(!season)return [t('极地航季','Seasons'),card('helm',t('守过三夜，启航远洋','Survive three nights'),
      t('第 4 天开始，每 7 个游戏日变换气候和委托。运送物资援建新的灯塔，永久增加远征收入。','From Day 4, the climate and orders change every 7 camp days. Supply new beacons for a permanent boost to voyage rewards.'))+button('open:weather',t('查看过夜条件','Overnight needs'))];
    const {climate,week,day:today,targets}=season;
    const rows=targets.map(([key,name,n,page])=>{
      const now=s.journey.week[key];
      return `<div class="box"><div class="row"><b>${name} · ${now}/${n}</b>${now>=n?`<b class="ok">${t('已结算','Paid')}</b>`:button('open:'+page,t('前往','Go'),'navBtn')}</div>${meter(now*100/n)}</div>`;
    });
    return [t('航季委托','Season Orders'),card('helm',t('第 '+week+' 航季','Season '+week)+' · '+climate.name,climate.desc)+
      `<div class="row"><h3>${t(`本周第 ${today} / 7 天`,`Day ${today} / 7`)}</h3><small>${t('第 '+(s.day+8-today)+' 天换季','Next season on '+day(s.day+8-today))}</small></div>
      <p>${t('每项自动奖励 25 金币和 10 冰晶，完成全部委托再得 3 枚勋章。换季时刷新委托，已领的奖励和援建进度永久保留。','Each order pays 25 Coins and 10 Gems automatically. Complete all three for 3 extra Medals. Orders reset each season. You keep rewards and relief progress.')}</p>`+
      rows.join('')+button('open:relief',t('灯塔援建 · 已点亮 '+H.beacons(s)+' 座','Beacon relief · '+H.beacons(s)+' lit'))+
      button('open:trials',t('每日海图与无尽尸潮','Daily Chart & Endless Horde'),'cyan')+button('open:achievements',t('港口成就','Achievements'),'navBtn')];
  }
  function relief(s){
    const order=H.cargo(s);
    return [t('灯塔援建','Beacon Relief'),wallet(s)+card('tower',t('第 '+(order.index+1)+' 座','#'+(order.index+1))+' · '+order.name,
      t('运送三批物资点亮一座新灯塔。每座灯塔让今后每次远征永久多带回 1 冰晶。','Send three shipments to light a beacon. Each beacon adds 1 Gem to every future voyage.'))+
      `<div class="box"><div class="row"><h3>${t('运送进度','Shipments')}</h3><b>${order.step} / 3</b></div>${meter(order.step*100/3)}
      <div class="tags">${items(order.price,s)}</div><small>${t('本批送达获得 15 金币，注意保留过夜口粮。','Earn 15 Coins on delivery. Save enough Food for tonight.')}</small></div>
      <div class="row"><b>${t('已点亮 '+order.index+' 座','Lit · '+order.index)}</b><b class="ok">${t('远征冰晶','Voyage Gems')} +${order.index}</b></div>`+
      button('deliver:'+s.journey.shipments,t('运送物资','Send supplies'))+button('open:season',t('查看本周委托','Weekly orders'),'navBtn')];
  }
  function trials(s){
    const meta={zombie:['axes',t('换枪射击，抵御尸潮','Switch guns and repel the horde')],gold:['sled',t('吃金币，避开路障','Collect coins and dodge obstacles')],ice:['map',t('规划航线穿越浮冰','Chart a course through the ice')],guard:['banner',t('击退兽群护送车队','Protect the convoy from beasts')],mine:['gem',t('交换宝石，开采冰矿','Swap gems to mine the ice')]};
    return [t('极地副本','Dungeons'),`
      <div class="row"><h3>${t('总星数　','Stars · ')}${H.starCount(s)} / ${H.maxStars}</h3><small>${t(`勋章 ${s.medals}`,`Medals ${s.medals}`)}</small></div>
      <div class="actionGroup repeat">
        ${button('endless',t('无尽尸潮','Endless Horde')+'<small>'+t('第 '+(s.journey.wave+1)+' 波','Wave '+(s.journey.wave+1))+'</small>','cyan')}
        ${button('daily',t('每日海图','Daily Chart')+'<small>'+(s.journey.chart===s.day?t('今日已完成','Done today'):day(s.day))+'</small>','navBtn',s.journey.chart===s.day)}
      </div>
      <small>${t('无尽尸潮每波存档，每 3 波迎战首领。每日海图按营地天数更新，通关可得勋章。','Endless Horde saves after each wave. A boss appears every third wave. Clear the Daily Chart for Medals. It resets each camp day.')}</small>
      ${Object.entries(meta).map(([k,[ico,description]])=>{
        const n=s.records[k].filter(Boolean).length;
        return `<div class="box"><div class="row">${button('levels:'+k,`${art(ico)}<span><b>${H.trialNames[k]}</b><small>${description}</small></span><strong>${n}/12</strong>`,'artBtn')}</div>${meter(100*n/12)}</div>`;
      }).join('')}
      <p>${t('挑战期间营地时间暂停。常规关卡首次通关获得 1 枚勋章，每颗新星再获 1 枚。重玩仍可带回物资和金币。','Camp time pauses in dungeons. Earn 1 Medal for clearing a stage and 1 more for each new star. Replays still earn supplies and Coins.')}</p>
      ${button('open:captain',t('船长成长 · Lv.','Captain · Lv.')+s.rank,'cyan')}`];
  }

  function achievements(s){
    return [t('港口成就','Achievements'),`<h3>${t('已领奖　','Claimed · ')}${s.awards.filter(Boolean).length} / ${H.achievements.length}</h3>`+
      H.achievements.map(([title,text,check,reward],i)=>`<div class="box"><div class="row"><div><h4>${title}</h4><small>${text}</small></div>${button('award:'+i,s.awards[i]?t('已领取','Claimed'):check(s)?t('领奖','Claim'):t('未完成','Locked'),'cyan',s.awards[i]||!check(s))}</div><div class="tags">${items(reward)}</div></div>`).join('')];
  }

  function view(s,page,ui) {
    const {trial,selected,stage,result,sound,motion,speed,saved}=ui;
    if(Object.hasOwn(H.buildings,page)) return building(s,page);
    switch(page) {
      case 'weather': return weather(s,speed);
      case 'bag':return gearViews.bag(s,ui);
      case 'item':return gearViews.detail(s,ui.item);
      case 'season': return seasonView(s);
      case 'relief': return relief(s);
      case 'crew': return crew(s);
      case 'trials': return trials(s);
      case 'achievements': return achievements(s);
      case 'build': return [t('营地建造','Build'),wallet(s)+projects(s)+`<h3>${t('建筑升级','Building upgrades')}</h3>`+
        Object.entries(H.buildings).map(([k,b])=>`<div class="box row">${button('open:'+k,`${art(k)}<span><b>${b.name} · Lv.${s.level[k]}</b><small class="tags">${H.price(s,k)?items(H.price(s,k),s):t('已满级','Max level')}</small></span>`,'artBtn')}</div>`).join('')];
      case 'camp':return [t('营地总览','Camp'),wallet(s)+`<div class="row"><h3>${t(`第 ${s.day} 天 · ${H.population(s)} 位居民`,`Day ${s.day} · ${H.population(s)} residents`)}</h3><b>${t(`热量 ${s.heat}`,`Heat ${s.heat}`)}</b></div>`+
        seasonLink(s)+
        Object.entries(H.buildings).map(([k,b])=>`<div class="row"><h4>${b.name} · Lv.${s.level[k]}</h4>${b.resource?badge(b.resource,s.bin[k]):''}${button('open:'+k,t('管理','Manage'),'navBtn')}</div>`).join('')+
        button('all',t('一键收取物资','Collect all'),'gold',!H.jobs.some(k=>s.bin[k]))+button('open:profile',t('暂停与存档','Pause & save'),'navBtn')];
      case 'goal': {
        const g=H.goals[s.goal];
        if(!g) return seasonView(s);
        const ready=g[3](s);
        return [t('航海任务','Quests'),card('compass',`${t(`第 ${s.goal+1} 章 · `,`Ch. ${s.goal+1} · `)}${g[0]}`,g[1])+meter(100*(s.goal+Number(ready))/H.goals.length)+
          `<div class="box"><h4>${t('任务奖励','Quest rewards')}</h4><div class="tags">${items(g[4])}</div></div>`+
          (ready?button('claim',t('领取奖励','Claim reward')):button('open:'+g[2],t('前往','Go to ')+(H.buildings[g[2]]?.name||{build:t('建造','Build'),weather:t('气象站','Weather'),voyage:t('远征','Voyages')}[g[2]])))+
          (s.day>3?seasonLink(s):'')+button('open:achievements',t('港口成就','Achievements'),'navBtn')];
      }
      case 'gift':return [t('每日补给','Daily Supplies'),`<div class="hero big">${art('chest')}</div><h3 class="center">${t(`第 ${s.day} 天的物资箱`,`Day ${s.day} supply chest`)}</h3><div class="wallet">${items(H.gift(s))}</div>`+
        button('gift',s.gift===s.day?t('已领取 · 明日再来','Claimed · Back tomorrow'):t('领取补给','Claim supplies'),'gold',s.gift===s.day)+button('open:achievements',t('查看成就奖励','Achievement rewards'),'cyan')];
      case 'shop':return [t('金币商店','Coin Shop'),wallet(s)+`<h3>${t(`持有 ${s.coins} 枚金币`,`${coins(s.coins)} available`)}</h3>`+
        H.offers.map(({cost,get},i)=>`<div class="box row">${items(get)}${button('shop:'+i,coins(cost),'gold',s.coins<cost)}</div>`).join('')+
        button('levels:gold',t('雪橇淘金','Gold Rush'),'cyan')];
      case 'trade':return [t('海港商会','Trade'),wallet(s)+button('open:shop',t('金币商店 · ','Coin Shop · ')+coins(s.coins))+`<p>${t('用左侧物资兑换右侧物资，每次交易立即结清。','Trade the supplies on the left for those on the right. Trades are instant.')}</p>`+
        H.trades.map(([p,r],i)=>`<div class="box row">${items(p,s)}<span class="muted">→</span><span class="tags">${items(r)}</span>${button('trade:'+i,t('兑换','Trade'),'cyan')}</div>`).join('')];
      case 'map':return [t('远海航图','Sea Chart'),`<div class="chart"><svg viewBox="0 0 300 150" preserveAspectRatio="none"><path d="M50 110Q56 37 145 57T250 83" stroke="#ffea97" stroke-dasharray="5 4" stroke-width="3" fill="none"/></svg>`+
        H.routes.map((r,i)=>button('route:'+i,`<span>${r.name}</span>`,(selected===i?'selected ':'')+(s.level.tower<i+1?'locked':''))).join('')+`</div>`+trip(s)+routeCard(s,selected)+button('open:trials',t('探索副本','Explore dungeons'),'cyan')];
      case 'voyage':return [t('船队远征','Voyages'),wallet(s)+trip(s)+button('open:trials',t('极地副本 · 60 关','Dungeons · 60 stages'),'cyan')+H.routes.map((r,i)=>routeCard(s,i)).join('')];
      case 'mail':return [t('航海日志','Ship Log'),card('scroll',t('致新任船长','Welcome, Captain'),t('寒潮将在三天内席卷冰海。收取木材、煤炭和口粮，点亮暖光塔，守住我们的家。','A cold front is closing in. Gather Wood, Coal and Food. Keep the Beacon lit to protect our home for three nights.'))+
        `<div class="box"><h3>${t('营地指南','Camp Guide')}</h3><p>${t('点建筑上方的气泡收取物资，点建筑查看升级。点天气可查看过夜要求和调节时间。点头像暂停或备份存档。','Tap bubbles to collect supplies and buildings to upgrade them. Open Weather to check overnight needs or adjust camp speed. Tap your portrait to pause or back up your save.')}</p><p>${t('升级暖光塔才能安全过夜，第二天需要 2 级，第三天需要 3 级。副本不消耗营地时间。','Upgrade the Beacon to Lv.2 on Day 2 and Lv.3 on Day 3. Camp time pauses in dungeons.')}</p></div>`+
        button('open:goal',t('查看当前任务','Current quest'),'cyan')+`<h3>${t('最近事件','Recent events')}</h3>`+s.log.map(entry=>`<small>${escape(H.formatLog(entry))}</small>`).join('')];
      case 'captain':return [t('船长成长','Captain'),card('captain',`${t('领航员 · Lv.','Captain · Lv.')}${s.rank}`,t('挑战副本赢得勋章，提高营地产量，强化车队与武器。','Earn Medals in dungeons to boost camp output and upgrade your convoy and weapons.'))+
        `<div class="box"><div class="split"><b>${t('已获得星星','Stars earned')}</b><b>${H.starCount(s)} / ${H.maxStars}</b></div><div class="split"><b>${t('可用勋章','Medals available')}</b><b>${s.medals}</b></div><div class="split"><b>${t('营地产量加成','Camp output')}</b><b class="ok">+${(s.rank-1)*5}%</b></div></div>
        <p>${t('每次升级增加 5% 产量。雪原守卫中，车队耐久 +4、弩箭伤害 +1、火炮伤害 +2。冰港尸潮中，防线耐久 +5、步枪弹匣容量 +2，每两级霰弹枪弹匣容量 +1。','Each rank adds 5% to camp output. In Convoy Guard, gain 4 convoy HP, 1 crossbow damage and 2 cannon damage. In Icebound Horde, gain 5 defense HP and 2 rifle rounds per magazine. Every two ranks add 1 shotgun shell per magazine.')}</p>`+
        (s.rank<8?'<div class="line lootStrip">'+gearIcon(Outfit.rankGifts[s.rank+1])+'<span>'+t('下次升级赠送 · ','Next rank · ')+Outfit.items[Outfit.rankGifts[s.rank+1]].name+'</span></div>':'')+
        button('rank',s.rank>=8?t('船长已满级','Max rank reached'):t('升级 · 消耗 ','Upgrade · ')+medals(s.rank*2),'gold',s.rank>=8||s.medals<s.rank*2)+button('open:trials',t('前往副本','Dungeons'),'cyan')];
      case 'levels':return [H.trialNames[trial],`<div class="line lootStrip">${gearIcon(Outfit.lootTable[trial])}<span>${t('传说 · ','Legendary · ')}${Outfit.items[Outfit.lootTable[trial]].name}<small>${t('每胜 4 次或首通第 3、6、9、12 关掉落','Drops every 4 wins and on your first clear of stages 3, 6, 9 and 12.')}</small></span><b>${s.bag.pity[Outfit.lootTable[trial]]}/4</b></div><div class="row"><h3>${t('选择关卡','Choose a stage')}</h3><b>★ ${s.records[trial].reduce((n,b)=>n+b,0)} / 36</b></div><div class="stageGrid">`+
        s.records[trial].map((n,i)=>button('start:'+i,`<b>${String(i+1).padStart(2,'0')}</b>${stars(n)}`,n?'cleared':'',!!i&&!s.records[trial][i-1])).join('')+
        '</div><small>'+t('依次通关解锁下一关，已通关的关卡可以再次挑战。','Clear each stage to unlock the next. Replay cleared stages anytime.')+'</small>'+button('open:captain',t('船长 Lv.'+s.rank+' · 强化能力','Upgrade Captain · Lv.'+s.rank),'navBtn')];
      case 'won':return [t('关卡完成','Stage Clear'),`<div class="hero big">${art('chest')}</div><h3 class="center">${ui.stageTitle}</h3>${result.stars?'<div class="rating">'+stars(result.stars)+'</div>':''}<div class="wallet">${items(result.gain)}</div>
        <div class="drops">${gearViews.drops(result.materials)}</div><p class="center">${t(`获得 ${result.medals} 枚勋章 · 共持有 ${s.medals} 枚`,`+${medals(result.medals)} · ${s.medals} total`)}</p>${gearViews.reward(s,result,ui.challenge||trial)}`+
        `<p class="center">${t(`获得 ${result.coins} 枚金币 · 可在商会兑换物资`,`+${coins(result.coins)} · Spend at the Coin Shop`)}</p>`+
        (result.bonus?'<p class="ok">'+result.bonus+'</p>':'')+
        (ui.challenge?
          (ui.challenge==='endless'?button('endless',t('下一波','Next wave')):'')+button('picker',t('返回副本','Dungeons'),'cyan'):
          (stage+1<H.stages?button('start:'+(stage+1),t('下一关','Next stage')):button('open:trials',t('查看其他副本','More dungeons')))+`<div class="actionGroup">${button('start:'+stage,t('再次挑战','Replay'),'cyan')}${button('picker',t('选择关卡','Stages'),'navBtn')}</div>`)];
      case 'victory':return [t('三夜守望成功','Harbor Saved'),`<div class="hero big">${art('tower')}</div><h3 class="center">${t('避风港的灯火从未熄灭','The Beacon still shines')}</h3>
        <p>${t(`第三场暴风雪已经过去，${H.population(s)} 位居民在港口安家。首个航季已开启！点营地或天气查看每周委托，向远方的海港运送物资，点亮更多灯塔。`,`The third blizzard has passed. ${H.population(s)} residents now call Frost Harbor home. Your first season has begun! Check Camp or Weather for weekly orders, then ship supplies to light distant beacons.`)}</p>`+button('close',t('继续经营','Continue'))];
      case 'profile':return [t('船长档案','Profile'),card('captain',t('极寒灯塔','Frost Harbor')+' · '+day(s.day),
        t('营地已暂停。','Camp paused. ')+(saved?t('进度自动保存在当前设备的浏览器中。','Progress saves automatically in this browser.'):t('浏览器无法保存进度，请手动导出存档。','Autosave failed. Export your save manually.')))+
        `<small class="saveWarning">${t('游客进度仅保存在本机。清除浏览器数据或卸载游戏可能导致存档丢失，请导出备份。','Guest saves are stored on this device only. Clearing browser data or uninstalling the game may erase your progress. Export a backup to keep it safe.')}</small>`+
        button('open:captain',t('船长','Captain')+' Lv.'+s.rank+' · '+medals(s.medals))+button('open:bag',t('背包 · 装备与技能','Bag · Gear & skills'),'cyan')+button('open:achievements',t('成就与奖励','Achievements & rewards'),'cyan')+
        `<div class="actionGroup">${button('sound',t('声音 · ','Sound · ')+(sound?t('开','On'):t('关','Off')),'navBtn')}${button('motion',t('动效 · ','Motion · ')+(motion?t('开','On'):t('关','Off')),'navBtn')}</div>
        <div class="actionGroup">${button('export',t('导出存档','Export save'),'navBtn')}${button('import',t('导入存档','Import save'),'navBtn')}</div>`+button('open:reset',t('重新开始','Start Over'),'red')];
      case 'reset':return [t('重新开始','Start Over'),`<p>${t('这会清除当前港口、关卡星级和所有升级。建议先导出存档备份。','Starting over erases this harbor, all stage stars and all upgrades. Export a backup first.')}</p>`+button('export',t('导出存档','Export save'),'navBtn')+button('reset',t('确认重新开始','Erase and restart'),'red')];
      case 'confirm':return [t('恢复存档','Restore Save'),`<p>${t(`导入第 ${ui.pending.day} 天的港口，船长等级 ${ui.pending.rank}，副本 ${H.starCount(ui.pending)} 星。这会替换当前设备的游戏进度。`,`Import Day ${ui.pending.day} with a Lv.${ui.pending.rank} Captain and ${H.starCount(ui.pending)} dungeon stars? This replaces your progress on this device.`)}</p>`+button('accept',t('确认导入','Import and replace'))+button('back',t('取消','Cancel'),'navBtn')];
    }
  }
  window.HarborViews={view,items,escape};
})();
