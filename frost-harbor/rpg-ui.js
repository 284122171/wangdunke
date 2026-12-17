const TownViews=(()=>{
  'use strict';
  const R=FrostRPG,en=harborEnglish,say=(zh,english)=>en?english:zh;
  const btn=(id,title,style='cyan')=>`<button class="${style}" data-do="${id}">${title}</button>`;
  const service={
    warden:btn('open:journal',say('任务簿','Quests'))+btn('open:trials',say('挑战副本','Dungeons')),
    smith:btn('open:bag',say('锻造与铭刻','Forge & Runes')),
    sage:btn('open:schools',say('研习流派','Study Skills')),
    marshal:btn('duel',say('进入擂台 · 单人 / 双人','Arena · Solo / 2P'),'gold'),
    healer:btn('supply',say('10 金币换 3 瓶热饮','3 Tonics · 10 Coins')),
    scout:btn('open:atlas',say('查看雪原地图','Open Map'))
  };
  const glyphs={
    bolt:'M28 2 7 27h13L16 46l26-29H28l6-15Z',
    blizzard:'M24 1 30 14 44 9 38 23 47 30 31 32 24 47 17 32 1 30 10 23 4 9 18 14Z M24 13 18 23 24 35 30 23Z',
    cleave:'M5 45 13 33 8 26 13 24 17 27 35 6 45 3 42 14 22 32 26 37 21 40 16 36Z',
    inferno:'M27 2c4 16 15 16 15 27a18 18 0 0 1-36 0c0-6 2-10 8-16 0 6 2 8 4 10C26 16 22 9 27 2ZM24 24Q9 43 24 43T24 24',
    summon:'M4 4 17 14 31 14 44 4 41 29 24 46 7 29ZM12 21 21 25 21 30 15 28ZM36 21 33 28 27 30 27 25ZM20 35 24 40 28 35Z',
    mend:'M17 4H31V17H44V31H31V44H17V31H4V17H17Z'
  };
  const glyph=type=>`<svg viewBox="0 0 48 48"><path fill="currentColor" fill-rule="evenodd" d="${glyphs[type]}"/></svg>`;
  function card(r,q,talk=false){
    const phase=R.stage(r,q),turn=phase==='turn',take=phase==='offer',id=q.id;
    const desc=take?say('找','Find ')+R.who(q.from).name+say('接取',''):turn?say('找','Find ')+R.who(q.to).name+say('交付',''):q.goal+' '+r.count[id]+'/'+q.need;
    const action=talk&&take?btn('take:'+id,say('接取任务','Accept'),'gold'):talk&&turn?btn('turn:'+id,say('交付领奖','Claim'),'gold'):
      btn('track:'+id,r.track===id?say('前往','Go'):say('追踪','Track'));
    return `<div class="box questBox ${r.track===id?'tracked':''}">
      <div class="row"><div><h3>${q.main?say('主线','Main'):say('支线','Side')} · ${q.name}</h3><small>${turn?'<b>✓ '+desc+'</b>':desc}</small></div>${action}</div>
      ${talk?`<p>${turn?finishLines[q.event]:q.line}</p>`:''}
      <small>${say('奖励　','Reward · ')}${R.reward(q)}${q.event==='bush'?say(' · 热饮 ×3',' · 3 tonics'):''}</small></div>`;
  }
  const finishLines=en?{
    letter:'From Shen? Supplies are cut off. Take this rifle while I fire up the forge.',
    pine:'The torches arrived. Hawk just signaled for help at the east gate!',
    kill:'Thanks for clearing the road. I found a broken mast under the ice.',
    chest:'The log lists three lairs. Their occupants have something to do with the beacons.',
    elite:'The evidence points to the Frost King. We must draw him out.',
    boss:'The first ship is home. Each patrol will lead you to another beacon to relight.',
    bush:'The soup is ready. Take three tonics for the road.',rock:'This will keep the forge burning tonight.',
    cast:'Good control. Keep practicing to improve your skills.',duel:'Try a tougher champion next time.',
    runner:'The crew is on the move again.',engrave:'Nice work! Wear the item to activate its rune.',trial:'Our sailors made it home. Thank you.'
  }:{
    letter:'沈舟的信？东边断了补给，我得赶紧开炉。先收下这把步枪。',
    pine:'火把送到了。东门外有人求救，是隼羽打的信号！',
    kill:'多亏你开了条路。被困时，我在冰下找到一截旧船的桅杆。',
    chest:'这页航志记着三只精英的位置。它们和熄灭的信标有关。',
    elite:'你带回的线索指向了尸王。我们得想办法把它引出来。',
    boss:'信标重新亮了，第一艘船已经靠岸。往后每一轮巡逻，都会有新的信标等你点燃。',
    bush:'热汤熬好了。你也带上三瓶热饮，受伤时喝。',rock:'煤正合用，熔炉今晚不用熄火了。',
    cast:'控制得很好。多练习，招式的威力还会增强。',duel:'身手不错，下一场试试更强的对手。',
    runner:'雪道安全了，队伍已经动身。',engrave:'刻得漂亮。换上这件装备，符文就会生效。',trial:'船员平安归来，辛苦了。'
  };
  function view(s,page,ui,world){
    const r=s.rpg,t=s.travel,here=HarborRegions.list[t.id];
    switch(page){
      case 'regions':{
        const collection=R.collection(s);
        const card=(area,i)=>{
          const current=t.id===i,f=current?s.field:t.saved[i];
          const gear=Outfit.items[area.item];
          const clears=(f?.round||1)-1;
          return `<button class="regionCard ${current?'present':''}" data-do="region:${i}">
            <canvas width="400" height="160" data-cover="${i}"></canvas>
            <span>${area.name}</span><em>${current?say('当前位置','Here'):clears?say('通关 ×','Wins ×')+clears:i?say('前往 ›','Go ›'):say('回城 ›','Town ›')}</em>
            ${gear?`<strong>${gearIcon(area.item)}<span style="color:${area.color}">${s.bag.gear[area.item].copies?'✓ ':''}${gear.name}</span></strong>
              <small>${area.boss}${say(' · 精英 ',' · Elites ')}${t.elites[i]%3}/3</small>`:say('<strong>安全区 · 镇守任务 · 冰灯擂台</strong>','<strong>Safe Zone · Quests · Arena</strong>')}
          </button>`;
        };
        return [say('世界地图','World'),`<small>${say('点击区域即可传送。各地首领必掉专属装备，每击败当地 3 名精英也掉落一件。地图越靠后，怪物越强。','Tap to travel. Beat a boss or 3 local elites for the featured relic. Later regions are harder.')}</small>
          <div class="collection"><b>${collection.title} · ${collection.count}/6</b> ${say('每收集两件不同珍品，生命上限 +5','+5 max HP per 2 relics')}</div>
          <div class="regionGrid">${HarborRegions.list.map(card).join('')}</div>`];
      }
      case 'npc':{
        const n=R.who(ui.npc);
        const list=R.at(r,n.id).sort((a,b)=>Number(R.stage(r,b)==='turn')-Number(R.stage(r,a)==='turn'));
        return [n.role+' · '+n.name,`<div class="meet"><canvas id="npcFace" width="200" height="204"></canvas><p>${n.line}</p></div>
          <div class="townService">${service[n.id]}</div>
          ${n.id==='healer'?`<small>${say('现有 ','')}${s.coins}${say(' 金币 · ',' coins · ')}${r.potions}${say(' 瓶热饮，每瓶回复 60 生命。',' tonics (+60 HP each).')}</small>`:''}
          ${n.id==='smith'&&r.state[0]===2&&s.bag.gear.rifle.copies&&!s.bag.equipped.weapon?
            btn('inspect:rifle',say('穿戴步枪 · 试试首次铭刻','Equip rifle & engrave'),'gold'):''}
          ${list.map(q=>card(r,q,true)).join('')}
          ${btn('close',say('返回雪原','Back'),'navBtn')}`];
      }
      case 'journal':{
        const list=R.quests.filter(q=>!['locked','done'].includes(R.stage(r,q)));
        const finished=r.state.filter(v=>v===2).length;
        return [say('雪原任务簿','Quests'),`<div class="row"><h3>${say('海灯镇　','Lantern Bay　')}${finished} / ${R.quests.length}</h3>${btn('open:atlas',say('地图','Map'),'navBtn')}</div>
          ${t.id?`<div class="box row"><div><h3>${here.name}${say(' · 第 ',' · Run ')}${s.field.round}${say(' 轮','')}</h3><small>${world.objective().label}</small></div>${btn('follow',say('前往','Go'))}</div>`:''}
          <small>${t.id?say('追踪下方任务将返回海灯镇。','Tracking a town quest takes you back to Lantern Bay. '):''}${say('接取和交付都需要找到委托人。摇杆或方向键可打断寻路。','Meet the quest giver in person. Move to cancel navigation.')}</small>
          ${list.filter(q=>q.main).map(q=>card(r,q)).join('')||say('<h3>主线已完成 · 北境重明</h3>','<h3>Story complete · Beacon restored</h3>')}
          <div class="row box"><div><h3>${say('循环 · 雪原巡逻 ','Patrol · Run ')}${t.id?t.saved[0].round:s.field.round}</h3><small>${t.id?say('回到海灯镇','Return to town'):world.objective().label}</small></div>
          ${btn('track:'+R.quests.length,say('追踪','Track'))}</div>
          ${list.filter(q=>!q.main).sort((a,b)=>r.state[b.id]-r.state[a.id]).map(q=>card(r,q)).join('')}
          ${finished?`<div class="box"><h3>${say('已完成','Completed')}</h3><small>${R.quests.filter(q=>r.state[q.id]===2).map(q=>q.name).join(' · ')}</small></div>`:''}`];
      }
      case 'atlas':
        return [here.name+say(' · 区域地图',' · Map'),`<div class="row"><h3>${world.guide().label}</h3>${btn('open:regions',say('世界地图','World'),'gold')}</div><canvas id="bigMap" aria-label="${say('点击地图前往对应位置','Tap to travel')}"></canvas>
          <small>${say('点击地图移动　','Tap to move　')}<span class="ok">${say('绿圈 安全区','Safe')}</span>　<span class="bad">${say('红点 冰尸','Foes')}</span>　<span style="color:#ff9ee7">${say('◆ 精英','◆ Elite')}</span></small>
          ${t.id?`<small>${say('本图首领　','Boss　')}${here.boss}${say('　专属掉落　','　Drop　')}<b>${Outfit.items[here.item].name}</b></small>`:
            `<div class="npcGrid">${R.npcs.map(n=>btn('travel:'+n.id,n.role+' '+n.name+R.mark(r,n.id),'navBtn')).join('')}</div>`}
          <div class="townService">${btn('follow',say('前往任务','Follow'),'gold')+btn('recall',say('回城','Town'))}</div>
          <div class="box"><h3>${say('循环悬赏 · 本地 ','Bounty · ')}${world.huntMarks.filter(Boolean).length} / 3${say('　累计完成 ','　Clears ')}${r.bounties}${say(' 轮','')}</h3>
          <small>${say('每轮猎杀三只不同的精英，自动奖励 120 经验、3 勋章、4 极光核心。点击名字前往，抵达后手动攻击。','Defeat all three for 120 XP, 3 medals and 4 cores. Tap to approach, then attack manually.')}</small>
          <div class="hunts">${world.hunts.map((p,i)=>world.foes.some(z=>z.origin===p)?
            btn('hunt:'+i,(world.huntMarks[i]?'✓ ':'')+p.elite,'navBtn'):`<small>${p.elite}<br>${say('等待重生','Respawning')}</small>`).join('')}</div></div>`];
      case 'schools':{
        const mentor=R.nearby(s,'sage');
        return [say('流派与修行','Combat Styles'),`<div class="box">
          <h3>${say('雪原等级 Lv.','Lv.')}${r.level} · ${R.schools[r.school].name}</h3>
          <small>${r.level===50?say('已满级','Max level'):`${say('经验 ','XP ')}${r.xp} / ${R.xpGoal(r)}`}${say('　生命 ','　HP ')}${R.maxHP(s)}${say('　法力 ','　MP ')}${r.mana} / 100</small>
          <small>${say('每升一级增加 3 生命、1 点枪械和技能伤害。每在野外施法 12 次提升一级流派熟练度，最高五级。','Each level adds 3 HP and 1 to gun and skill damage. Every 12 casts in the wilds raises mastery by 1, up to 5.')}</small></div>
          ${mentor?'':btn('travel:sage',say('去找星澜 · 免费切换流派','Visit Lyra to switch for free'),'gold')}
          ${R.schools.map((t,i)=>`<div class="box questBox ${r.school===i?'tracked':''}">
            <div class="row"><h3 style="color:${t.color}">${t.name}${say(' · 熟练度 ',' · Mastery ')}${Math.min(5,Math.floor(r.practice[i]/12))}/5</h3>
            ${r.school===i?say('<b class="ok">当前流派</b>','<b class="ok">Active</b>'):mentor?btn('school:'+i,say('切换','Switch')):''}</div>
            ${t.skills.map(([type,name,cost,delay,desc],k)=>`<div class="row spellRow"><span style="color:${t.color}">${glyph(type)}</span><div>
              <b>${k?'R':'Q'}　${name}</b> <small>${say('法力 ','MP ')}${cost}${say(' · 冷却 ',' · CD ')}${delay}${say(' 秒','s')}</small><p>${desc}</p></div></div>`).join('')}</div>`).join('')}`];
      }
    }
  }
  function draw(page,ui,world,s,move){
    if(page==='regions'){
      for(const canvas of document.querySelectorAll('[data-cover]'))drawRegionCover(canvas,+canvas.dataset.cover);
    }
    if(page==='npc'){
      const c=document.getElementById('npcFace').getContext('2d');
      c.clearRect(0,0,200,204);c.save();c.translate(ui.npc==='smith'?89:100,186);c.scale(2.2,2.2);
      drawTownsfolk(c,ui.npc,.4);c.restore();
    }
    if(page==='atlas'){
      const map=document.getElementById('bigMap');
      const locate=PatrolAtlas.draw(map,world,s,true);
      map.onclick=e=>{const dest=locate(e.clientX,e.clientY);if(dest)move(dest)};
    }
  }
  return {view,draw,glyph};
})();
