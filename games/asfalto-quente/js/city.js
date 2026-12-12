// ===== cidade: bairros, prédios, locais, rampas, pacotes =====
const buildings=[],trees=[],sites=[],ramps=[],pkgs=[],frenzies=[],cranes=[],lamps=[],pickups=[];
const PAL=[
  ['#7a4a35','#8c5a3c','#5f6a70','#9a9488','#6b4f3a','#3f5560','#a0522d'],
  ['#3d5a78','#6c7a89','#2f3b4a','#9aa8b5','#4e6d8a','#b8c2c9','#5b6573','#c9d3db'],
  ['#b24a3a','#c9873f','#8f5a44','#d9c9a3','#a64b4b','#7e5b46','#c46a3a']];
const CONT=['#b5452f','#2f6fa8','#3f8a4f','#d9a33a','#7a3f8a','#c8c4b8'];
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;
  if(f<0){r*=1+f;g*=1+f;b*=1+f}else{r+=(255-r)*f;g+=(255-g)*f;b+=(255-b)*f}
  return 'rgb('+(r|0)+','+(g|0)+','+(b|0)+')'}
const SPECIAL={'4,4':'hosp','2,2':'police','4,3':'bank','3,6':'boss','7,1':'base','5,6':'home'};
const SPC={hosp:'#e9e6df',police:'#2c4a86',bank:'#cdb67a',boss:'#3a2e22',home:'#9a5a3a',mansion:'#e8e2d0'};
function addBuilding(x,y,w,h,o){
  o=o||{};
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)grid[(y+j)*N+x+i]=BLD;
  const d=districtOfB(Math.floor(x/BS));
  const c=o.c||pickS(o.style==='cont'?CONT:PAL[d]);
  const det=[];const nd=o.style==='gable'||o.style==='cont'?0:1+Math.floor(rnd()*3);
  for(let i=0;i<nd;i++)det.push({u:.15+rnd()*.6,v:.15+rnd()*.6,s:8+rnd()*10});
  const b={x:x*T,y:y*T,w:w*T,h:h*T,ht:o.ht,c,style:o.style||'flat',special:o.special||null,heli:o.style==='glass'&&rnd()<.25&&w>=3&&h>=3,
    top:shade(c,-.28),side:shade(c,-.45),edge:shade(c,-.18),light:shade(c,.15),dark:shade(c,-.12),det,win:rnd()};
  buildings.push(b);return b;
}
function treeAt(x,y,r){trees.push({x,y,r:r||15+rnd()*11,c:pickS(['#3d6b2f','#2f5a2a','#4a7a34','#567f2e'])})}
function fillT(x,y,w,h,t){for(let j=0;j<h;j++)for(let i=0;i<w;i++)grid[(y+j)*N+x+i]=t}
function split(x,y,w,h,dp,d){
  const force=d===2&&(w>=4||h>=4);
  if(force||((w>=4||h>=4)&&rnd()<(d===1?(dp<1?.7:.25):(dp<2?.85:.35)))){
    if(w>=h&&w>=4){const s=2+Math.floor(rnd()*(w-3));split(x,y,s,h,dp+1,d);split(x+s,y,w-s,h,dp+1,d);return}
    if(h>=4){const s=2+Math.floor(rnd()*(h-3));split(x,y,w,s,dp+1,d);split(x,y+s,w,h-s,dp+1,d);return}
  }
  const r=rnd();
  if(d===0){
    if(r<.3){addBuilding(x,y,w,h,{style:'cont',ht:.05+rnd()*.05});return}
    if(r<.42){fillT(x,y,w,h,LOT);return}
    addBuilding(x,y,w,h,{ht:.1+rnd()*.16});
  }else if(d===1){
    if(r<.07){fillT(x,y,w,h,LOT);return}
    addBuilding(x,y,w,h,{style:'glass',ht:.3+rnd()*.45});
  }else{
    if(r<.25){fillT(x,y,w,h,GRASS);for(let i=0;i<Math.max(1,w*h/3);i++)treeAt((x+.4+rnd()*(w-.8))*T,(y+.4+rnd()*(h-.8))*T,10+rnd()*8);return}
    addBuilding(x,y,w,h,{style:'gable',ht:.05+rnd()*.08});
  }
}
let BASE=null,TANK_SPOT=null;
function genCity(){
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)grid[y*N+x]=x>=CITYN?WATER:(isRoadLine(x)||isRoadLine(y))?ROAD:WALK;
  for(let by=0;by<NB;by++)for(let bx=0;bx<NB;bx++){
    const x0=bx*BS+3,y0=by*BS+3,d=districtOfB(bx),sp=SPECIAL[bx+','+by];
    if(sp==='base'){fillT(x0,y0,6,6,LOT);addBuilding(x0,y0,2,2,{ht:.1,c:'#5a6142'});BASE={x:x0*T,y:y0*T,w:6*T,h:6*T};TANK_SPOT={x:(x0+4)*T,y:(y0+3.5)*T};continue}
    if(sp==='home'){fillT(x0,y0,6,6,GRASS);addBuilding(x0+1,y0+1,2,2,{style:'gable',ht:.09,c:SPC.home,special:'home'});fillT(x0+3,y0,2,6,LOT);
      treeAt((x0+5.4)*T,(y0+1)*T);treeAt((x0+5.4)*T,(y0+4.6)*T);treeAt((x0+1)*T,(y0+4.7)*T);continue}
    if(sp){fillT(x0,y0,6,6,LOT);addBuilding(x0+1,y0+1,4,4,{ht:sp==='bank'?.5:sp==='boss'?.42:.3,c:SPC[sp],special:sp});continue}
    if(rnd()<(d===2?.18:.1)&&!(bx===4&&by===4)){
      fillT(x0,y0,6,6,GRASS);for(let i=0;i<7;i++)treeAt((x0+.7+rnd()*4.6)*T,(y0+.7+rnd()*4.6)*T);continue}
    if(by===1){split(x0,y0,6,2,0,d);split(x0,y0+3,6,3,0,d);continue}
    split(x0,y0,6,6,0,d);
  }
  // linha de comboio (atravessa os quarteirões da 2.ª fila)
  for(let x=0;x<CITYN;x++)if(grid[RAIL_ROW*N+x]!==ROAD)grid[RAIL_ROW*N+x]=RAIL;
  for(let i=trees.length-1;i>=0;i--)if(Math.abs(trees[i].y-(RAIL_ROW+.5)*T)<T*.9)trees.splice(i,1);
  // rio, ponte levadiça e a Ilha
  const I=ISL;fillT(I.x0,I.y0,I.x1-I.x0+1,I.y1-I.y0+1,WALK);
  fillT(91,I.y0+1,2,I.y1-I.y0-1,ROAD);fillT(I.x0,BRIDGE_ROW,3,2,ROAD);fillT(CITYN,BRIDGE_ROW,I.x0-CITYN,2,BRIDGE);
  fillT(93,50,3,I.y1-50,LOT);
  addBuilding(93,23,3,5,{ht:.2,c:'#e8e2d0',special:'mansion'});
  fillT(88,22,3,5,GRASS);for(let i=0;i<6;i++)treeAt((88.4+rnd()*2.2)*T,(22.4+rnd()*4.2)*T);
  addBuilding(88,29,2,3,{style:'gable',ht:.07});addBuilding(88,34,2,4,{style:'gable',ht:.07});addBuilding(88,44,2,3,{style:'gable',ht:.07});
  addBuilding(88,49,2,4,{style:'gable',ht:.07});fillT(88,55,3,6,GRASS);for(let i=0;i<5;i++)treeAt((88.4+rnd()*2.2)*T,(55.4+rnd()*5.2)*T);
  addBuilding(88,63,2,3,{style:'gable',ht:.07});addBuilding(88,68,2,5,{style:'cont',ht:.06});
  addBuilding(93,31,3,4,{ht:.12,c:'#6d7b86'});fillT(93,36,3,3,GRASS);treeAt(94*T,37*T);addBuilding(93,43,3,5,{ht:.14,c:'#b8a98a',special:'hangar'});
  addBuilding(CITYN,RAIL_ROW-1,2,3,{ht:.07,c:'#4a4f55',special:'tunnel'});
  // cais (pontões no rio)
  for(const y of [7,31,58,72]){fillT(CITYN,y,2,1,WALK)}
  fillT(I.x0-2,64,2,1,WALK);
  buildings.sort((a,b)=>a.ht-b.ht);
  // gruas do porto
  for(const [bx,by] of [[0,1],[1,4],[2,6],[0,7]]){const x=(bx*BS+6)*T,y=(by*BS+6)*T;cranes.push({x,y,a:rnd()*TAU,len:200+rnd()*80,sp:(rnd()-.5)*.05})}
  // candeeiros nos cruzamentos
  for(let r=0;r<=MAXI;r+=BS)for(let c=0;c<=MAXI;c+=BS){if(c>0&&r>0)lamps.push({x:c*T-4,y:r*T-4});if(c<MAXI&&r<MAXI)lamps.push({x:(c+2)*T+4,y:(r+2)*T+4})}
}
genCity();

