// Locale changes reload the same save slot. In an offline file, a query keeps
// the same file path and lets users switch even if storage is disabled.
(()=>{
  'use strict';
  const key='frost-harbor.language';
  const url=new URL(location.href);
  let stored;
  try{stored=localStorage.getItem(key)}catch{}
  const lang=[url.searchParams.get('lang'),stored,document.documentElement.dataset.defaultLanguage]
    .find(x=>x==='en'||x==='zh')||(/^zh/i.test(navigator.language)?'zh':'en');
  window.harborEnglish=lang==='en';
  window.switchHarborLanguage=()=>{
    const next=lang==='zh'?'en':'zh';
    try{localStorage.setItem(key,next)}catch{}
    url.hash=location.hash;
    url.searchParams.set('lang',next);
    location.replace(url.href);
  };
  if(!window.harborEnglish)return;
  document.documentElement.lang='en';
  document.title='Frost Harbor';
  const labels={
    雪原巡逻:'Field patrol', '雪原，点击地面行走，点冰尸射击，靠近资源自动采集':'Tap to walk, target enemies or gather resources',
    船长与暂停:'Profile and pause',音效:'Sound',背包:'Bag',营地:'Camp','任务簿 T':'Quests T',任务:'Quests',
    前往追踪目标:'Follow objective','雪原地图 M':'Area map M','世界地图 G':'World map G',世界:'World',
    找擂主切磋:'Meet the arena master',擂台:'Arena',流派:'Styles','饮用热饮，回复生命 F':'Use tonic F',
    拖动摇杆移动:'Drag to move',按住射击:'Hold to fire',射击:'Fire',闪避:'Dash',冰爆:'Ice',
    极寒灯塔:'Frost Harbor',避风港:'Camp',返回雪原:'Wilds',船长档案与暂停:'Profile and pause',
    背包与装备:'Bag and gear',天气与过夜条件:'Weather',港口来信与玩法:'Mail and help',每日补给:'Daily supplies',
    挑战副本:'Dungeons',建造:'Build',营地功能:'Camp menu',海图:'Chart',居民:'Crew',营地总览:'Camp',
    远征:'Voyage',商会:'Trade',返回:'Back',关闭:'Close'
  };
  // Translate static labels before any gameplay scripts add dynamic values.
  for(const el of document.querySelectorAll('[aria-label]')){
    const value=labels[el.getAttribute('aria-label')];
    if(value)el.setAttribute('aria-label',value);
  }
  const nodes=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(nodes.nextNode()){
    const node=nodes.currentNode,value=labels[node.data.trim()];
    if(value)node.data=value;
  }
})();
