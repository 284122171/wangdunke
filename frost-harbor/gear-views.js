(() => {
  'use strict';
  const G=Outfit,icon=window.gearIcon;
  const en=typeof harborEnglish!=='undefined'&&harborEnglish;
  const t=(zh,eng)=>en?eng:zh;
  const btn=(action,label,css='cyan',off=false)=>'<button data-do="'+action+'" class="'+css+'" '+(off?'disabled':'')+'>'+label+'</button>';
  const title=k=>G.materials[k.slice(0,-1)]+' Lv.'+k.at(-1);
  const mat=k=>'<i class="mat m'+k.at(-1)+'">'+icon(k.slice(0,-1))+'</i>';
  const drops=gain=>Object.entries(gain).map(([k,n])=>'<span class="part">'+mat(k)+title(k)+' ×'+n+'</span>').join('');
  const reward=(s,result,mode)=>{
    const id=G.lootTable[mode],item=G.items[id],left=4-s.bag.pity[id];
    return result.equipment?
      '<div class="legendPrize">'+icon(id)+'<span>'+t('获得传说装备 · ','Legendary drop · ')+item.name+
        '<small>'+t('已放入背包，可穿戴或用于升星','In your bag. Equip it or use it to add a star.')+'</small></span></div>':
      '<small class="center">'+t('再通关 '+left+' 次对应副本可得'+item.name,
        item.name+' drops within '+left+' more dungeon '+(left===1?'win':'wins')+'.')+'</small>';
  };
  const currency=k=>k==='coins'?t('金币','Coins'):Harbor.names[k]||title(k);
  function cost(s,plan) {
    return '<div class="tags">'+Object.entries(plan.cost).map(([k,n])=>{
      const owned=G.count(s,k);
      return '<span class="part '+(owned<n?'bad':'')+'">'+(Harbor.names[k]?harborArt(k):k==='coins'?'':mat(k))+currency(k)+' '+owned+'/'+n+'</span>';
    }).join('')+'</div>';
  }
  function boosts(stats,all=false) {
    return Object.entries(G.labels).filter(([k])=>all || stats[k]).map(([k,name])=>
      '<span>'+name+' <b>'+(stats[k]?(k==='reload'?'−':'+'):'')+stats[k]+(['production','reload'].includes(k)?'%':'')+'</b></span>').join('');
  }
  const stars=n=>'<span class="gearStars">'+'★'.repeat(n)+'<i>'+'★'.repeat(5-n)+'</i></span>';
  const gearStyle=document.createElement('style');
  gearStyle.textContent=`
    .regionGear {--tint:#a4ffbf;--glow:#1d7250}
    .regionGear.map2 {--tint:#ffc48e;--glow:#905234}
    .regionGear.map3 {--tint:#e4dbff;--glow:#625085}
    .regionGear.map4 {--tint:#ffb59c;--glow:#a63228}
    .regionGear.map5 {--tint:#8cfff1;--glow:#0f778a}
    .regionGear.map6 {--tint:#f2b6ff;--glow:#6746ad}
    .gearTile.regionGear,.gearHero.regionGear,.box.regionGear {
      background:radial-gradient(ellipse at 50% 34%,var(--glow),#0d243d 78%);border-color:var(--tint)}
    .gearTile.regionGear.worn {border-color:#ffe07d;box-shadow:inset 0 0 0 2px #f5bd4c,0 0 8px #f2ab4b80}
    .gearTile.regionGear .origin {color:var(--tint);font-size:.9em}
    .gearHero.regionGear,.box.regionGear {background:linear-gradient(120deg,var(--glow),#0a213a 70%)}
    #content .box.regionGear h3 {color:var(--tint)}
    #content .box.regionGear small {color:#dcedfc}
    .runeWallet,.runeMark {display:inline-flex;align-items:center;justify-content:center;gap:.35em;flex-wrap:wrap}
    .runeWallet {font-size:.86em;font-weight:bold;color:#ffdb8d}
    .runeWallet span {color:#f5c0ff}
    .runeWallet svg {display:inline-block;width:1.1em;vertical-align:middle}
    .runeMark svg,.runeChoice svg {filter:drop-shadow(0 2px 2px #020f26);width:1.45em;height:auto}
    .runeMark {color:#fff3c9}
    .runeBox {background:linear-gradient(150deg,#1b3f5d,#0b1e37 75%);border-color:#967b52;padding:.65em}
    .runeBox>.row {flex-wrap:wrap;gap:.3em}
    .runeChoice {display:grid;grid-template-columns:2.65em 1fr auto;align-items:center;gap:.5em;padding:.5em .6em;
      border:1px solid #55728a;border-radius:12px;background:linear-gradient(105deg,var(--glow),#051a32 48%)}
    .runeChoice.socketed {border-color:#f7c957;box-shadow:inset 0 0 10px #ffcf5536}
    .runeChoice svg {width:100%}
    .runeChoice .boosts {font-size:.81em;gap:0 .6em}
    .runeChoice .boosts span {white-space:nowrap}
    #content .runeBox button {padding:.42em .75em}
    #content .runeChoice small {font-size:.78em}
    #content .matCell {flex-wrap:wrap}
    #content .matCell span {min-width:0;max-width:100%;flex-wrap:wrap;justify-content:center}
    #content .matCell b {min-width:0;overflow-wrap:anywhere;white-space:normal}
    @media(max-width:375px){
      .runeBox {padding:.5em}
      .runeChoice {grid-template-columns:2em 1fr auto;padding:.42em;gap:.3em}
    }`;
  if(en)gearStyle.textContent+=`
    #content .gearTabs {gap:.32em}
    #content .gearTabs button {min-width:0;padding:.4em .12em;font-size:clamp(13px,3.7vw,15px)}
    #content .gearTile {min-width:0;white-space:normal;overflow-wrap:anywhere;padding:.5em .18em;justify-content:flex-start}
    .gearTile>strong:not(.runeMark),.gearTile .origin {display:grid;place-items:center;min-height:2.5em}
    .gearTile .gearStars {letter-spacing:0;white-space:nowrap}
    .gearTile .runeMark {gap:.16em;font-size:.9em}
    .gearHero .gearIcon,.train .gearIcon {flex:none}
    .gearHero>div,.runeChoice>div,.train strong {min-width:0;overflow-wrap:anywhere}
    #content .gearHero h3 {letter-spacing:0;line-height:1.25}
    #content .runeChoice {grid-template-columns:2.45em minmax(0,1fr) auto}
    #content .runeChoice strong {font-size:.9em}
    #content .runeChoice small span {display:inline-block}
    #content .runeChoice .boosts span {white-space:normal}
    #content .gearWalletRow {flex-wrap:wrap;gap:.3em}
    #content .runeWallet {gap:.23em}
    #content .matGrid {grid-template-columns:3.8em repeat(3,minmax(0,1fr))}
    #content .matGrid>strong {max-width:none}
    #content .matCell {white-space:normal;flex-direction:column;gap:.1em}
    #content .matCell span {display:flex;gap:0 .25em}
    #content .train {gap:.4em}
    #content .train strong {font-size:.93em}
    @media(max-width:375px){
      #content .gearTile {font-size:.81em}
      #content .gearTile small {font-size:.89em}
      #content .matGrid {gap:4px;font-size:.95em}
      #content .matCell {font-size:.81em}
      #content .runeChoice {grid-template-columns:1.85em minmax(0,1fr) auto}
      #content .runeBox button {padding:.45em .55em}
      #content .train .gearIcon {width:2.4em;height:2.4em}
    }`;
  document.head.append(gearStyle);
  function wallet(s){
    const shard='<svg aria-hidden="true" viewBox="0 0 22 28"><path d="M12 1 21 10 9 27 1 16 4 6Z" fill="url(#fh-prism)" stroke="#ffc3ff"/><path d="M12 2 8 10 2 16 5 7Z" fill="#fff"/><path d="M8 10 20 10 9 26Z" fill="#7436ff" opacity=".75"/></svg>';
    return '<div class="runeWallet"><span>'+shard+t(' 碎片 ',' Shards ')+s.bag.shards+'</span> · '+currency('coins')+' '+s.coins+'</div>';
  }
  const seals=[
    ['#9f352f','#ff714a','M23 36Q8 32 18 18L19 24Q26 18 23 11Q34 20 30 25L34 22Q39 34 27 36Q30 31 25 26Q21 32 23 36Z'],
    ['#20509d','#4dd5ff','M24 12 36 17Q35 32 24 37Q13 32 12 17ZM24 17V32Q30 28 31 20Z'],
    ['#11645e','#35e1ae','M11 21H25Q32 21 32 16C31 9 23 11 23 17Q27 13 28 16Q28 18 24 18H14ZM10 27H32C43 27 40 14 33 19Q39 23 30 23H12ZM14 29H28C36 29 33 40 26 35Q31 35 28 32H17Z']
  ];
  function seal(i){
    const [shade,light,glyph]=seals[i];
    return `<svg aria-hidden="true" viewBox="0 0 48 48" stroke-linejoin="round">
      <path d="M24 1 44 12V36L24 47 4 36V12Z" fill="url(#fh-gold)" stroke="#180f1c" stroke-width="2"/>
      <path d="M24 5 40 14V34L24 43 8 34V14Z" fill="${shade}" stroke="#55321f"/>
      <path d="M24 5 40 14 24 11 8 14ZM8 14 13 18 8 34ZM24 43 40 34 34 31Z" fill="${light}"/>
      <path d="${glyph}" fill="#fff9db" fill-rule="evenodd" stroke="${light}" stroke-width="2" paint-order="stroke"/>
      <path d="M11 6 12 11 17 12 12 13 11 18 10 13 5 12 10 11Z" fill="#fff"/></svg>`;
  }
  function mark(socket){
    const i=socket.active-1;
    return i<0?'':'<strong class="runeMark">'+seal(i)+G.runes[i].name+' '+socket.levels[i]+t('阶','')+'</strong>';
  }
  function engraving(s,k,worn){
    const socket=s.bag.runes[k],command='engrave:'+k+':';
    const choices=G.runes.map(({name,bonus},i)=>{
      const active=socket.active===i+1,level=socket.levels[i];
      const plan=G.plan(s,'engrave',k,i+1),upgrade=plan && (!level||active);
      const preview=upgrade?level+1:level;
      const price=upgrade?Object.entries(plan.cost).map(([key,n])=>
        '<span class="'+(G.count(s,key)<n?'bad':'')+'">'+(key==='shards'?t('碎片','Shards'):currency('coins'))+' '+n+'</span>').join(' · '):
        plan?t('免费切换','Free swap'):t('已达最高阶','Max level');
      const label=!plan?t('已满阶','Max'):active?t('升阶','Level up'):level?t('镶嵌','Set'):t('铭刻','Engrave');
      return `<div class="runeChoice${active?' socketed':''}" style="--glow:${seals[i][0]}aa">
        ${seal(i)}<div><strong>${name} ${active&&upgrade?'→':'·'} ${en?'Lv.':''}${preview}${t(' 阶','')}</strong>
        <div class="boosts">${boosts(bonus(preview))}</div><small>${price}</small></div>
        ${btn(command+(i+1),label,upgrade?'gold':'cyan',!plan||!G.canPay(s,plan.cost))}</div>`;
    }).join('');
    return '<section class="box runeBox"><div class="row"><h3>'+t('铁匠铭刻','Runes')+'</h3>'+wallet(s)+'</div>'+
      '<small>'+t('野外收集符文碎片。每件装备限一枚，免费切换或取下，保留符文等阶。','Find shards in the Wilds. Each item holds one rune. Swap or remove it for free and keep its level.')+
      (worn?'':t('穿戴后生效。',' Equip this item to activate its rune.'))+'</small>'+
      (socket.active?'<div class="row"><div>'+mark(socket)+'<div class="boosts">'+
        boosts(G.runes[socket.active-1].bonus(socket.levels[socket.active-1]))+'</div></div>'+btn(command+'0',t('取下符文','Remove'),'navBtn')+'</div>':'')+
      choices+'</section>';
  }
  const regionClass=item=>item.map?' regionGear map'+item.map:'';
  function equipment(s) {
    const b=s.bag;
    const card=k=>{
      const item=G.items[k],g=b.gear[k],worn=b.equipped[item.slot]===k;
      const origin=item.map?'<b class="origin">'+item.source+'</b>':'';
      const hint=item.map?'':item.source?'<b>'+t('副本 ','Wins ')+b.pity[k]+'/4</b>':'<b>'+t('去锻造','Forge')+'</b>';
      const slot=G.slots[item.slot];
      return btn('inspect:'+k,
        '<small>'+(worn?t(slot+' · 已装备','✓ '+slot):slot+(g.copies?' · ×'+g.copies:''))+'</small>'+icon(k)+
        '<strong>'+item.name+'</strong>'+origin+(g.copies?stars(g.stars)+'<b>Lv.'+g.level+'</b>'+mark(b.runes[k]):hint),
        'gearTile '+(worn?'worn':g.copies?'owned':'blueprint')+(regionClass(item)||(item.source?' legendary':'')));
    };
    const cards=Object.keys(G.items).filter(k=>!G.items[k].map).map(card).join('');
    const found=G.mapItems.filter(k=>b.gear[k].copies).length;
    return '<div class="row gearWalletRow"><h3>'+t('装备库','Armory')+'</h3>'+wallet(s)+'</div><div class="gearGrid">'+cards+'</div>'+
      '<small>'+t('点选已拥有的装备可铭刻符文。船长升级赠送普通装备，金色传说装备仅从副本掉落。每类可穿戴一件。',
        'Equip one item per slot. Select an item you own to engrave a rune. Captain levels grant basic gear. Gold legendary items only drop in dungeons.')+'</small>'+
      '<div class="row"><h3>'+t('地图珍品','Region gear')+'</h3><b>'+t('已收集 ','Found ')+found+' / '+G.mapItems.length+'</b></div>'+
      '<div class="gearGrid">'+G.mapItems.map(card).join('')+'</div>'+
      '<small>'+t('每张地图有一件专属装备。每次击败守关首领或累计击败当地 3 名精英，必得 1 件。',
        'Each region has a unique item. Defeat its boss or any 3 local elites to earn a copy.')+'</small>'+
      '<div class="box"><h3>'+t('装备、符文与天赋总加成','Gear, runes and talents')+'</h3><div class="boosts">'+boosts(G.stats(s),true)+'</div></div>'+
      btn('open:captain',t('船长成长','Captain')+' · Lv.'+s.rank,'navBtn');
  }
  function mapSource(s,item) {
    const progress=(s.travel?.elites?.[item.map]||0)%3;
    return '<div class="box'+regionClass(item)+'"><h3>'+item.source+t(' · 地图专属',' exclusive')+'</h3>'+
      '<small>'+t('每次击败守关首领必得 1 件。每累计击败当地 3 名精英也必得 1 件。重复掉落可用于升星。',
        'Earn a copy for every boss and every 3 elites you defeat here. Use spare copies to add stars.')+'</small>'+
      '<div class="row"><b>'+t('精英 ','Elites ')+progress+' / 3</b>'+
      (window.location?.hash==='#camp'?btn('field',t('返回野外','Wilds'),'cyan'):btn('open:regions',t('世界地图','World map'),'cyan'))+'</div></div>';
  }
  function detail(s,k) {
    const item=G.items[k],g=s.bag.gear[k],worn=s.bag.equipped[item.slot],own=!!g.copies;
    const line=(l,r)=>'<div class="boosts">'+boosts(G.gearStats(s,k,l,r))+'</div>';
    const actionBox=(action,label,text,extra='')=>{
      const p=G.plan(s,action,k);
      if(!p)return '<small>'+label+t('已满',' at maximum')+'</small>';
      const spare=p.spares?'<small class="'+(p.spares>=g.copies?'bad':'')+'">'+t('同款副件 ','Spare copies ')+(g.copies-1)+'/'+p.spares+
        t(' · 保留主件等级',' · Item level stays the same')+'</small>':'';
      return '<div class="box"><div class="row"><h4>'+label+'</h4>'+btn(action+':'+k,text,'gold')+'</div>'+extra+spare+cost(s,p)+'</div>';
    };
    return [t('装备工坊','Workshop'),
      '<div class="gearHero'+regionClass(item)+'">'+icon(k)+'<div><h3>'+item.name+' · '+G.slots[item.slot]+'</h3>'+
      (own?stars(g.stars)+' Lv.'+g.level+'<small>'+t('副件 ','Spare copies ')+(g.copies-1)+t(' 件','')+'</small>':
        '<small>'+t('未拥有 · 初始属性','Unowned · Base stats')+'</small>')+
      line(g.level||1,g.stars||1)+'</div></div><small>'+item.desc+'</small>'+
      (own?btn('wear:'+k,worn===k?t('卸下','Unequip'):worn?t('替换','Replace ')+G.items[worn].name:t('装备','Equip'),'cyan'):'')+
      (own?engraving(s,k,worn===k):'')+
      (item.map?mapSource(s,item):
        item.source?'<div class="box"><h3>'+t('传说 · 副本专属','Legendary · Dungeon drop')+'</h3><small>'+item.source+'</small><small>'+
          t('对应副本合计每胜 4 次必掉一件。首次打通第 3、6、9、12 关或击退无尽首领也必掉，获得后重新计数。',
            'Every 4 wins across these dungeons guarantee a copy. First clears of stages 3, 6, 9 and 12 and each Endless Horde boss also guarantee a drop. Each drop resets the count.')+
          '</small><b>'+t('当前进度 ','Wins ')+s.bag.pity[k]+' / 4</b></div>':'')+
      (own||!item.source?'<small>'+t('下方材料和金币按持有量 / 需求量显示。','Costs show how much you have / need.')+'</small>':'')+
      (own?actionBox('temper',g.level<10?t('强化至 Lv.','Next · Lv.')+(g.level+1):t('等级','Level'),t('强化','Upgrade'),line(g.level+1,g.stars))+
        actionBox('promote',g.stars<5?t('合成至 ','Next · ')+(g.stars+1)+t(' 星',' stars'):t('星级','Stars'),t('升星','Add star'),line(g.level,g.stars+1)):'')+
      (item.map?'':item.source?btn('open:trials',t('前往副本','Dungeons'),'gold'):actionBox('craft',own?t('锻造同款副件','Spare copy'):t('锻造首件','First copy'),t('锻造','Forge')))+
      (own||!item.source?btn('openForge',t('查看材料合成','Craft materials'),'navBtn'):'')];
  }
  function forge(s,selected) {
    const sources={iron:t('冰港尸潮、矿洞寻宝和补给','Icebound Horde, Gem Mine and supplies'),
      hide:t('雪橇淘金、雪原守卫和远征','Gold Rush, Convoy Guard and voyages'),
      core:t('三星通关、远征和补给','three-star wins, voyages and supplies'),
      page:t('冰海领航、无尽尸潮和补给','Ice Pilot, Endless Horde and supplies')};
    const cells=Object.entries(G.materials).map(([k,name])=>'<strong>'+name+'</strong>'+G.qualities.map(l=>{
      const id=k+l;
      return btn('material:'+id,mat(id)+'<span>Lv.'+l+'<b>×'+s.bag.mats[id]+'</b></span>','matCell '+(selected===id?'picked':''));
    }).join('')).join('');
    const id=selected.slice(0,-1);
    const p=G.plan(s,'synth',selected,1);
    return '<div class="row"><h3>'+t('材料背包','Materials')+'</h3><small>'+t('点选目标材料','Select a material')+'</small></div><div class="matGrid">'+cells+'</div>'+
      '<div class="box"><h3>'+t('合成 ','Craft ')+title(selected)+'</h3><small>'+t('每份消耗 · 持有量 / 需求量','Cost per item · Have / need')+'</small>'+cost(s,p)+
      '<div class="actionGroup">'+btn('synth:'+selected+':1',t('合成 1 份','Craft 1'),'gold')+btn('synth:'+selected+':5',t('合成 5 份','Craft 5'))+'</div></div>'+
      '<small>'+t('一级'+G.materials[id]+'可从'+sources[id]+'获得。每 3 份同级材料可以合成 1 份更高级材料。',
        'Get Lv.1 '+G.materials[id]+' from '+sources[id]+'. Combine 3 of the same level to make 1 of the next level.')+'</small>';
  }
  function training(s,isTalent) {
    const entries=isTalent?G.talents:G.skills;
    const intro=isTalent?'<h3>'+t('剩余天赋点 ','Points left ')+G.free(s)+' / '+G.points(s)+'</h3><small>'+
      t('初始 1 点。船长每升一级、常规副本每累计 12 星各加 1 点，总计最多 10 点。可随时免费重置。',
        'Start with 1 point. Gain 1 per Captain level and 1 per 12 regular dungeon stars, up to 10. Reset for free anytime.')+'</small>':
      '<h3>'+t('技能训练','Skill training')+'</h3><small>'+t('升级后自动生效。升级至 3 级需二级技能书，升至 5 级需三级技能书。',
        'Skills activate automatically. You need a Lv.2 Skill Book for level 3 and a Lv.3 book for level 5.')+'</small>';
    return intro+Object.entries(entries).map(([id,info])=>{
      const n=(isTalent?s.bag.talents:s.bag.skills)[id],op=isTalent?'talent':'learn',p=G.plan(s,op,id);
      const label=n===5?t('已满级','Max'):isTalent?t('加点','Add'):n?t('升级','Level up'):t('学习','Learn');
      return '<div class="box"><div class="row train">'+icon(id)+'<strong>'+info.name+' '+n+'/5</strong>'+btn(op+':'+id,label,'cyan',!p)+'</div><small>'+info.desc+'</small>'+
        (isTalent||!p?'':cost(s,p))+'</div>';
    }).join('')+(isTalent?btn('respec',t('免费重置天赋','Reset for free'),'navBtn',G.free(s)===G.points(s)):
      btn('books',t('合成技能书','Craft Skill Books'),'navBtn'));
  }
  function bag(s,ui){
    const tabs={equipment:t('装备','Gear'),forge:t('合成','Craft'),skills:t('技能','Skills'),talents:t('天赋','Talents')};
    const tab=ui.bagTab||'equipment';
    const nav=Object.entries(tabs).map(([k,label])=>btn('tab:'+k,label,tab===k?'gold':'navBtn')).join('');
    const body=tab==='equipment'?equipment(s):tab==='forge'?forge(s,ui.material||'iron1'):training(s,tab==='talents');
    return [t('船长背包','Backpack'),'<div class="actionGroup gearTabs">'+nav+'</div>'+body];
  }
  window.gearViews={bag,detail,drops,reward};
})();