// locais especiais (no passeio que dá para a estrada)
function ring(bx,by,side,off){const x0=bx*BS+2,y0=by*BS+2;const p=side===0?[x0+off,y0]:side===1?[x0+7,y0+off]:side===2?[x0+off,y0+7]:[x0,y0+off];return {x:(p[0]+.5)*T,y:(p[1]+.5)*T}}
function site(type,bx,by,side,off,extra){const p=ring(bx,by,side,off);const s=Object.assign({type,x:p.x,y:p.y,bx,by},extra||{});sites.push(s);return s}
const phones=[[1,1],[6,1],[3,3],[1,6],[6,6],[4,5],[5,2],[0,4],[7,4]].map(([bx,by])=>site('phone',bx,by,2,7));
const gangPhones=[site('gphone',1,3,0,3,{g:0}),site('gphone',4,2,0,3,{g:1}),site('gphone',6,5,0,3,{g:2})];
const copPhone=site('cphone',2,3,0,3);
const bossSite=site('boss',3,6,0,3);
const homeSite=site('home',5,6,0,2);
const garageSite=site('garage',5,6,0,5);
const paintSites=[site('paint',0,3,1,3),site('paint',5,0,2,3),site('paint',7,6,0,4)];
const shopSites=[site('tuning',2,7,0,4),site('tuning',6,3,3,3)];
const chopSite=site('chop',0,6,1,4);
const bankSite=site('bank',4,3,2,3);
const hospSite=site('hosp',4,4,0,3);
const stationSite=site('station',2,2,2,3);
const evidenceSite=site('evidence',2,2,1,3);
const PROPS=[['Bar do Cais',0,1,6000],['Peixaria Maré',2,5,5000],['Discoteca Néon',3,1,18000],['Casino da Esquina',5,4,25000],['Lavandaria Bolha',4,6,8000],['Bomba de Gasolina',6,2,12000],['Mercearia Avenida',7,7,7000],['Armazém Velho',1,0,10000]];
const props=PROPS.map(([name,bx,by,price],i)=>site('prop',bx,by,2,4,{name,price,income:Math.round(price/120/10)*10,owned:false,id:i}));
const HOSP={x:hospSite.x,y:hospSite.y},STATION={x:stationSite.x,y:stationSite.y};

