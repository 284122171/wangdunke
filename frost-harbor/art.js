// Original artwork is kept as shared texture sheets. Values are source rectangles, in pixels.
(() => {
  const circle='circle(49%)';
  const frames = {
    hud: [941,1672,{
      avatar:[15,9,155,158,circle], mail:[825,26,101,102,circle], gift:[824,135,103,103,circle],
      scroll:[824,247,103,103,circle],
      map:[24,1503,149,108,'polygon(0 100%,14% 14%,39% 1%,59% 11%,88% 0,100% 100%,67% 90%,37% 99%,24% 88%)'],
      crew:[204,1497,163,115,'polygon(2% 100%,6% 72%,17% 55%,14% 31%,32% 7%,49% 0,60% 6%,64% 19%,78% 14%,93% 23%,91% 40%,100% 61%,100% 100%)'],
      axes:[579,1497,158,119,'polygon(5% 12%,22% 0,35% 12%,51% 3%,71% 15%,83% 0,96% 15%,99% 36%,86% 53%,73% 48%,85% 79%,71% 96%,58% 93%,49% 100%,23% 96%,13% 81%,28% 50%,12% 57%,3% 38%)'],
      banner:[777,1502,130,115,'polygon(1% 2%,99% 2%,99% 22%,90% 22%,92% 99%,50% 81%,11% 98%,14% 20%,2% 20%)']
    }],
    atlas:[1536,1024,{
      tower:[7,2,380,416], lodge:[397,1,354,419], mill:[745,8,410,409], garden:[1147,6,386,413],
      captain:[62,417,328,356], logger:[388,417,356,352], farmer:[780,423,285,344],
      wood:[41,829,189,146,'polygon(0 55%,15% 33%,32% 22%,69% 0,83% 1%,92% 17%,91% 26%,100% 35%,98% 57%,88% 67%,82% 77%,33% 99%,15% 97%,11% 86%,1% 78%)'],
      food:[262,831,132,139,'inset(2% 2% round 43% / 15%)'],
      coal:[427,833,187,140,'polygon(3% 64%,15% 46%,26% 20%,39% 15%,56% 2%,75% 7%,83% 20%,85% 36%,93% 46%,98% 77%,79% 84%,56% 98%,27% 92%,3% 85%)'],
      gem:[627,814,133,159,'polygon(0 68%,7% 47%,20% 51%,30% 18%,66% 3%,81% 21%,79% 45%,91% 43%,99% 52%,91% 81%,64% 98%,34% 95%,5% 85%)'],
      compass:[781,802,151,164,'polygon(2% 52%,8% 38%,19% 26%,35% 19%,50% 15%,52% 5%,65% 0,82% 4%,82% 12%,75% 20%,90% 32%,98% 48%,98% 71%,85% 89%,63% 100%,37% 100%,14% 88%,3% 71%)'],
      hammer:[948,815,160,162,'polygon(30% 1%,91% 21%,95% 32%,86% 54%,62% 47%,30% 98%,14% 95%,5% 86%,43% 37%,21% 30%,21% 18%)'],
      chest:[1126,815,176,162,'polygon(6% 87%,6% 50%,12% 30%,30% 4%,57% 4%,87% 7%,96% 27%,90% 90%,56% 99%)'],
      helm:[1304,786,197,194,circle]
    }],
    extras:[2172,724,{sled:[95,109,620,554],stove:[819,29,539,650],buoy:[1574,28,470,674]}]
  };
  const icons={};
  for(const [sheet,[w,h,entries]] of Object.entries(frames)){
    for(const [key,[x,y,width,height,cut]] of Object.entries(entries)){
      const ratio=width+'/'+height;
      const tile=(100*w/width)+'% '+(100*h/height)+'%';
      const pos=(100*x/(w-width))+'% '+(100*y/(h-height))+'%';
      const fade=!cut && sheet==='atlas'?' silhouette':'';
      icons[key]='<i aria-hidden="true" class="art '+sheet+fade+'" style="--tile:'+tile+';--pos:'+pos+';--ratio:'+ratio+';--cut:'+(cut||'none')+'"></i>';
    }
  }
  icons.kiln=icons.stove;
  window.harborArt=name=>icons[name]||'';

  const shapes={
    snow:'<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9.2 3.6 12 6l2.8-2.4M9.2 20.4 12 18l2.8 2.4M3.5 10.5 7 9 6.5 5.4M17.5 18.6 17 15l3.5-1.5M6.5 18.6 7 15l-3.5-1.5M20.5 10.5 17 9l.5-3.6"/>',
    sun:'<circle cx="12" cy="12" r="5.6" fill="currentColor"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.6 1.6m12.8 12.8L20 20M4 20l1.6-1.6M18.4 5.6 20 4"/>',
    close:'<path d="M6 6l12 12M6 18 18 6" stroke-width="3.5"/>',
    back:'<path d="M15 5l-7 7 7 7" stroke-width="3.5"/>',
    mute:'<path d="M2 9h4l5-5v16l-5-5H2z" fill="currentColor"/><path d="m16 9 6 6m-6 0 6-6"/>',
    sound:'<path d="M2 9h4l5-5v16l-5-5H2z" fill="currentColor"/><path d="M15 8q4 4 0 8m3-11q7 7 0 14"/>',
    star:'<path fill="currentColor" d="m12 1 3 7 7 1-5 5 1 8-6-4-6 4 1-8-5-5 7-1z"/>'
  };
  window.harborSymbol=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+shapes[name]+'</svg>';
})();
