(() => {
  'use strict';
  const G=Outfit,icon=window.gearIcon;
  const btn=(action,label,css='cyan',off=false)=>'<button data-do="'+action+'" class="'+css+'" '+(off?'disabled':'')+'>'+label+'</button>';
  const title=k=>G.materials[k.slice(0,-1)]+' Lv.'+k.at(-1);
  const mat=k=>'<i class="mat m'+k.at(-1)+'">'+icon(k.slice(0,-1))+'</i>';
  const drops=gain=>Object.entries(gain).map(([k,n])=>'<span class="part">'+mat(k)+title(k)+' ×'+n+'</span>').join('');
  const reward=(s,result,mode)=>{
    const id=G.lootTable[mode],item=G.items[id];
    return result.equipment?
      '<div class="legendPrize">'+icon(id)+'<span>获得传说装备 · '+item.name+'<small>已放入背包，可穿戴或用于升星</small></span></div>':
      '<small class="center">再通关 '+(4-s.bag.pity[id])+' 次对应副本可得'+item.name+'</small>';
  };
  const currency=k=>k==='coins'?'金币':Harbor.names[k]||title(k);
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
  function equipment(s) {
    const b=s.bag;
    const cards=Object.entries(G.items).map(([k,item])=>{
      const g=b.gear[k], worn=b.equipped[item.slot]===k;
      return btn('inspect:'+k,
        '<small>'+G.slots[item.slot]+(worn?' · 已装备':g.copies?' · ×'+g.copies:'')+'</small>'+icon(k)+
        '<strong>'+item.name+'</strong>'+(g.copies?stars(g.stars)+'<b>Lv.'+g.level+'</b>':item.source?'<b>副本 '+b.pity[k]+'/4</b>':'<b>去锻造</b>'),
        'gearTile '+(worn?'worn':g.copies?'owned':'blueprint')+(item.source?' legendary':''));
    }).join('');
    return '<div class="row"><h3>装备库</h3><b>金币 '+s.coins+'</b></div><div class="gearGrid">'+cards+'</div>'+
      '<small>船长升级赠送普通装备。金色传说装备仅从副本掉落，点装备查看来源。每类可穿戴一件。</small>'+
      '<div class="box"><h3>当前装备与天赋加成</h3><div class="boosts">'+boosts(G.stats(s),true)+'</div></div>'+
      btn('open:captain','船长成长 · Lv.'+s.rank,'navBtn');
  }
  function detail(s,k) {
    const item=G.items[k],g=s.bag.gear[k],worn=s.bag.equipped[item.slot],own=!!g.copies;
    const line=(l,r)=>'<div class="boosts">'+boosts(G.itemStats(k,l,r))+'</div>';
    const actionBox=(action,label,text,extra='')=>{
      const p=G.plan(s,action,k);
      if(!p)return '<small>'+label+'已满</small>';
      const spare=p.spares?'<small class="'+(p.spares>=g.copies?'bad':'')+'">同款副件 '+(g.copies-1)+'/'+p.spares+' · 保留主件等级</small>':'';
      return '<div class="box"><div class="row"><h4>'+label+'</h4>'+btn(action+':'+k,text,'gold')+'</div>'+extra+spare+cost(s,p)+'</div>';
    };
    return ['装备工坊',
      '<div class="gearHero">'+icon(k)+'<div><h3>'+item.name+' · '+G.slots[item.slot]+'</h3>'+
      (own?stars(g.stars)+' Lv.'+g.level+'<small>副件 '+(g.copies-1)+' 件</small>':'<small>未拥有 · 初始属性</small>')+
      line(g.level||1,g.stars||1)+'</div></div><small>'+item.desc+'</small>'+
      (own?btn('wear:'+k,worn===k?'卸下':worn?'替换'+G.items[worn].name:'装备','cyan'):'')+
      (item.source?'<div class="box"><h3>传说 · 副本专属</h3><small>'+item.source+'</small><small>对应副本合计每胜 4 次必掉一件。首次打通第 3、6、9、12 关或击退无尽首领也必掉，获得后重新计数。</small><b>当前进度 '+s.bag.pity[k]+' / 4</b></div>':'')+
      (own||!item.source?'<small>下方材料和金币按持有量 / 需求量显示。</small>':'')+
      (own?actionBox('temper',g.level<10?'强化至 Lv.'+(g.level+1):'等级','强化',line(g.level+1,g.stars))+
        actionBox('promote',g.stars<5?'合成至 '+(g.stars+1)+' 星':'星级','升星',line(g.level,g.stars+1)):'')+
      (item.source?btn('open:trials','前往副本','gold'):actionBox('craft',own?'锻造同款副件':'锻造首件','锻造'))+
      (own||!item.source?btn('openForge','查看材料合成','navBtn'):'')];
  }
  function forge(s,selected) {
    const sources={iron:'冰港尸潮、矿洞寻宝和补给',hide:'雪橇淘金、雪原守卫和远征',core:'三星通关、远征和补给',page:'冰海领航、无尽尸潮和补给'};
    const cells=Object.entries(G.materials).map(([k,name])=>'<strong>'+name+'</strong>'+G.qualities.map(l=>{
      const id=k+l;
      return btn('material:'+id,mat(id)+'<span>Lv.'+l+'<b>×'+s.bag.mats[id]+'</b></span>','matCell '+(selected===id?'picked':''));
    }).join('')).join('');
    const id=selected.slice(0,-1);
    const p=G.plan(s,'synth',selected,1);
    return '<div class="row"><h3>材料背包</h3><small>点选目标材料</small></div><div class="matGrid">'+cells+'</div>'+
      '<div class="box"><h3>合成 '+title(selected)+'</h3><small>每份消耗 · 持有量 / 需求量</small>'+cost(s,p)+
      '<div class="actionGroup">'+btn('synth:'+selected+':1','合成 1 份','gold')+btn('synth:'+selected+':5','合成 5 份')+'</div></div>'+
      '<small>一级'+G.materials[id]+'可从'+sources[id]+'获得。每 3 份同级材料可以合成 1 份更高级材料。</small>';
  }
  function training(s,isTalent) {
    const entries=isTalent?G.talents:G.skills;
    const intro=isTalent?'<h3>剩余天赋点 '+G.free(s)+' / '+G.points(s)+'</h3><small>初始 1 点。船长每升一级、常规副本每累计 12 星各加 1 点，总计最多 10 点。可随时免费重置。</small>':
      '<h3>技能训练</h3><small>升级后自动生效。升级至 3 级需二级技能书，升至 5 级需三级技能书。</small>';
    return intro+Object.entries(entries).map(([id,info])=>{
      const n=(isTalent?s.bag.talents:s.bag.skills)[id],op=isTalent?'talent':'learn',p=G.plan(s,op,id);
      const label=n===5?'已满级':isTalent?'加点':n?'升级':'学习';
      return '<div class="box"><div class="row train">'+icon(id)+'<strong>'+info.name+' '+n+'/5</strong>'+btn(op+':'+id,label,'cyan',!p)+'</div><small>'+info.desc+'</small>'+
        (isTalent||!p?'':cost(s,p))+'</div>';
    }).join('')+(isTalent?btn('respec','免费重置天赋','navBtn',G.free(s)===G.points(s)):btn('books','合成技能书','navBtn'));
  }
  function bag(s,ui){
    const tabs={equipment:'装备',forge:'合成',skills:'技能',talents:'天赋'};
    const tab=ui.bagTab||'equipment';
    const nav=Object.entries(tabs).map(([k,label])=>btn('tab:'+k,label,tab===k?'gold':'navBtn')).join('');
    const body=tab==='equipment'?equipment(s):tab==='forge'?forge(s,ui.material||'iron1'):training(s,tab==='talents');
    return ['船长背包','<div class="actionGroup gearTabs">'+nav+'</div>'+body];
  }
  window.gearViews={bag,detail,drops,reward};
})();
