// Index 0 is the story settlement. Remaining entries are replayable hunts.
const HarborRegions=(()=>{
  'use strict';
  const en=typeof harborEnglish!=='undefined'&&harborEnglish;
  const t=(zh,eng)=>en?eng:zh;
  const list=[
    {name:t('海灯镇','Lantern Bay'),boss:t('冰原尸王','Frost King'),entry:{x:1200,y:930},color:'#92e6ff'},
    {name:t('苍翠林海','Greenveil Woods'),boss:t('苔冠兽王','Moss King'),item:'thorn',common:'rifle',color:'#89f4a9',event:'pine',goal:t('采伐林木','Cut trees'),need:2,kills:3},
    {name:t('赤铜矿渊','Copper Depths'),boss:t('铜甲矿魔','Copper Fiend'),item:'copper',common:'plate',color:'#ffc290',event:'rock',goal:t('开采矿石','Mine ore'),need:3,kills:3},
    {name:t('白骨遗城','Bonekeep'),boss:t('亡骨领主','Bone Lord'),item:'bone',common:'scope',color:'#e2d7ff',event:'chest',goal:t('搜查遗宝','Open chests'),need:2,kills:4},
    {name:t('熔火裂谷','Ember Rift'),boss:t('焚天巨魔','Ember Troll'),item:'ember',common:'cannon',color:'#ff9c68',event:'elite',goal:t('剿灭精英','Hunt elites'),need:2,kills:5},
    {name:t('沉船海湾','Shipwreck Bay'),boss:t('深渊船长','Dread Captain'),item:'tide',common:'jacket',color:'#78ebf1',event:'runner',goal:t('追猎疾行者','Hunt runners'),need:2,kills:6},
    {name:t('星辉神殿','Starfall Temple'),boss:t('星蚀神使','Star Herald'),item:'star',common:'pendant',color:'#dec0ff',event:'elite',goal:t('剿灭精英','Hunt elites'),need:3,kills:7}
  ];
  function create(){
    return {id:0,saved:list.map(()=>null),marks:list.map(()=>0),elites:list.map(()=>0),
      hunts:list.map(()=>[false,false,false])};
  }
  function valid(travel,validField){
    return travel.id<list.length&&travel.saved[travel.id]===null&&(!travel.id||!!travel.saved[0])&&
      travel.saved.every(f=>f===null||validField(f))&&
      travel.marks.every((n,i)=>n<=(list[i].need||0))&&
      travel.hunts.every(a=>!a.every(Boolean));
  }
  function record(s,event){
    const {id,marks}=s.travel,def=list[id];
    if(def.event===event&&marks[id]<def.need)marks[id]++;
  }
  // Save only the inactive fields. HP, gear, XP and skill resources follow the hero.
  function enter(s,id,newField){
    const t=s.travel;
    if(!Number.isInteger(id)||!list[id]||id===t.id||!s.field.hp)return false;
    const makeMap=typeof module!=='undefined'?require('./region-maps.js'):createRegionMap;
    const anchor=id?makeMap(id).entry:list[0].entry;
    const f=t.saved[id]||newField();
    t.saved[t.id]=s.field;
    t.saved[id]=null;
    t.id=id;
    Object.assign(f,{x:anchor.x,y:anchor.y,hp:s.field.hp});
    s.field=f;
    return true;
  }
  return {list,create,valid,record,enter};
})();
if(typeof module!=='undefined')module.exports=HarborRegions;