// rampas
{const used=new Set();let tries=0;
 while(ramps.length<10&&tries<500){tries++;const hz=rnd()<.5,road=Math.floor(rnd()*(NB+1))*BS,seg=Math.floor(rnd()*NB),key=hz+','+road+','+seg;if(used.has(key))continue;used.add(key);
  const along=(seg*BS+2+3+Math.floor(rnd()*3)+.5)*T,dir=hz?(rnd()<.5?0:2):(rnd()<.5?1:3),w=(road+1)*T;
  ramps.push({id:ramps.length,x:hz?along:w,y:hz?w:along,dir,hz})}}
// pacotes escondidos, frenesis e itens
function freeSpot(ok,minSep){for(let i=0;i<4000;i++){const tx=Math.floor(rnd()*N),ty=Math.floor(rnd()*N);if(!ok(tile(tx,ty),tx,ty))continue;
  const x=(tx+.2+rnd()*.6)*T,y=(ty+.2+rnd()*.6)*T;let bad=false;for(const s of sites)if(hyp(s.x-x,s.y-y)<minSep){bad=true;break}
  if(!bad)for(const p of pkgs)if(hyp(p.x-x,p.y-y)<minSep){bad=true;break}if(!bad)return {x,y}}return {x:HOSP.x,y:HOSP.y}}
const nearBld=(tx,ty)=>tile(tx+1,ty)===BLD||tile(tx-1,ty)===BLD||tile(tx,ty+1)===BLD||tile(tx,ty-1)===BLD;
for(let i=0;i<50;i++){const p=freeSpot((t,tx,ty)=>(t===LOT||t===GRASS||(t===WALK&&nearBld(tx,ty)))&&!(BASE&&tx*T>=BASE.x&&tx*T<BASE.x+BASE.w&&ty*T>=BASE.y&&ty*T<BASE.y+BASE.h),90);pkgs.push({id:i,x:p.x,y:p.y,got:false})}
for(let i=0;i<6;i++){const p=freeSpot(t=>t===GRASS||t===LOT,120);frenzies.push({id:i,x:p.x,y:p.y,done:false})}
{const types=['pistol','smg','shot','health','cash','armor','gren','molo','flame','cash','health','smg','shot','armor','rocket','pistol','cash','gren','health','molo','pistol','smg'];
 for(let i=0;i<types.length;i++){const p=freeSpot(t=>t===WALK||t===LOT,60);pickups.push({x:p.x,y:p.y,type:types[i],on:true,t:0})}}

// minimapa
const mm=document.createElement('canvas');mm.width=N;mm.height=N;
{const g=mm.getContext('2d');const C=['#555a62','#2b2d31','#c9c3b4','#3f6b34','#2b2d31','#1f4f7a','#6b5a44','#4a3f36'];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){g.fillStyle=C[grid[y*N+x]];g.fillRect(x,y,1,1)}
 for(const b of buildings){g.fillStyle=b.c;g.globalAlpha=.55;g.fillRect(b.x/T,b.y/T,b.w/T,b.h/T);g.globalAlpha=1}}
