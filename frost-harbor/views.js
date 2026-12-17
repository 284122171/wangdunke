(function(){
  "use strict";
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
      ${s.built[k]?'<small><b>已建成 · 正在运行</b></small>':`<div class="row"><div class="tags">${items(p.price,s)}</div>${button('construct:'+k,'建造')}</div>`}
    </div>`).join('');
  function building(s,k){
    const b=H.buildings[k], lv=s.level[k], p=H.price(s,k), n=s.bin[k], t=H.period(s,k);
    const bonus=k==='tower'?'风雪期间更省煤'+(lv<3?'，解锁「'+H.routes[lv].name+'」':''):k==='lodge'?'居民上限 +2':`每批产出提升，仓储扩大`;
    let block='';
    if(b.resource) block=`<div class="box">
      <div class="split"><h4>仓储 ${n} / ${H.capacity(s,k)}</h4>${badge(b.resource,H.batch(s,k))} / ${t} 秒</div>
      ${meter(n>=H.capacity(s,k)?100:100*s.work[k]/t)}
      <div class="row">${button('open:crew',`居民 ${s.crew[k]} / 5`,'navBtn')}${button('collect:'+k,n?'收取 '+badge(b.resource,n):'生产中 · '+Math.max(1,t-s.work[k])+' 秒','cyan',!n)}</div>
      <small>无人值守也有基础产量。${s.heat?'派驻居民可以增产。':'供暖中断，生产时间翻倍。'}</small></div>`;
    if(k==='tower') block=`<div class="box">
      <div class="split"><h4>供暖热量</h4><b class="${s.heat<H.minHeat(s)?'bad':'ok'}">${s.heat} / 100</b></div>
      ${meter(s.heat,false)}
      <div class="row"><small>每次补充 50 热量</small>${button('fuel','添煤 '+badge('coal',9),'cyan',s.heat===100)}</div>
      <small>过夜时至少保留 ${H.minHeat(s)} 热量。${s.built.stove?'蓄热炉已接管自动添煤。':'建造蓄热炉可自动添煤。'}</small></div>`;
    if(k==='lodge') block=button('open:crew',`分配居民 · ${H.idle(s)} 人待命`,'cyan');
    return [b.name,`${wallet(s)}${card(k,`Lv.${lv}　${b.name}`,b.desc)}${block}
      ${p?`<div class="box"><h3>升至 Lv.${lv+1}</h3><small>${bonus}</small>
      <div class="row"><div class="tags">${items(p,s)}</div>${button('upgrade:'+k,'升级')}</div></div>`:'<p class="center">已达到最高等级</p>'}`];
  }

  function crew(s){
    return ['居民调配',`<div class="row"><h3>港口居民　${H.population(s)} 人</h3><b class="ok">待命 ${H.idle(s)} 人</b></div>
    ${H.jobs.map((k,i)=>`<div class="box"><div class="row portraitRow">${art(['logger','captain','farmer'][i])}
      <div style="flex:1"><h4>${H.buildings[k].name}</h4><small>${badge(H.buildings[k].resource,H.batch(s,k))} / ${H.period(s,k)} 秒</small></div>
      <div class="line">${button('crew:'+k+':-1','−','round metal',!s.crew[k])}<b>${s.crew[k]}</b>${button('crew:'+k+':1','+','round metal',!H.idle(s)||s.crew[k]===5)}</div>
    </div></div>`).join('')}
    <p>每个岗位最多 5 人。可以随时把工人调回待命，也能升级旅舍接纳新居民。</p>${button('open:lodge','查看渔家旅舍','cyan')}`];
  }

  function routeCard(s,i){
    const r=H.routes[i], locked=s.level.tower<i+1;
    return `<div class="box"><div class="row"><h3>${r.name} ${s.visited[i]?'✓':''}</h3><small>往返 ${H.duration(s,i)} 秒</small></div>
      <small>${r.desc}</small><div class="tags">预计带回 ${items(H.loot(s,i))}</div>
      ${s.trip?'':`<div class="row"><span>消耗 ${badge('food',r.food,s.stock.food<r.food)}</span>
        ${locked?button('open:tower',`需暖光塔 Lv.${i+1}`,'navBtn'):button('depart:'+i,'出发')}</div>`}</div>`;
  }
  function trip(s) {
    if(!s.trip) return '';
    const {id,left,total}=s.trip;
    return `<div class="box"><div class="row"><h3>${H.routes[id].name}</h3>${left?`<b>${left} 秒后归港</b>`:button('return','收取物资')}</div>${meter(100*(total-left)/total)}</div>`;
  }

  function weather(s,speed) {
    const blocked=H.blockers(s);
    const status=s.blocked?'风雪封港':H.storm(s)?'暴风雪中':'晴朗';
    return ['港口气象站',`
      <div class="row"><h3>第 ${s.day} 天 · ${status}</h3><h2>${H.temperature(s)}°C</h2></div>
      ${meter(100*s.elapsed/H.DAY)}<small>${s.blocked?'已暂停热量消耗，物资仍在生产。':H.storm(s)?`还需坚守 ${H.DAY-s.elapsed} 秒`:`${H.STORM-s.elapsed} 秒后暴风雪来袭，风雪持续 ${H.DAY-H.STORM} 秒。`}</small>
      <div class="box"><h3>过夜条件</h3>${[['暖光塔等级',s.level.tower,H.required(s),'tower'],['灯塔热量',s.heat,H.minHeat(s),'tower'],['居民口粮',s.stock.food,H.ration(s),'garden']].map(([label,n,req,k])=>`<div class="row"><b>${label}</b><b class="${n>=req?'ok':'bad'}">${n} / ${req}</b>${button('open:'+k,H.buildings[k].name,'navBtn')}</div>`).join('')}</div>
      <p>${blocked.length?blocked.join('，')+'。':'当前储备符合过夜条件，留意热量消耗。'}夜末消耗 ${H.ration(s)} 口粮，获得 5 冰晶。连续守住三天即可完成首次挑战。</p>
      ${seasonLink(s)}
      ${button('speed',speed===1?'加快营地时间 · 3 倍速':'恢复正常速度','cyan')}`];
  }

  function seasonLink(s){
    const season=H.season(s);
    return button('open:season',season?season.climate.name+' · 查看本周委托':'航季委托 · 第 4 天开启','cyan');
  }
  function seasonView(s){
    const season=H.season(s);
    if(!season)return ['极地航季',card('helm','守过三夜，启航远洋','第 4 天开始，每 7 个游戏日变换气候和委托。运送物资援建新的灯塔，永久增加远征收入。')+button('open:weather','查看过夜条件')];
    const {climate,week,day,targets}=season;
    const rows=targets.map(([key,name,n,page])=>{
      const now=s.journey.week[key];
      return `<div class="box"><div class="row"><b>${name} · ${now}/${n}</b>${now>=n?'<b class="ok">已结算</b>':button('open:'+page,'前往','navBtn')}</div>${meter(now*100/n)}</div>`;
    });
    return ['航季委托',card('helm','第 '+week+' 航季 · '+climate.name,climate.desc)+
      `<div class="row"><h3>本周第 ${day} / 7 天</h3><small>第 ${s.day+8-day} 天换季</small></div>
      <p>每项自动奖励 25 金币和 10 冰晶，完成全部委托再得 3 枚勋章。换季时刷新委托，已领的奖励和援建进度永久保留。</p>`+
      rows.join('')+button('open:relief','灯塔援建 · 已点亮 '+H.beacons(s)+' 座')+button('open:trials','每日海图与无尽尸潮','cyan')+button('open:achievements','港口成就','navBtn')];
  }
  function relief(s) {
    const order=H.cargo(s);
    return ['灯塔援建',wallet(s)+card('tower','第 '+(order.index+1)+' 座 · '+order.name,'运送三批物资点亮一座新灯塔。每座灯塔让今后每次远征永久多带回 1 冰晶。')+
      `<div class="box"><div class="row"><h3>运送进度</h3><b>${order.step} / 3</b></div>${meter(order.step*100/3)}
      <div class="tags">${items(order.price,s)}</div><small>本批送达获得 15 金币，注意保留过夜口粮。</small></div>
      <div class="row"><b>已点亮 ${order.index} 座</b><b class="ok">远征冰晶 +${order.index}</b></div>`+
      button('deliver:'+s.journey.shipments,'运送物资')+button('open:season','查看本周委托','navBtn')];
  }
  function trials(s){
    const meta={zombie:['axes','换枪射击，抵御尸潮'],gold:['sled','吃金币，避开路障'],ice:['map','规划航线穿越浮冰'],guard:['banner','击退兽群护送车队'],mine:['gem','交换宝石，开采冰矿']};
    return ['极地副本',`
      <div class="row"><h3>总星数　${H.starCount(s)} / ${H.maxStars}</h3><small>勋章 ${s.medals}</small></div>
      <div class="actionGroup repeat">
        ${button('endless','无尽尸潮<small>第 '+(s.journey.wave+1)+' 波</small>','cyan')}
        ${button('daily','每日海图<small>'+(s.journey.chart===s.day?'今日已完成':'第 '+s.day+' 天')+'</small>','navBtn',s.journey.chart===s.day)}
      </div>
      <small>无尽尸潮每波存档，每 3 波迎战首领。每日海图按营地天数更新，通关可得勋章。</small>
      ${Object.entries(meta).map(([k,[ico,description]])=>{
        const n=s.records[k].filter(Boolean).length;
        return `<div class="box"><div class="row">${button('levels:'+k,`${art(ico)}<span><b>${H.trialNames[k]}</b><small>${description}</small></span><strong>${n}/12</strong>`,'artBtn')}</div>${meter(100*n/12)}</div>`;
      }).join('')}
      <p>挑战期间营地时间暂停。常规关卡首次通关获得 1 枚勋章，每颗新星再获 1 枚。重玩仍可带回物资和金币。</p>
      ${button('open:captain','船长成长 · Lv.'+s.rank,'cyan')}`];
  }

  function achievements(s){
    return ['港口成就',`<h3>已领奖　${s.awards.filter(Boolean).length} / ${H.achievements.length}</h3>`+
      H.achievements.map(([title,text,check,reward],i)=>`<div class="box"><div class="row"><div><h4>${title}</h4><small>${text}</small></div>${button('award:'+i,s.awards[i]?'已领取':check(s)?'领奖':'未完成','cyan',s.awards[i]||!check(s))}</div><div class="tags">${items(reward)}</div></div>`).join('')];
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
      case 'build': return ['营地建造',wallet(s)+projects(s)+`<h3>建筑升级</h3>`+
        Object.entries(H.buildings).map(([k,b])=>`<div class="box row">${button('open:'+k,`${art(k)}<span><b>${b.name} · Lv.${s.level[k]}</b><small class="tags">${H.price(s,k)?items(H.price(s,k),s):'已满级'}</small></span>`,'artBtn')}</div>`).join('')];
      case 'camp':return ['营地总览',wallet(s)+`<div class="row"><h3>第 ${s.day} 天 · ${H.population(s)} 位居民</h3><b>热量 ${s.heat}</b></div>`+
        seasonLink(s)+
        Object.entries(H.buildings).map(([k,b])=>`<div class="row"><h4>${b.name} · Lv.${s.level[k]}</h4>${b.resource?badge(b.resource,s.bin[k]):''}${button('open:'+k,'管理','navBtn')}</div>`).join('')+
        button('all','一键收取物资','gold',!H.jobs.some(k=>s.bin[k]))+button('open:profile','暂停与存档','navBtn')];
      case 'goal': {
        const g=H.goals[s.goal];
        if(!g) return seasonView(s);
        const ready=g[3](s);
        return ['航海任务',card('compass',`第 ${s.goal+1} 章 · ${g[0]}`,g[1])+meter(100*(s.goal+Number(ready))/H.goals.length)+
          `<div class="box"><h4>任务奖励</h4><div class="tags">${items(g[4])}</div></div>`+
          (ready?button('claim','领取奖励'):button('open:'+g[2],'前往'+(H.buildings[g[2]]?.name||{build:'建造',weather:'气象站',voyage:'远征'}[g[2]])))+
          (s.day>3?seasonLink(s):'')+button('open:achievements','港口成就','navBtn')];
      }
      case 'gift':return ['每日补给',`<div class="hero big">${art('chest')}</div><h3 class="center">第 ${s.day} 天的物资箱</h3><div class="wallet">${items(H.gift(s))}</div>`+
        button('gift',s.gift===s.day?'已领取 · 明日再来':'领取补给','gold',s.gift===s.day)+button('open:achievements','查看成就奖励','cyan')];
      case 'shop':return ['金币商店',wallet(s)+`<h3>持有 ${s.coins} 枚金币</h3>`+
        H.offers.map(({cost,get},i)=>`<div class="box row">${items(get)}${button('shop:'+i,cost+' 金币','gold',s.coins<cost)}</div>`).join('')+
        button('levels:gold','雪橇淘金','cyan')];
      case 'trade':return ['海港商会',wallet(s)+button('open:shop','金币商店 · '+s.coins+' 金币')+`<p>用左侧物资兑换右侧物资，每次交易立即结清。</p>`+
        H.trades.map(([p,r],i)=>`<div class="box row">${items(p,s)}<span class="muted">→</span><span class="tags">${items(r)}</span>${button('trade:'+i,'兑换','cyan')}</div>`).join('')];
      case 'map':return ['远海航图',`<div class="chart"><svg viewBox="0 0 300 150" preserveAspectRatio="none"><path d="M50 110Q56 37 145 57T250 83" stroke="#ffea97" stroke-dasharray="5 4" stroke-width="3" fill="none"/></svg>`+
        H.routes.map((r,i)=>button('route:'+i,`<span>${r.name}</span>`,(selected===i?'selected ':'')+(s.level.tower<i+1?'locked':''))).join('')+`</div>`+trip(s)+routeCard(s,selected)+button('open:trials','探索副本','cyan')];
      case 'voyage':return ['船队远征',wallet(s)+trip(s)+button('open:trials','极地副本 · 60 关','cyan')+H.routes.map((r,i)=>routeCard(s,i)).join('')];
      case 'mail':return ['航海日志',card('scroll','致新任船长','寒潮将在三天内席卷冰海。收取木材、煤炭和口粮，点亮暖光塔，守住我们的家。')+
        `<div class="box"><h3>营地指南</h3><p>点建筑上方的气泡收取物资，点建筑查看升级。点天气可查看过夜要求和调节时间。点头像暂停或备份存档。</p><p>升级暖光塔才能安全过夜，第二天需要 2 级，第三天需要 3 级。副本不消耗营地时间。</p></div>`+
        button('open:goal','查看当前任务','cyan')+`<h3>最近事件</h3>`+s.log.map(t=>`<small>${escape(t)}</small>`).join('')];
      case 'captain':return ['船长成长',card('captain',`领航员 · Lv.${s.rank}`,'挑战副本赢得勋章，提高营地产量，强化车队与武器。')+
        `<div class="box"><div class="split"><b>已获得星星</b><b>${H.starCount(s)} / ${H.maxStars}</b></div><div class="split"><b>可用勋章</b><b>${s.medals}</b></div><div class="split"><b>营地产量加成</b><b class="ok">+${(s.rank-1)*5}%</b></div></div>
        <p>每次升级增加 5% 产量。雪原守卫中，车队耐久 +4、弩箭伤害 +1、火炮伤害 +2。冰港尸潮中，防线耐久 +5、步枪弹匣容量 +2，每两级霰弹枪弹匣容量 +1。</p>`+
        (s.rank<8?'<div class="line lootStrip">'+gearIcon(Outfit.rankGifts[s.rank+1])+'<span>下次升级赠送 · '+Outfit.items[Outfit.rankGifts[s.rank+1]].name+'</span></div>':'')+
        button('rank',s.rank>=8?'船长已满级':'升级 · 消耗 '+(s.rank*2)+' 枚勋章','gold',s.rank>=8||s.medals<s.rank*2)+button('open:trials','前往副本','cyan')];
      case 'levels':return [H.trialNames[trial],`<div class="line lootStrip">${gearIcon(Outfit.lootTable[trial])}<span>传说 · ${Outfit.items[Outfit.lootTable[trial]].name}<small>每胜 4 次或首通第 3、6、9、12 关掉落</small></span><b>${s.bag.pity[Outfit.lootTable[trial]]}/4</b></div><div class="row"><h3>选择关卡</h3><b>★ ${s.records[trial].reduce((n,b)=>n+b,0)} / 36</b></div><div class="stageGrid">`+
        s.records[trial].map((n,i)=>button('start:'+i,`<b>${String(i+1).padStart(2,'0')}</b>${stars(n)}`,n?'cleared':'',!!i&&!s.records[trial][i-1])).join('')+
        '</div><small>依次通关解锁下一关，已通关的关卡可以再次挑战。</small>'+button('open:captain','船长 Lv.'+s.rank+' · 强化能力','navBtn')];
      case 'won':return ['关卡完成',`<div class="hero big">${art('chest')}</div><h3 class="center">${ui.stageTitle}</h3>${result.stars?'<div class="rating">'+stars(result.stars)+'</div>':''}<div class="wallet">${items(result.gain)}</div>
        <div class="drops">${gearViews.drops(result.materials)}</div><p class="center">获得 ${result.medals} 枚勋章 · 共持有 ${s.medals} 枚</p>${gearViews.reward(s,result,ui.challenge||trial)}`+
        `<p class="center">获得 ${result.coins} 枚金币 · 可在商会兑换物资</p>`+
        (result.bonus?'<p class="ok">'+result.bonus+'</p>':'')+
        (ui.challenge?
          (ui.challenge==='endless'?button('endless','下一波'):'')+button('picker','返回副本','cyan'):
          (stage+1<H.stages?button('start:'+(stage+1),'下一关'):button('open:trials','查看其他副本'))+`<div class="actionGroup">${button('start:'+stage,'再次挑战','cyan')}${button('picker','选择关卡','navBtn')}</div>`)];
      case 'victory':return ['三夜守望成功',`<div class="hero big">${art('tower')}</div><h3 class="center">避风港的灯火从未熄灭</h3>
        <p>第三场暴风雪已经过去，${H.population(s)} 位居民在港口安家。首个航季已开启！点营地或天气查看每周委托，向远方的海港运送物资，点亮更多灯塔。</p>`+button('close','继续经营')];
      case 'profile':return ['船长档案',card('captain','极寒灯塔 · 第 '+s.day+' 天','营地已暂停。'+(saved?'进度自动保存在当前设备的浏览器中。':'浏览器无法保存进度，请手动导出存档。'))+
        button('open:captain','船长 Lv.'+s.rank+' · '+s.medals+' 枚勋章')+button('open:bag','背包 · 装备与技能','cyan')+button('open:achievements','成就与奖励','cyan')+
        `<div class="actionGroup">${button('sound','声音 · '+(sound?'开':'关'),'navBtn')}${button('motion','动效 · '+(motion?'开':'关'),'navBtn')}</div>
        <div class="actionGroup">${button('export','导出存档','navBtn')}${button('import','导入存档','navBtn')}</div>`+button('open:reset','重新开始','red')];
      case 'reset':return ['重新开始',`<p>这会清除当前港口、关卡星级和所有升级。建议先导出存档备份。</p>`+button('export','导出存档','navBtn')+button('reset','确认重新开始','red')];
      case 'confirm':return ['恢复存档',`<p>导入第 ${ui.pending.day} 天的港口，船长等级 ${ui.pending.rank}，副本 ${H.starCount(ui.pending)} 星。这会替换当前设备的游戏进度。</p>`+button('accept','确认导入')+button('back','取消','navBtn')];
    }
  }
  window.HarborViews={view,items,escape};
})();
