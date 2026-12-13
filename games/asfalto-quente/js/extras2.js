// ===== lote 3: mundo novo, sistemas e veículos =====
let rs3=424242;const rnd3=()=>{rs3=(Math.imul(rs3,1664525)+1013904223)>>>0;return rs3/4294967296};
const skills={drift:false,jturn:false,abs:false};
let zmode=false;
const MMC=['#555a62','#2b2d31','#c9c3b4','#3f6b34','#2b2d31','#1f4f7a','#6b5a44','#4a3f36'];
function mmPaint(x0,y0,w,h){const g=mm.getContext('2d');for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){g.fillStyle=MMC[grid[y*N+x]];g.fillRect(x,y,1,1)}
  for(const b of buildings){if(b.x/T+b.w/T<x0||b.x/T>x0+w||b.y/T+b.h/T<y0||b.y/T>y0+h)continue;g.fillStyle=b.c;g.globalAlpha=.55;g.fillRect(b.x/T,b.y/T,b.w/T,b.h/T);g.globalAlpha=1}}
function walkNear(x,y){const tx0=Math.floor(x/T),ty0=Math.floor(y/T);for(let r=0;r<10;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;if(tile(tx0+dx,ty0+dy)===WALK)return {x:(tx0+dx+.5)*T,y:(ty0+dy+.5)*T}}return {x:HOSP.x,y:HOSP.y}}
function clearBlock(bx,by,t){const x0=bx*BS+3,y0=by*BS+3,X0=x0*T,Y0=y0*T,X1=(x0+6)*T,Y1=(y0+6)*T,inR=(x,y)=>x>=X0&&x<X1&&y>=Y0&&y<Y1;
  for(let i=buildings.length-1;i>=0;i--){const b=buildings[i];if(inR(b.x+1,b.y+1))buildings.splice(i,1)}
  for(let i=trees.length-1;i>=0;i--)if(inR(trees[i].x,trees[i].y))trees.splice(i,1);
  fillT(x0,y0,6,6,t);return {x0,y0,inR}}
function relocInside(inR){for(const arr of [pkgs,frenzies,pickups])for(const k of arr)if(inR(k.x,k.y)&&tileAt(k.x,k.y)===BLD){const p=walkNear(k.x,k.y);k.x=p.x+R(-12,12);k.y=p.y+R(-12,12)}}
const blockBld=(bx,by)=>buildings.filter(b=>b.x>=(bx*BS+3)*T&&b.x<(bx*BS+9)*T&&b.y>=(by*BS+3)*T&&b.y<(by*BS+9)*T);

// ---------- 4. estádio ----------
const STAD={bx:3,by:5};
{const r=clearBlock(STAD.bx,STAD.by,LOT);const b=addBuilding(r.x0+1,r.y0+1,4,4,{ht:.22,c:'#c9c4b6',special:'stadium'});b.det=[];STAD.b=b;STAD.x=(r.x0+3)*T;STAD.y=(r.y0+3)*T;
  relocInside((x,y)=>x>=b.x-8&&x<b.x+b.w+8&&y>=b.y-8&&y<b.y+b.h+8);for(const k of [pkgs,frenzies,pickups].flat())if(k.x>=b.x-8&&k.x<b.x+b.w+8&&k.y>=b.y-8&&k.y<b.y+b.h+8){k.x=b.x-24;k.y=b.y+R(20,b.h-20)}mmPaint(r.x0,r.y0,6,6)}
const cambistaSite=site('cambista',STAD.bx,STAD.by,0,3);
const matchDay=()=>gameDay()%3===2&&(clock%1440)/60>=17&&(clock%1440)/60<23;
let tickets=0,matchCrowdT=0;

// ---------- 1. bairro em obras ----------
const constr={bx:-1,by:-1,blds:[]};
for(const [bx,by] of [[1,7],[0,7],[2,4],[6,4],[7,7],[1,3],[6,7]]){if(SPECIAL[bx+','+by]||(bx===STAD.bx&&by===STAD.by))continue;const bl=blockBld(bx,by).filter(b=>b.style!=='gable'&&!b.special);if(bl.length>=2){constr.bx=bx;constr.by=by;constr.blds=bl;break}}
for(const b of constr.blds){b.constr=true;b.ht=Math.min(b.ht,.16+rnd3()*.08);b.c='#b8b1a2';b.top=shade(b.c,-.28);b.side=shade(b.c,-.45);b.edge='#e0a81e';b.light=shade(b.c,.15);b.dark=shade(b.c,-.12)}
buildings.sort((a,b)=>a.ht-b.ht);
const ladders=[];
if(constr.bx>=0)for(const side of [0,2,1,3])for(let off=2;off<=5&&ladders.length<3;off++){const p=ring(constr.bx,constr.by,side,off),dx=side===3?1:side===1?-1:0,dy=side===0?1:side===2?-1:0;
  const b=constr.blds.find(b=>p.x+dx*T>=b.x&&p.x+dx*T<b.x+b.w&&p.y+dy*T>=b.y&&p.y+dy*T<b.y+b.h);if(!b||ladders.some(l=>l.b===b)||sites.some(s=>hyp(s.x-p.x,s.y-p.y)<50))continue;
  const s={type:'escada',x:p.x,y:p.y,bx:constr.bx,by:constr.by,b,dx,dy};sites.push(s);ladders.push(s);off=9}
const roofLoot=constr.blds.map((b,i)=>({x:b.x+b.w*(.3+rnd3()*.4),y:b.y+b.h*(.3+rnd3()*.4),b,got:false,amt:[400,600,800,1000,1200][i%5]}));
function roofPt(b,x,y){const k=1+b.ht;return {x:cam.x+(x-cam.x)*k,y:cam.y+(y-cam.y)*k}}
function climbRoof(b,s){P.roof=b;P.x=clamp(s.x+s.dx*T*1.05,b.x+10,b.x+b.w-10);P.y=clamp(s.y+s.dy*T*1.05,b.y+10,b.y+b.h-10);P.roofLadder=s;tone(500,.1,.08,'triangle');note('Estás no telhado. Salta entre prédios; E perto da escada para descer.','#cfe08a')}
function leaveRoof(x,y){P.roof=null;P.x=x;P.y=y;const [px,py]=resolveCircle(P.x,P.y,7);P.x+=px;P.y+=py}
function roofStep(dt){const b=P.roof;if(!b)return;
  for(const l of roofLoot)if(!l.got&&l.b===b&&hyp(l.x-P.x,l.y-P.y)<22){l.got=true;P.money+=l.amt;floatText(P.x,P.y,'Achado no telhado +'+fmt(l.amt),'#ffd66a');tone(1200,.1,.1,'triangle')}
  if(P.x>=b.x+4&&P.x<=b.x+b.w-4&&P.y>=b.y+4&&P.y<=b.y+b.h-4)return;
  const ax=P.vx>0?1:P.vx<0?-1:0,ay=P.vy>0?1:P.vy<0?-1:0;
  for(const o of buildings){if(o===b||!(o.constr||o===roofTarget()))continue;for(let k=8;k<=T*1.6;k+=8){const x=P.x+ax*k,y=P.y+ay*k;if(x>o.x+6&&x<o.x+o.w-6&&y>o.y+6&&y<o.y+o.h-6){P.roof=o;P.x=x;P.y=y;P.jumpT=.35;noise(.15,.25,700);stats.roofJumps=(stats.roofJumps||0)+1;floatText(P.x,P.y,'SALTO!','#7fd3ff');return}}}
  P.x=clamp(P.x,b.x+4,b.x+b.w-4);P.y=clamp(P.y,b.y+4,b.y+b.h-4);
  if(Math.hypot(P.vx,P.vy)>100){P.edgeT=(P.edgeT||0)+dt;if(P.edgeT>.5){P.edgeT=0;const nx=P.x+ax*30,ny=P.y+ay*30;leaveRoof(nx,ny);hurtPlayer(22);note('Caíste do telhado!','#ff9a7a')}}else P.edgeT=0}
const roofTarget=()=>M&&M.roofB||null;

// ---------- 2. esgotos ----------
const sewers=[[1,1,1,2],[3,0,2,2],[5,2,1,2],[7,2,3,2],[1,4,1,6],[3,7,0,6],[5,5,3,6],[7,6,1,6]].map(([bx,by,s,o],i)=>site('bueiro',bx,by,s,o,{name:['Doca','Armazéns','Pinhal','Serra','Lota','Feira','Avenida','Quinta'][i]}));
function openSewer(s){dialog('home',['Levantas a tampa. Cheira mal, mas a polícia não te segue aqui em baixo.'],sewers.filter(x=>x!==s).map(x=>({t:'Sair na tampa '+x.name+' ('+zoneName(x.x,x.y)+')',fn:()=>{P.x=x.x;P.y=x.y;clock+=20;const st=stars();
  if(st>0){heat=st>=5?Math.min(heat,300):0;lastSeen=now-30;note(st>=5?'Os esgotos despistaram parte da perseguição':'Despistaste a polícia pelos esgotos!','#7ee36a')}stats.sewers=(stats.sewers||0)+1;noise(.5,.3,300)}})).concat([{t:'Ficar à superfície'}]),null,'Esgotos')}

// ---------- 3. feira popular ----------
const fair={bx:-1,by:-1};
for(let by=0;by<NB&&fair.bx<0;by++)for(let bx=0;bx<NB;bx++){if(SPECIAL[bx+','+by])continue;const x0=bx*BS+3,y0=by*BS+3;let ok=true;for(let j=0;j<6&&ok;j++)for(let i=0;i<6;i++)if(tile(x0+i,y0+j)!==GRASS){ok=false;break}if(ok){fair.bx=bx;fair.by=by;break}}
if(fair.bx<0){fair.bx=2;fair.by=0;const r=clearBlock(2,0,GRASS);relocInside(r.inR);mmPaint(r.x0,r.y0,6,6)}
{const x0=fair.bx*BS+3,y0=fair.by*BS+3;for(let i=trees.length-1;i>=0;i--){const t=trees[i];if(t.x>=x0*T&&t.x<(x0+6)*T&&t.y>=y0*T&&t.y<(y0+6)*T)trees.splice(i,1)}
  fair.arena={x:(x0+.3)*T,y:(y0+.3)*T,w:3.4*T,h:3.4*T};fair.car={x:(x0+4.7)*T,y:(y0+1.4)*T};fair.wheel={x:(x0+4.7)*T,y:(y0+4.5)*T};
  fair.sites=[{type:'carrossel',x:fair.car.x,y:fair.car.y+56,bx:fair.bx,by:fair.by},{type:'tiro',x:(x0+2)*T,y:(y0+5.2)*T,bx:fair.bx,by:fair.by},{type:'choque',x:(x0+3.9)*T,y:(y0+2)*T,bx:fair.bx,by:fair.by}];sites.push(...fair.sites)}
const carrinhos=[];
function fairArenaClamp(c){const a=fair.arena;if(c.x<a.x+12){c.x=a.x+12;c.vx=Math.abs(c.vx)*.6}if(c.x>a.x+a.w-12){c.x=a.x+a.w-12;c.vx=-Math.abs(c.vx)*.6}if(c.y<a.y+12){c.y=a.y+12;c.vy=Math.abs(c.vy)*.6}if(c.y>a.y+a.h-12){c.y=a.y+a.h-12;c.vy=-Math.abs(c.vy)*.6}}
function bumperAI(c,dt){const tg=P.car&&P.car.type==='carrinho'?P.car:carrinhos.find(o=>o!==c)||P;steerTo(c,tg.x+Math.sin(now+c.x)*30,tg.y,.8);c.hand=false}
function rideCarousel(){if(P.money<20)return note('Custa $20');P.money-=20;dialog('home',['Dás três voltas no carrossel ao som de um realejo desafinado.','Ficas tonto, mas bem-disposto.'],null,()=>{P.hp=Math.min(P.maxhp,P.hp+30);clock+=15;note('+30 de saúde','#7ee36a')},'Carrossel')}

// ---------- 5. marés ----------
const tideLvl=()=>.5+.5*Math.sin(clock/720*TAU);
const SANDS=[[84,85,52,60],[96,97,30,40]];
function sandAt(tx,ty){if(tideLvl()>.3)return false;for(const [a,b,c,d] of SANDS)if(tx>=a&&tx<=b&&ty>=c&&ty<=d)return true;return false}
const _sinkCheck=sinkCheck;sinkCheck=function(c){if(sandAt(Math.floor(c.x/T),Math.floor(c.y/T)))return false;return _sinkCheck(c)};
let lowTideSaid=false;
function updateTide(){const low=tideLvl()<=.3;if(low&&!lowTideSaid){lowTideSaid=true;if(hyp(P.x-CITYW,0)<1600)note('Maré vazia: há bancos de areia no rio','#e8d9a8')}if(!low)lowTideSaid=false;
  if(!low&&!P.car&&!P.roof&&tileAt(P.x,P.y)===WATER&&!P.onTrain){const s=nearestLand(P.x,P.y);P.x=s.x;P.y=s.y;note('A maré subiu! Nadaste até à margem','#9cc4ff')}}

// ---------- 6. incêndios de verão ----------
let wild=null,wildT=90;
function startWildfire(){for(let k=0;k<600;k++){const tx=RI(0,CITYN-1),ty=RI(0,CITYN-1);if(tile(tx,ty)!==GRASS)continue;const x=(tx+.5)*T,y=(ty+.5)*T,d=hyp(x-P.x,y-P.y);if(d<500||d>(k<300?1600:3000))continue;
  wild={tiles:new Set([tx+','+ty]),front:[[tx,ty]],t:45,spreadT:2,helped:false,x,y,fires:[]};addWildFire(tx,ty);note('Incêndio no parque! Os bombeiros pagam a quem ajudar','#ff9a5a');logEvent('Incêndio florestal num parque da cidade');return}}
function addWildFire(tx,ty){const f={x:(tx+.5)*T,y:(ty+.5)*T,r:44,t:30,by:false,wild:true};fires.push(f);wild.fires.push(f);decal({type:'scorch',x:f.x,y:f.y,r:30})}
function updateWildfire(dt){
  if(!wild){if(season()===1&&!isNight()&&!zmode&&!survival&&!mp.on){wildT-=dt;if(wildT<=0){wildT=R(150,260);startWildfire()}}return}
  wild.t-=dt;wild.spreadT-=dt;
  if(wild.spreadT<=0&&wild.t>0&&wild.tiles.size<18){wild.spreadT=2.2;const [tx,ty]=pick(wild.front);for(const d of [0,1,2,3]){const nx=tx+DX[d],ny=ty+DY[d];if(tile(nx,ny)===GRASS&&!wild.tiles.has(nx+','+ny)&&Math.random()<.6){wild.tiles.add(nx+','+ny);wild.front.push([nx,ny]);addWildFire(nx,ny)}}}
  if(P.car&&P.car.type==='bombeiros'&&hyp(P.x-wild.x,P.y-wild.y)<900)wild.helped=true;
  const alive=wild.fires.filter(f=>fires.includes(f)&&f.t>0);
  if(!alive.length){if(wild.helped){const v=600+wild.tiles.size*100;P.money+=v;msg('INCÊNDIO APAGADO  +'+fmt(v),2.4,'#7ee36a');stats.wildfires=(stats.wildfires||0)+1;gainXP(80)}wild=null}}

// ---------- 7. mercado de rua ----------
const stalls=[1,2,3,4,5,6].map(k=>{const p=ring(6,6,0,k);return {x:p.x,y:p.y-T*.25,broken:false,fruit:k%3,day:-1}});
const marketOpen=()=>{const h=(clock%1440)/60;return h>=6&&h<12};
function updateMarket(){if(!marketOpen())return;const d=gameDay();for(const s of stalls){if(s.day!==d){s.day=d;s.broken=false}if(s.broken)continue;
  for(const c of cars){if(c.dead||c.boat||Math.abs(c.fs)<70||hyp(c.x-s.x,c.y-s.y)>24)continue;s.broken=true;for(let i=0;i<14;i++)part(s.x,s.y,R(-140,140),R(-140,140),R(.3,.7),R(2,4),['#e2412f','#f2c230','#3aa35a'][s.fruit],'spark');noise(.3,.4*vol(s.x,s.y),1400);c.fs*=.8;
    if(c.driver==='player'){score(15,s.x,s.y,'Banca');stats.stalls=(stats.stalls||0)+1;if(!peds.some(p=>p.vendor&&!p.dead)){const v=makePed(s.x,s.y-24,'civ');v.vendor=true;v.melee=true;v.hostile=true;v.msp=150;v.mdmg=6;v.hp=70;v.color='#e9e4d6';v.keep=true;peds.push(v);note('O vendedor ficou furioso!','#ff9a7a')}}break}}}
function buyFruit(s){if(P.money<20)return note('A fruta custa $20');P.money-=20;P.hp=Math.min(P.maxhp,P.hp+15);note('Fruta fresca: +15 de saúde','#7ee36a');tone(700,.08,.08,'triangle')}

// ---------- 8. funicular e Bairro Alto ----------
const FUNI={x:69.5*T,y0:2.6*T,y1:18.4*T};
const funiSites=[{type:'funi',x:FUNI.x-T*.9,y:FUNI.y0+20,name:'Alto',bx:6,by:0},{type:'funi',x:FUNI.x-T*.9,y:FUNI.y1+T*.7,name:'Baixa',bx:6,by:1}];sites.push(...funiSites);
let funi=null;
function ensureFuni(){if(funi&&!funi.dead&&cars.includes(funi))return;funi=makeCar('funicular',FUNI.x,FUNI.y1,-Math.PI/2);funi.keep=true;funi.track={x:FUNI.x,y0:FUNI.y0,y1:FUNI.y1,dir:-1,wait:4};funi.fs=0;cars.push(funi)}
function trackStep(c,dt){const tr=c.track;let v=c.fs||0;c.hp=c.maxhp;c.burning=0;
  if(c.driver==='player'){v+=c.thr*90*dt;if(!c.thr)v-=Math.sign(v)*Math.min(Math.abs(v),70*dt);if(c.hand)v-=Math.sign(v)*Math.min(Math.abs(v),160*dt);v=clamp(v,-110,110)}
  else if(tr.wait>0){tr.wait-=dt;v=0}else v=-tr.dir*95;
  c.y-=v*dt;c.x=tr.x;c.a=-Math.PI/2;
  if(c.y<tr.y0){c.y=tr.y0;v=0;tr.dir=1;tr.wait=5}if(c.y>tr.y1){c.y=tr.y1;v=0;tr.dir=-1;tr.wait=5}
  c.fs=v;c.vx=0;c.vy=-v;c.cool-=dt}
const inAlto=(x,y)=>y<20*T&&x>50*T&&x<80*T;
function slopeAcc(c){if(!inAlto(c.x,c.y)||c.boat||c.plane)return 1;const up=-Math.sin(c.a);return up>0?1-.35*up*(c.bike?1.4:1):1}
function slopeGrav(c){if(!inAlto(c.x,c.y)||c.boat||c.plane||c.dead)return 0;return 150*Math.sin(c.a)}

// ---------- 30. polícia de mota e bicicleta / 36. bicicletas e skates ----------
const _population=population;population=function(dt){const pt=popT;_population(dt);if(pt-dt>0||zmode)return;
  const st=stars();if(st>=2&&!mp.vs&&cars.filter(c=>c.role==='police'&&c.type==='mota').length<Math.min(3,st-1)){const s=laneSpawn(650,1100,true);if(s){const c=spawnCar(s,'mota','police','#21407f');c.crew=1;c.ai.cruise=300;c.copBike=true}}
  if(st>=1&&!mp.vs&&!isNight()&&district(P.x,P.y)===1&&!cars.some(c=>c.role==='police'&&c.type==='bicicleta')&&Math.random()<.3){const s=laneSpawn(500,900,true);if(s){const c=spawnCar(s,'bicicleta','police','#21407f');c.crew=1;c.ai.cruise=210}}
  if(cars.filter(c=>c.bike&&!c.driver&&!c.dead).length<3&&Math.random()<.25){const p=randWalk(400,900);if(p&&!onScreen(p.x,p.y,40)){const c=makeCar(Math.random()<.6?'bicicleta':'skate',p.x,p.y,R(0,TAU));cars.push(c)}}
  if(matchDay()&&!zmode)stadiumCrowd();
  if(bounty>0&&st===0&&!M&&!survival&&!mp.on){hunterT-=.35;if(hunterT<=0){hunterT=R(90,150);const s=laneSpawn(700,1100,true);if(s){const c=spawnCar(s,'pickup','hunter','#5a4a2a');c.crew=2;c.ai.cruise=270;c.label='Caçadores de prémios';note('Caçadores de prémios atrás de ti! (prémio '+fmt(bounty)+')','#ffb02e')}}}
  if(halloween()&&!survival&&!mp.on)spawnZombies(6);
  ensureFuni();
  if(endingHeli()&&!cars.some(c=>c.heli&&!c.dead)&&hyp(P.x-homeHeli.x,P.y-homeHeli.y)<2200&&!onScreen(homeHeli.x,homeHeli.y,60)){const h=makeCar('helic',homeHeli.x,homeHeli.y,-Math.PI/2,'#1f2f5a');h.keep=true;cars.push(h)}
  if(!cars.some(c=>c.amph&&!c.dead)&&hyp(P.x-amphSpot.x,P.y-amphSpot.y)<2200&&!onScreen(amphSpot.x,amphSpot.y,60)){const a=makeCar('anfibio',amphSpot.x,amphSpot.y,Math.PI);a.keep=true;cars.push(a)}
  for(const b of barns)if(!b.done&&!b.spawned&&hyp(P.x-b.x,P.y-b.y)<1400){b.spawned=true;const c=makeCar('classico',b.x+30,b.y+34,0,b.col);c.wreck=true;c.barn=b;c.keep=true;c.hp=c.maxhp*.4;cars.push(c)}
};
const amphSpot={x:(CITYN-.6)*T,y:31.5*T};
const homeHeli={x:(5*BS+3+3.5)*T,y:(6*BS+3+1.2)*T};
const endingHeli=()=>!!ending;

// ---------- 31. mandados e caçadores ----------
let bounty=0,hunterT=60,peakStars=0;
function updateWarrant(){const st=stars();if(st>peakStars)peakStars=st;if(st===0&&peakStars>0){if(peakStars>=4&&!survival&&!mp.on&&!zmode){const v=peakStars*800;bounty+=v;note('Mandado de captura! Prémio pela tua cabeça: '+fmt(bounty),'#ffb02e');logEvent('Emitido mandado de captura com prémio de '+fmt(bounty))}peakStars=0}}

// ---------- 33. armadilhas ----------
const traps={oil:2,smoke:1,cones:2};const oils=[],smokes=[],cones=[];
function dropTrap(){if(state!=='play'||P.dead||P.busted)return;const o=me();
  if(P.car){const c=P.car,bx=c.x-Math.cos(c.a)*(c.l/2+16),by=c.y-Math.sin(c.a)*(c.l/2+16);
    if(traps.oil>0){traps.oil--;oils.push({x:bx,y:by,t:25});note('Óleo derramado ('+traps.oil+' restantes)','#cfe08a');noise(.4,.2,500);return}
    if(traps.cones>0){traps.cones--;for(let i=-1;i<=1;i++)cones.push({x:bx-Math.sin(c.a)*i*18,y:by+Math.cos(c.a)*i*18,t:40});note('Cones largados ('+traps.cones+')','#cfe08a');return}}
  else{if(traps.smoke>0){traps.smoke--;smokes.push({x:o.x,y:o.y,r:110,t:12});noise(1,.3,900);note('Granada de fumo! A polícia perde-te de vista','#cfe08a');return}
    if(traps.cones>0){traps.cones--;for(let i=-1;i<=1;i++)cones.push({x:o.x+Math.cos(P.a)*24-Math.sin(P.a)*i*18,y:o.y+Math.sin(P.a)*24+Math.cos(P.a)*i*18,t:40});note('Cones postos ('+traps.cones+')','#cfe08a');return}}
  note('Sem armadilhas. Compra óleo, fumo e cones no armeiro','#ff9a7a')}
function updateTraps(dt){
  for(let i=oils.length-1;i>=0;i--){const o=oils[i];o.t-=dt;if(o.t<=0){oils.splice(i,1);continue}for(const c of cars)if(!c.boat&&c.air<=0&&hyp(c.x-o.x,c.y-o.y)<30&&Math.abs(c.fs)>60&&!(c.slip>0)){c.slip=1.2;if(c.role==='police')stats.oilSpins=(stats.oilSpins||0)+1}}
  for(let i=smokes.length-1;i>=0;i--){const s=smokes[i];s.t-=dt;if(s.t<=0){smokes.splice(i,1);continue}if(Math.random()<.7)part(s.x+R(-s.r,s.r)*.7,s.y+R(-s.r,s.r)*.7,R(-15,15),R(-15,15),R(1.5,2.5),R(18,30),'rgba(200,200,200,.55)','smoke')}
  for(let i=cones.length-1;i>=0;i--){const k=cones[i];k.t-=dt;if(k.t<=0){cones.splice(i,1);continue}for(const c of cars)if(!c.boat&&c.air<=0&&hyp(c.x-k.x,c.y-k.y)<16){c.vx*=.6;c.vy*=.6;if(c.driver==='npc'&&c.ai)c.ai.wait=1.2;cones.splice(i,1);noise(.1,.2*vol(k.x,k.y),2000);break}}}
const inSmoke=()=>{const o=me();return smokes.some(s=>hyp(s.x-o.x,s.y-o.y)<s.r)};
const _policeLogic=policeLogic;policeLogic=function(dt){const ls=lastSeen;_policeLogic(dt);if(inSmoke()||P.roof&&stars()<=3)lastSeen=Math.min(lastSeen,ls)};

// ---------- 29. disfarces ----------
const OUTFITS=[['Fato de treino','#3a6ea5'],['Casaco de cabedal','#2d2d2d'],['Camisa havaiana','#e07a5f'],['Fato de macaco','#d9a441'],['Smoking','#151515']];
function openClothes(){const st=stars();dialog('shop',['Loja de Roupa da Dona Celeste. Muda de visual e ninguém te reconhece.',st>0?(st<=3?'Com '+st+' estrela'+(st>1?'s':'')+', uma muda de roupa despista a polícia.':'Com tanta polícia atrás de ti, roupa nova já não chega.'):'Também temos smoking, para festas finas.'],
  OUTFITS.map(([n,c],i)=>{const p=Math.round((i===4?800:300)*talentPrice());return {t:n+' · '+fmt(p),dis:P.money<p,fn:()=>{P.money-=p;P.outfit=c;P.disguise=i===4?'smoking':'roupa';if(st>0&&st<=3){heat=0;lastSeen=now-30;msg('DISFARÇADO!',1.8,'#7ee36a')}else note('Roupa nova: '+n,'#7ee36a');stats.outfits=(stats.outfits||0)+1}}}).concat([{t:'Sair'}]),null,'Loja de Roupa')}
const _shoot=shoot;shoot=function(){if(P.disguise==='smoking'&&M&&M.party)M.shotInParty=true;_shoot()};

// ---------- 35. corrupção ----------
function nearCop(r){for(const c of cars)if((c.role==='police')&&c.driver&&!c.dead&&Math.abs(c.fs)<60&&hyp(c.x-P.x,c.y-P.y)<r)return c;for(const p of peds)if(p.role==='cop'&&!p.dead&&!p.stun&&hyp(p.x-P.x,p.y-P.y)<r)return p;return null}
function bribeCop(){const st=stars(),law=election==='clara',cost=Math.round(st*400*(law?2:1)*talentPrice());
  dialog('cop',['Hum. Isto pode resolver-se de outra maneira...','São '+fmt(cost)+'.'+(law?' Com a nova lei da Dra. Clara Lei, é arriscado.':'')],[{t:'Pagar '+fmt(cost),dis:P.money<cost,fn:()=>{P.money-=cost;if(law&&Math.random()<.4){addHeat(150);note('O agente era honesto! Mais uma estrela.','#ff6a4a');return}heat=0;lastSeen=now-30;P.arrest=0;stats.bribes=(stats.bribes||0)+1;note('Suborno aceite. Nunca te vi.','#7ee36a')}},{t:'Esquece'}],null,'Agente da PSP')}
function copRide(){const dests=[['Esconderijo',homeSite],['Hospital',HOSP],['Ponte da Ilha',{x:(CITYN-1)*T,y:(BRIDGE_ROW+1)*T}],['Estádio',cambistaSite]];const cost=Math.round(150*talentPrice());
  dialog('cop',['Uma boleia? Fica-te por '+fmt(cost)+' e não fazes perguntas.'],dests.map(([n,p])=>({t:n,dis:P.money<cost,fn:()=>{P.money-=cost;const w=walkNear(p.x,p.y+30);P.x=w.x;P.y=w.y;clock+=25;note('O agente deixou-te: '+n,'#7ee36a');stats.rides=(stats.rides||0)+1}})).concat([{t:'Não, obrigado'}]),null,'Boleia da patrulha')}

// ---------- 37. carro anfíbio / 38. helicóptero ----------
const _planeStep=planeStep;planeStep=function(c,dt){if(!c.heli)return _planeStep(c,dt);
  const ctrl=c.driver==='player'||c.driver==='p2';
  let up=false;if(ctrl&&!c.dead){const want=c.hand?0:1;up=want>c.alt;c.alt=clamp(c.alt+(up?.5:-.6)*dt,0,1)}else c.alt=Math.max(0,c.alt-dt*.5);
  if(c.alt<=0.01&&!up){c.alt=0;c.fs*=.9;c.vx=c.vy=0;if(c.burning>0&&!c.dead){}return true}
  if(ctrl){c.fs=clamp(c.fs+(c.thr*260-c.fs*.8)*dt,-200,560);c.a+=c.steer*2.2*dt}else c.fs*=.98;
  c.vx=Math.cos(c.a)*c.fs;c.vy=Math.sin(c.a)*c.fs;c.x+=c.vx*dt;c.y+=c.vy*dt;c.x=clamp(c.x,40,WORLD-40);c.y=clamp(c.y,40,WORLD-40);c.cool-=dt;c.rot=(c.rot||0)+dt*30;
  if(c.burning>0||c.dead){c.alt-=dt*.4;if(c.alt<=0){c.byPlayer=c.byPlayer||c.driver==='player';explodeCar(c)}}
  return true};

// ---------- 39. o Projecto / 40. clássicos ----------
const oficinaSite=site('oficina2',1,5,3,3);
const PROJ=[['chassi','Chassi tubular',2000],['motor','Motor V8',3000],['rodas','Rodas e travões',1500],['carro','Carroçaria',2000],['pint','Pintura vermelha',500]];
const proj={};
function projDone(){return PROJ.every(p=>proj[p[0]])}
function spawnProject(){const c=makeCar('projecto',oficinaSite.x+T*.9,oficinaSite.y,0,proj.pint?'#e8262b':'#8a8f96');if(!projDone()){c.max*=.75;c.acc*=.8}c.keep=true;cars.push(c);note(projDone()?'O Projecto está pronto. É teu!':'Versão de testes do Projecto (faltam peças)','#ffd66a')}
const barns=[];{const cand=[];for(let ty=3;ty<CITYN-3;ty++)for(let tx=3;tx<CITYN-3;tx++){const t=tile(tx,ty);if(t!==GRASS||districtOfB(Math.floor(tx/BS))===1)continue;if(tile(tx+1,ty)!==GRASS||tile(tx,ty+1)!==GRASS)continue;cand.push([tx,ty])}
  for(let k=0;k<400&&barns.length<5;k++){if(!cand.length)break;const [tx,ty]=cand[Math.floor(rnd3()*cand.length)],x=(tx+.5)*T,y=(ty+.5)*T;if(barns.some(b=>hyp(b.x-x,b.y-y)<1200)||sites.some(s=>hyp(s.x-x,s.y-y)<120))continue;if(fair.bx===Math.floor(tx/BS)&&fair.by===Math.floor(ty/BS))continue;
    const b={type:'celeiro',x,y,bx:0,by:0,id:barns.length,done:false,spawned:false,col:CT.classico.cols[barns.length%4]};barns.push(b);sites.push(b)}}
let classicsDone=0;
function restoreClassic(c){if(P.money<1500){note('O Mestre Zeca cobra $1 500 pelo restauro','#ff9a7a');return false}P.money-=1500;const b=c.barn;if(b)b.done=true;classicsDone++;c.towedBy=null;c.gone=true;
  const n=makeCar('classico',oficinaSite.x+T*.9,oficinaSite.y+40,0,b?b.col:'#7a1f1f');n.keep=true;cars.push(n);collection.add('classico');msg('CLÁSSICO RESTAURADO ('+classicsDone+'/5)',2.4,'#ffd66a');jingle();autoSave();return true}
const _updateTow=updateTow;updateTow=function(){const c=P.car;if(c&&c.tow&&c.tow.type==='classico'&&hyp(c.x-oficinaSite.x,c.y-oficinaSite.y)<130&&Math.abs(c.fs)<90){const t=c.tow;if(restoreClassic(t))c.tow=null;return}
  if(c&&c.tow&&M&&M.towJob&&hyp(c.x-depotSite.x,c.y-depotSite.y)<120&&Math.abs(c.fs)<90&&M.towJob.includes(c.tow)){M.towed=(M.towed||0)+1;P.money+=300;floatText(c.x,c.y,'Rebocado +$300','#ffd66a');c.tow.towedBy=null;c.tow.gone=true;c.tow=null;return}
  _updateTow()};
function openOficina(){
  const ch=PROJ.filter(p=>!proj[p[0]]).map(([k,n,v])=>{const c=Math.round(v*talentPrice());return {t:'Comprar '+n+' · '+fmt(c),dis:P.money<c||(k!=='chassi'&&!proj.chassi),fn:()=>{P.money-=c;proj[k]=true;tone(700,.1,.1,'triangle');note(n+' montado','#ffd66a');if(projDone()){msg('O PROJECTO ESTÁ PRONTO!',2.4,'#e8262b');jingle()}autoSave();setTimeout(openOficina,40)}}});
  if(proj.chassi&&proj.motor&&proj.rodas)ch.unshift({t:projDone()?'Tirar O Projecto da oficina':'Experimentar a versão de testes',fn:spawnProject});
  ch.push({t:'Sair'});
  dialog('zeca',['Oficina do Mestre Zeca. Aqui construímos carros peça a peça.','O Projecto: '+PROJ.filter(p=>proj[p[0]]).length+'/5 peças. Clássicos restaurados: '+classicsDone+'/5.','Há carros antigos esquecidos em celeiros. Reboca-mos até cá e eu ponho-os a andar.'],ch,null,'Oficina do Mestre Zeca')}

// ---------- 41. comboio controlável e agulha ----------
const STATIONS3=[21,41,71].map((x,i)=>({type:'estacao',x:(x+.5)*T,y:(RAIL_ROW+1.5)*T,bx:0,by:0,name:['Estação Oeste','Estação Central','Estação Leste'][i]}));sites.push(...STATIONS3);
const leverSite={type:'agulha',x:1.5*T,y:(RAIL_ROW-1)*T+10,bx:0,by:0};sites.push(leverSite);
let agulha='linha',trainHint=false;
function trainBoard(){if(!train||P.onTrain||P.dead)return false;const o=me();for(const w of trainWagons())if(Math.abs(o.x-w.x)<w.hw+50&&Math.abs(o.y-w.y)<w.hh+60){
  if(P.car){const c=P.car;c.driver=null;c.thr=0;P.car=null}P.onTrain=true;train.ctrl=true;if(!M||!M.runaway)train.sp=Math.min(train.sp,330);msg('NO COMBOIO!',1.4,'#7fd3ff');note('W acelera, S trava. Pára numa estação e carrega E para sair.','#cfe08a');stats.trainRides=(stats.trainRides||0)+1;return true}return false}
function trainRide(dt){if(!train){P.onTrain=false;return}const ctl=state==='play';P.x=train.x;P.y=TRAIN_Y;P.a=train.dir>0?0:Math.PI;P.walk=0;
  const up=ctl&&(keys.KeyW||keys.ArrowUp||(touch.on&&touch.sy<-.4)),dn=ctl&&(keys.KeyS||keys.ArrowDown||touch.brake||(touch.on&&touch.sy>.4));
  const run=M&&M.runaway;
  if(run){if(dn)train.sp=Math.max(0,train.sp-38*dt);else train.sp=Math.min(460,train.sp+12*dt)}
  else{if(up)train.sp=Math.min(420,train.sp+120*dt);else if(dn)train.sp=Math.max(0,train.sp-220*dt);
    if(train.sp===0&&dn){train.revT=(train.revT||0)+dt;if(train.revT>1){train.revT=0;const len=WAGON.reduce((a,b)=>a+b+6,0);train.x-=train.dir*len;train.dir*=-1;note('Inverteste a marcha','#cfe08a')}}else train.revT=0}
  const lim0=120,lim1=CITYW-120;
  if(!run&&((train.dir>0&&train.x>lim1)||(train.dir<0&&train.x<lim0))){if(train.dir<0&&agulha==='desvio'){const len=WAGON.reduce((a,b)=>a+b+6,0);train.x-=train.dir*len;train.dir*=-1;note('A agulha mandou o comboio para o desvio e de volta','#cfe08a')}else{train.x=clamp(train.x,lim0,lim1);train.sp=0}}
  if(train.sp<15&&!run)for(const s of STATIONS3)if(Math.abs(s.x-train.x)<90&&s!==train.lastSt){train.lastSt=s;const v=RI(3,8)*20;P.money+=v;floatText(P.x,P.y,'Passageiros +'+fmt(v),'#ffd66a');tone(880,.1,.1,'triangle')}}
function leaveTrain(){if(!P.onTrain)return false;if(train&&train.sp>60){note('Abranda primeiro (S)','#ff9a7a');return true}P.onTrain=false;if(train){train.ctrl=false;train.sp=Math.max(train.sp,330)}const w=walkNear(P.x,P.y+T*1.2);P.x=w.x;P.y=w.y;
  const s=STATIONS3.find(s=>Math.abs(s.x-P.x)<160);if(s){P.x=s.x;P.y=s.y}return true}
const _updateTrain=updateTrain;updateTrain=function(dt){if(train&&train.ctrl){const sp=train.sp;_updateTrain(dt);if(train)train.sp=sp;return}_updateTrain(dt)};
function toggleLever(){agulha=agulha==='linha'?'desvio':'linha';tone(300,.15,.12,'square');noise(.2,.3,800);note('Agulha: '+(agulha==='linha'?'linha principal':'desvio do porto'),'#cfe08a')}

// ---------- 45. zombies ----------
const halloween=()=>season()===2&&gameDay()%8===6&&isNight();
let halloweenSaid=-1;
function makeZombie(x,y){const z=makePed(x,y,'zombie');z.hp=45;z.color='#5a7a4a';z.skin='#8fae7a';z.hair='#2a3a22';z.msp=72+Math.random()*30;z.mdmg=9;z.mcd=.8;z.keep=false;return z}
function spawnZombies(n){const have=peds.filter(p=>p.role==='zombie'&&!p.dead).length;let made=0;for(let k=0;k<n*8&&made<n&&have+made<(zmode?40:18);k++){const a=R(0,TAU),d=R(560,1000),x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d;if(!walkable(tileAt(x,y))||onScreen(x,y,30))continue;peds.push(makeZombie(x,y));made++}}
const _killPed=killPed;killPed=function(p,byP){const z=p.role==='zombie'&&!p.dead;_killPed(p,byP);if(z&&byP){stats.zombies=(stats.zombies||0)+1;if(zarc)zarc.kills++}};

// ---------- 48. o gato Pneu ----------
const cat={fed:-1,streak:0,gift:null,x:homeSite.x+T*.9,y:homeSite.y-T*.6};
function catGiftRoll(){const r=Math.random();if(cat.streak>=3&&r<.25)return 'pkg';if(r<.5)return 'cash';if(r<.75)return 'ammo';return 'trap'}
function catMenu(ch){const d=gameDay();
  ch.push({t:cat.fed===d?'O Pneu já comeu hoje':'Dar comida ao Pneu · $20',dis:cat.fed===d||P.money<20,fn:()=>{P.money-=20;cat.streak=cat.fed===d-1?cat.streak+1:1;cat.fed=d;cat.gift=catGiftRoll();note('O Pneu ronrona. Amanhã talvez traga alguma coisa.','#ffd66a');tone(900,.1,.06,'triangle');tone(700,.15,.06,'triangle',.1)}});
  if(cat.gift&&cat.fed<d)ch.push({t:'Ver o que o Pneu trouxe',fn:()=>{const g=cat.gift;cat.gift=null;
    if(g==='cash'){const v=RI(5,20)*20;P.money+=v;note('O Pneu trouxe uma carteira perdida: +'+fmt(v),'#ffd66a')}
    else if(g==='ammo'){P.ammo[1]+=24;note('O Pneu arrastou uma caixa de balas (+24)','#ffd66a')}
    else if(g==='trap'){traps.oil++;traps.cones++;note('O Pneu trouxe uma lata de óleo e um cone','#ffd66a')}
    else{const k=pkgs.find(p=>!p.got);if(k){M?note('O Pneu trouxe um papel com um mapa, mas estás ocupado'):startM({title:'PISTA DO PNEU',text:'O Pneu farejou um pacote escondido',reward:200,tgt:k,time:null,update(){return k.got?'win':null}})}}
    stats.catGifts=(stats.catGifts||0)+1}})}

// ---------- 49. música dinâmica ----------
const _updateRadio=updateRadio;updateRadio=function(dt){const s=STATIONS[radio.st];if(!s||!s.bpm)return _updateRadio(dt);
  if(!s.base)s.base={bpm:s.bpm,root:s.root};const st=stars(),d=district(P.x,P.y);s.bpm=Math.round(s.base.bpm*(1+.12*st));s.root=s.base.root*[1,1.122,.891][d]*(zmode?.84:1);_updateRadio(dt)};

// ---------- 42. conquistas / 43. recordes ----------
const ACH=[['stuntman','Duplo','Faz 10 saltos de carro',()=>stats.jumps>=10],['sewer','Rato de esgoto','Foge pelos esgotos',()=>stats.sewers>=1],['roof','Gato dos telhados','Salta 5 vezes entre telhados',()=>(stats.roofJumps||0)>=5],
  ['fair','Dia de feira','Vence uma prova da feira popular',()=>(stats.fairWins||0)>=1],['fire','Soldado da paz','Apaga um incêndio de verão',()=>(stats.wildfires||0)>=1],['market','Salada de fruta','Destrói 5 bancas do mercado',()=>(stats.stalls||0)>=5],
  ['bribe','Molhar a mão','Suborna a polícia',()=>(stats.bribes||0)>=1],['dress','Mestre do disfarce','Compra 3 roupas',()=>(stats.outfits||0)>=3],['train','Maquinista','Conduz o comboio',()=>(stats.trainRides||0)>=1],
  ['proj','O Projecto','Acaba de montar O Projecto',()=>projDone()],['classic','Arqueólogo do asfalto','Restaura 3 clássicos',()=>classicsDone>=3],['cat','Amigo dos gatos','Recebe 3 prendas do Pneu',()=>(stats.catGifts||0)>=3],
  ['school','Carta de condução','Completa as 3 lições do Mestre de condução',()=>skills.drift&&skills.jturn&&skills.abs],['gold','Ouro olímpico','Ganha uma medalha de ouro num desafio',()=>Object.values(medals).some(m=>m===3)],
  ['zombie','Caçador de mortos-vivos','Abate 50 zombies',()=>(stats.zombies||0)>=50],['heli','Ás dos céus','Pilota o helicóptero',()=>(stats.heliFlights||0)>=1],['sombra','Fim da sombra','Vence o duelo contra o Sombra',()=>!!sombra.beaten],
  ['mom','Filho exemplar','Faz 3 favores à mãe',()=>(momJobs||0)>=3],['photo','Fotojornalista','Vende 3 fotos raras',()=>photosSold.size>=3],['bounty','Procurado','Tem um prémio de $5 000 pela cabeça',()=>bounty>=5000],
  ['vote','Eleições','Decide quem ganha as eleições',()=>!!election],['jump','Voo livre','Salta 120 m com um carro',()=>(records.jump||0)>=120*T/8],['inf','O infiltrado','Desmascara o polícia infiltrado',()=>mole.solved===true],['love','Coração partido','Chega ao fim da história com a Inês',()=>ines.stage>=4]];
const achGot=new Set(store.get('asfalto_ach')||[]);
let achT=1;
function updateAch(dt){achT-=dt;if(achT>0)return;achT=1;if(survival||mp.on||zmode)return;for(const [k,n,d,f] of ACH){if(achGot.has(k))continue;let ok=false;try{ok=f()}catch(e){}if(ok){achGot.add(k);store.set('asfalto_ach',[...achGot]);msg('CONQUISTA: '+n.toUpperCase(),2.6,'#ffd66a');note(d,'#ffd66a');jingle();break}}}
const records=Object.assign({jump:0,speed:0,drift:0,arcade:0,zombie:0},store.get('asfalto_records')||{});
function setRecord(k,v,label,fmtf){if(v<=(records[k]||0))return false;const first=!records[k];records[k]=v;store.set('asfalto_records',records);if(!first&&label)note('Novo recorde: '+label+' '+(fmtf?fmtf(v):Math.round(v)),'#7fd3ff');return true}
const kmh=v=>Math.round(v*.36)+' km/h',meters=v=>Math.round(v/T*8)+' m';
let driftRun=0;
function onLand(c){if(c.driver!=='player'||c.airX==null)return;const d=hyp(c.x-c.airX,c.y-c.airY);if(d>40){floatText(c.x,c.y-20,meters(d),'#7fd3ff');setRecord('jump',d,'salto',meters)}c.airX=null}
function updateRecords(dt){const c=P.car;if(!c||survival||mp.on)return;const sp=hyp(c.vx,c.vy);if(!c.plane&&!c.boat&&sp>200)setRecord('speed',sp,'velocidade',kmh);
  if(c.drift>0||Math.abs(-c.vx*Math.sin(c.a)+c.vy*Math.cos(c.a))>150){driftRun+=dt}else{if(driftRun>2)setRecord('drift',driftRun,'derrapagem',v=>v.toFixed(1)+' s');driftRun=0}
  if(c.heli&&c.alt>.5&&!c.counted){c.counted=true;stats.heliFlights=(stats.heliFlights||0)+1}}

// ---------- 15. lições de condução (efeitos) ----------
function applySkills(dt){const c=P.car;if(!c||c.boat||c.plane||c.track)return;c.gripK=skills.drift&&c.hand?1.5:1;if(skills.jturn&&c.fs<-60)c.a+=c.steer*(c.hand?2.4:1.2)*dt}

// ---------- 47. fotos raras ----------
const PHOTO_SUBJ=[['heli','Helicóptero da polícia',800,()=>heli&&!heli.down&&onScreen(heli.x,heli.y,0)],['tank','Tanque na cidade',1200,()=>cars.some(c=>c.type==='tanque'&&!c.dead&&onScreen(c.x,c.y,0))],
  ['train','Comboio em andamento',400,()=>train&&onScreen(train.x,TRAIN_Y,0)],['plane','Avioneta no ar',900,()=>cars.some(c=>c.plane&&c.alt>.3&&onScreen(c.x,c.y,0))],['zombie','Morto-vivo',1500,()=>peds.some(p=>p.role==='zombie'&&!p.dead&&onScreen(p.x,p.y,0))],
  ['fire','Incêndio florestal',1000,()=>wild&&onScreen(wild.x,wild.y,100)],['sombra','O Sombra',2000,()=>cars.some(c=>c.sombra&&!c.dead&&onScreen(c.x,c.y,0))],['cat','O gato Pneu',300,()=>onScreen(cat.x,cat.y,0)],
  ['market','Banca destruída',300,()=>stalls.some(s=>s.broken&&onScreen(s.x,s.y,0))],['stadium','Estádio em dia de jogo',600,()=>matchDay()&&onScreen(STAD.x,STAD.y,200)],['ship','Casino flutuante',500,()=>onScreen(ship.x,ship.y,40)],['army','Exército na rua',1200,()=>cars.some(c=>c.role==='army'&&onScreen(c.x,c.y,0))]];
const photosTaken=new Set(),photosSold=new Set();
function capturePhoto(){if(state!=='photo')return;const saved=cam.x,sy=cam.y,sz=zoom;cam.x=photo.x;cam.y=photo.y;zoom=photo.z;let got=[];for(const [k,n,v,f] of PHOTO_SUBJ){let ok=false;try{ok=f()}catch(e){}if(ok&&!photosTaken.has(k)&&!photosSold.has(k)){photosTaken.add(k);got.push(n)}}cam.x=saved;cam.y=sy;zoom=sz;
  tone(1500,.05,.1,'square');noise(.08,.3,5000);note(got.length?'Foto rara: '+got.join(', ')+'! Vende-a à jornalista':'Foto tirada. Nada de raro (tenta helicópteros, tanques, zombies...)',got.length?'#ffd66a':'#fff')}
function sellPhotos(){let v=0;const names=[];for(const k of photosTaken){const s=PHOTO_SUBJ.find(x=>x[0]===k);if(!s)continue;v+=s[2];names.push(s[1]);photosSold.add(k)}photosTaken.clear();P.money+=v;dialog('press',['Deixa ver... '+names.join(', ')+'.','Excelente material! Aqui tens '+fmt(v)+'.'],null,null);autoSave()}

// ---------- 12. cobradores ----------
let lastPayDay=0,collT=40;
const _payDebt=payDebt;payDebt=function(v){lastPayDay=gameDay();_payDebt(v)};
function updateCollectors(dt){if(P.debt<=0||ending||survival||mp.on||zmode||M)return;if(gameDay()-lastPayDay<3)return;collT-=dt;if(collT>0)return;collT=R(120,200);
  const s=laneSpawn(500,800,true);if(!s)return;const c=spawnCar(s,'sedan','hunter','#2a2a2a');c.crew=0;c.label='Cobradores do Vasco';
  for(let i=0;i<2;i++){const p=makePed(s.x+R(-30,30),s.y+R(-30,30),'civ');p.melee=true;p.hostile=true;p.msp=150;p.mdmg=8;p.hp=90;p.color='#1b1b1b';p.collector=true;const [px,py]=resolveCircle(p.x,p.y,7);p.x+=px;p.y+=py;peds.push(p)}
  dialog('boss',['Há '+(gameDay()-lastPayDay)+' dias que não vejo dinheiro teu.','Mandei uns amigos lembrar-te.'],null,null)}
const _hurtPlayer=hurtPlayer;hurtPlayer=function(d){const hp=P.hp;_hurtPlayer(d);if(P.hp<hp&&!P.car){for(const p of peds)if(p.collector&&!p.dead&&hyp(p.x-P.x,p.y-P.y)<24){const v=Math.min(P.money,100);if(v>0){P.money-=v;P.debt=Math.max(0,P.debt-v);floatText(P.x,P.y,'Cobrado -'+fmt(v),'#ff9a7a')}break}}};

// ---------- 13/14/9. personagens: advogado, Inês, infiltrado ----------
const lawyerSite=site('advogado',2,2,3,4),clothesSite=site('roupa',3,3,1,2),pizzaSite=site('pizza',4,2,3,3),clubSite=site('clube',0,2,1,2),trampSite=site('vagabundo',6,7,0,2),rallySite=site('comicio',3,3,2,2),depotSite=site('deposito',0,4,2,3),cafeSite=site('cafe',4,6,2,2),momSite=site('mae',7,5,2,2);
const schoolSite={type:'escola',x:90.5*T,y:51.5*T,bx:9,by:5};sites.push(schoolSite);
const shipDock=docks[3];const ship={x:85.5*T,y:67.5*T,w:3*T,h:3.6*T};obstacles.push({x:ship.x,y:ship.y,hw:ship.w/2,hh:ship.h/2,boat:true,nodraw:true});
function openLawyer(){const st=stars(),k=talentPrice(),c1=Math.round(st*1000*k),c2=Math.round(1500*k),c3=Math.round(bounty*.6*k);
  dialog('lawyer',['Dr. Ilídio Brecha, advogado. Os meus honorários são altos, mas a minha consciência é barata.',st?'Vejo '+st+' estrela'+(st>1?'s':'')+'. Posso fazer uns telefonemas.':bounty?'Há um mandado com o teu nome. Posso fazê-lo desaparecer.':'Por agora estás limpo. Volta quando precisares.'],
    [{t:'Limpar o cadastro · '+fmt(c1),dis:!st||P.money<c1,fn:()=>{P.money-=c1;heat=0;lastSeen=now-30;recorded=0;note('O Dr. Brecha tratou do assunto','#7ee36a')}},
     {t:'Recuperar armas apreendidas · '+fmt(c2),dis:!P.confiscated||P.money<c2,fn:()=>{P.money-=c2;P.ammo=P.confiscated.map((v,i)=>i===0?Infinity:Math.max(v,P.ammo[i]));P.confiscated=null;note('As tuas armas estão de volta, sem perguntas','#7ee36a')}},
     {t:'Anular o mandado · '+fmt(c3),dis:!bounty||P.money<c3,fn:()=>{P.money-=c3;bounty=0;note('Mandado anulado por "erro administrativo"','#7ee36a')}},
     {t:'Sair'}],null,'Escritório do Dr. Brecha')}

// ---------- interacções livres (sem local) ----------
function freeInteract(){
  if(P.onTrain)return leaveTrain();
  if(P.roof){const l=ladders.find(l=>l.b===P.roof&&hyp(l.x+l.dx*T-P.x,l.y+l.dy*T-P.y)<70);if(l){leaveRoof(l.x,l.y);return true}if(M&&M.roofB===P.roof&&M.onRoofE&&M.onRoofE())return true;note('Vai até à escada para descer','#cfe08a');return true}
  if(M&&M.roofB&&!P.car&&M.roofClimb&&hyp(M.roofClimb.x-P.x,M.roofClimb.y-P.y)<34){climbRoof(M.roofB,M.roofClimb);return true}
  if(trainBoard())return true;
  if(!P.car){const st=stars();const cop=nearCop(st>0?60:44);if(cop&&st>0&&st<=2){bribeCop();return true}if(cop&&st===0&&cop.driver){copRide();return true}
    if(marketOpen()){const s=stalls.find(s=>!s.broken&&hyp(s.x-P.x,s.y-P.y)<34);if(s){buyFruit(s);return true}}
    if(tickets>0&&matchDay()){const f=peds.find(p=>p.fan&&!p.dead&&!p.bought&&hyp(p.x-P.x,p.y-P.y)<30);if(f){f.bought=true;tickets--;const v=RI(30,45)*10;P.money+=v;floatText(f.x,f.y,'Bilhete vendido +'+fmt(v),'#ffd66a');return true}}
    if(hyp(cat.x-P.x,cat.y-P.y)<26){note('O Pneu esfrega-se nas tuas pernas. Miau.','#ffd66a');tone(900,.1,.06,'triangle');return true}}
  return false}
function freePrompt(k){
  if(P.onTrain)return k+': sair do comboio'+(train&&train.sp>60?' (abranda primeiro)':'');
  if(P.roof)return ladders.some(l=>l.b===P.roof&&hyp(l.x+l.dx*T-P.x,l.y+l.dy*T-P.y)<70)?k+': descer a escada':(M&&M.roofB===P.roof&&M.roofPrompt?M.roofPrompt():'');
  if(M&&M.roofB&&!P.car&&M.roofClimb&&hyp(M.roofClimb.x-P.x,M.roofClimb.y-P.y)<34)return k+': subir ao telhado';
  if(train){const o=me();for(const w of trainWagons())if(Math.abs(o.x-w.x)<w.hw+50&&Math.abs(o.y-w.y)<w.hh+60)return k+': saltar para o comboio'}
  if(!P.car){const st=stars(),cop=nearCop(st>0?60:44);if(cop&&st>0&&st<=2)return k+': subornar o agente';if(cop&&st===0&&cop.driver)return k+': pedir boleia à patrulha';
    if(marketOpen()&&stalls.some(s=>!s.broken&&hyp(s.x-P.x,s.y-P.y)<34))return k+': comprar fruta ($20)';
    if(tickets>0&&matchDay()&&peds.some(p=>p.fan&&!p.dead&&!p.bought&&hyp(p.x-P.x,p.y-P.y)<30))return k+': vender bilhete ao adepto';
    if(hyp(cat.x-P.x,cat.y-P.y)<26)return k+': fazer festas ao Pneu'}
  return ''}
const _interactSite=interactSite;interactSite=function(){if(P.onTrain||P.roof)return freeInteract();if(_interactSite())return true;return freeInteract()};
const _sitePrompt=sitePrompt;sitePrompt=function(){if(state!=='play'||P.dead||P.busted)return '';const k=touch.on?'Carro':'E';if(P.onTrain||P.roof)return freePrompt(k);return _sitePrompt()||freePrompt(k)};

function extraInteract2(s){
  if(!P.car){switch(s.type){
    case 'escada':climbRoof(s.b,s);return true;
    case 'bueiro':openSewer(s);return true;
    case 'carrossel':rideCarousel();return true;
    case 'tiro':case 'choque':{if(M){note('Acaba primeiro o que estás a fazer');return true}const m=s.type==='tiro'?tTiroFeira():tChoque();if(m)startM(m);return true}
    case 'casino':openCasino();return true;
    case 'cambista':openCambista();return true;
    case 'funi':note('O funicular pára aqui. Entra nele como num carro (W/S para subir e descer)','#cfe08a');return true;
    case 'advogado':openLawyer();return true;
    case 'roupa':openClothes();return true;
    case 'pizza':openPizza();return true;
    case 'clube':openClub();return true;
    case 'vagabundo':openTramp();return true;
    case 'comicio':openRally();return true;
    case 'oficina2':openOficina();return true;
    case 'deposito':openDepot();return true;
    case 'cafe':openCafe();return true;
    case 'mae':openMom();return true;
    case 'escola':openSchool();return true;
    case 'estacao':openStation(s);return true;
    case 'agulha':toggleLever();return true;
    case 'celeiro':note(s.done?'Celeiro vazio. Este clássico já foi restaurado.':'Há um clássico abandonado aqui. Precisa de um reboque.','#cfe08a');return true;
  }}else{if(s.type==='oficina2'){openOficina();return true}if(s.type==='deposito'){openDepot();return true}if(s.type==='escola'){openSchool();return true}}
  if(s.type==='press'&&!P.car&&photosTaken.size){sellPhotos();return true}
  if(s.type==='station'&&!P.car&&buddyJailed&&!M){openJailbreak();return true}
  return false}
const PROMPT2={escada:'subir ao telhado',bueiro:'descer ao esgoto',carrossel:'andar no carrossel ($20)',tiro:'barraca de tiro',choque:'carrinhos de choque',cambista:'falar com o cambista',advogado:'advogado Dr. Brecha',roupa:'loja de roupa',pizza:'Pizzaria Forno Veloz',clube:'clube de combate',vagabundo:'falar com o vagabundo',comicio:'comício eleitoral',oficina2:'oficina do Mestre Zeca',deposito:'depósito municipal',cafe:'Café Lua (Inês)',mae:'casa da tua mãe',escola:'escola de condução',casino:'entrar no casino flutuante',estacao:'estação de comboio',agulha:'mudar a agulha',celeiro:'ver o celeiro'};
function extraPrompt2(s,k){if(s.type==='press'&&!P.car&&photosTaken.size)return k+': vender '+photosTaken.size+' foto'+(photosTaken.size>1?'s':'')+' rara'+(photosTaken.size>1?'s':'');
  if(s.type==='station'&&!P.car&&buddyJailed)return k+': assaltar a esquadra para libertar o Tó';
  if(s.type==='funi')return 'Funicular · paragem '+s.name;
  if(P.car&&(s.type==='oficina2'||s.type==='deposito'||s.type==='escola'))return k+': '+PROMPT2[s.type];
  if(!P.car&&PROMPT2[s.type]){if(s.type==='cambista'&&!matchDay())return 'Cambista: só há jogo de 3 em 3 dias, à noite';if(s.type==='agulha')return k+': mudar a agulha (agora: '+(agulha==='linha'?'linha':'desvio')+')';if(s.type==='estacao')return k+': '+s.name;return k+': '+PROMPT2[s.type]}
  return null}
const _extraInteract=extraInteract;extraInteract=function(s){return extraInteract2(s)||_extraInteract(s)};
const _extraPrompt=extraPrompt;extraPrompt=function(s,k){const p=extraPrompt2(s,k);return p!=null?p:_extraPrompt(s,k)};

// ---------- 4. estádio: adeptos e cambistas ----------
function stadiumCrowd(){if(hyp(P.x-STAD.x,P.y-STAD.y)>1400)return;const n=peds.filter(p=>p.fan&&!p.dead).length;for(let i=0;i<4&&n+i<26;i++){const a=R(0,TAU),d=R(330,520),x=STAD.x+Math.cos(a)*d,y=STAD.y+Math.sin(a)*d;if(tileAt(x,y)!==WALK&&tileAt(x,y)!==LOT||onScreen(x,y,20))continue;const p=makePed(x,y,'civ');p.fan=true;p.color=Math.random()<.5?'#d62828':'#2f7fd9';peds.push(p)}
  if(cars.filter(c=>c.role==='traffic').length<36){const s=laneSpawn(500,900,true);if(s)spawnCar(s,randType(),'traffic')}}
function openCambista(){if(!matchDay())return dialog('anon',['Hoje não há jogo. Volta daqui a uns dias, ao fim da tarde.'],null,null,'Cambista');const c=Math.round(150*talentPrice());
  dialog('anon',['Bilhetes para o dérbi, ó chefe. Os adeptos pagam o dobro lá fora.','Tens '+tickets+' bilhete'+(tickets!==1?'s':'')+'.'],[{t:'Comprar 3 bilhetes · '+fmt(c*3),dis:P.money<c*3,fn:()=>{P.money-=c*3;tickets+=3;note('Agora vende-os aos adeptos (de vermelho e azul) com E','#ffd66a')}},{t:'Ver o jogo · $50',dis:P.money<50,fn:()=>{P.money-=50;clock+=90;const g=RI(0,3),h=RI(0,3);dialog('anon',['Noventa minutos de nervos. Resultado: '+g+'-'+h+'.',g>h?'A casa vem abaixo!':g===h?'Empate com sabor a pouco.':'Os visitantes calaram o estádio.'],null,null,'Estádio Municipal')}},{t:'Sair'}],null,'Cambista')}

// ---------- 32. clube de combate (diálogo) / 34. esquadra ----------
let buddyJailed=false;
const _onPlayerDown=onPlayerDown;onPlayerDown=function(kind){if(kind!=='dead'&&buddy&&!survival&&!mp.on){buddyJailed=true;note('O Tó Martelo foi preso contigo. Está na esquadra.','#ff9a7a')}_onPlayerDown(kind)};

// ---------- 16. epílogos e 28. leis ----------
let election=null,epiDone={};
function heatMult(){let m=1;if(election==='clara')m*=1.25;else if(election==='rui')m*=.8;if(ending==='A')m*=.7;else if(ending==='B')m*=1.15;else if(ending==='C')m*=.6;if(P.car&&P.car.bike&&P.car.type!=='mota')m*=.7;return m}
const _showEnding=showEnding;showEnding=function(k){_showEnding(k);setTimeout(()=>{const t=document.getElementById('endS');if(t)t.textContent+=' · Continua a jogar: há um epílogo à tua espera em casa, e um helicóptero no esconderijo.'},0)};

// ---------- actualização ----------
function updateExtras2(dt){
  if(state!=='play')return;
  updateTide();updateWildfire(dt);updateMarket();updateWarrant();updateTraps(dt);updateCollectors(dt);updateAch(dt);updateRecords(dt);applySkills(dt);updateZarc(dt);
  if(P.car&&P.car.type==='carrinho')fairArenaClamp(P.car);for(const c of carrinhos)if(!c.dead)fairArenaClamp(c);
  if(halloween()&&halloweenSaid!==gameDay()){halloweenSaid=gameDay();msg('NOITE DAS BRUXAS',2.6,'#9adf5a');note('Os mortos andam pelas ruas até ao amanhecer. A polícia fechou-se nas esquadras.','#9adf5a');logEvent('Noite das Bruxas: avistados mortos-vivos na cidade')}
  if(!survival&&!mp.on&&!zarc)zmode=halloween();
  if(P.jumpT>0)P.jumpT-=dt;
  if(matchDay()&&!cars.some(c=>c.mission)&&Math.random()<dt*.02&&hyp(P.x-STAD.x,P.y-STAD.y)<900)crowdChant();
}
function crowdChant(){[392,392,440,392,523,494].forEach((f,i)=>tone(f,.18,.025*vol(STAD.x,STAD.y),'triangle',i*.2))}
const _updateExtras=updateExtras;updateExtras=function(dt){_updateExtras(dt);updateExtras2(dt)};

// ---------- gravação ----------
const _extraSave=extraSave;extraSave=function(){const o=_extraSave();o.b3={sk:skills,tr:traps,bo:bounty,lp:lastPayDay,pj:proj,cd:classicsDone,brn:barns.filter(b=>b.done).map(b=>b.id),cat:{f:cat.fed,s:cat.streak,g:cat.gift},ps:[...photosSold],pt:[...photosTaken],el:election,ed:epiDone,
  bj:buddyJailed,md:medals,sb:sombra,mj:momJobs,in:ines,mo:mole,rl:roofLoot.map(l=>l.got?1:0).join(''),tk:tickets,of:P.outfit||null,tr2:treasure,cl:clues,cs:casinoDone};return o};
const _extraLoad=extraLoad;extraLoad=function(x){_extraLoad(x);const b=x&&x.b3;if(!b)return;try{Object.assign(skills,b.sk||{});Object.assign(traps,b.tr||{});bounty=b.bo||0;lastPayDay=b.lp!=null?b.lp:gameDay();Object.assign(proj,b.pj||{});classicsDone=b.cd||0;(b.brn||[]).forEach(i=>{if(barns[i])barns[i].done=true});
  if(b.cat){cat.fed=b.cat.f;cat.streak=b.cat.s;cat.gift=b.cat.g}(b.ps||[]).forEach(k=>photosSold.add(k));(b.pt||[]).forEach(k=>photosTaken.add(k));election=b.el||null;epiDone=b.ed||{};buddyJailed=!!b.bj;Object.assign(medals,b.md||{});Object.assign(sombra,b.sb||{});momJobs=b.mj||0;Object.assign(ines,b.in||{});Object.assign(mole,b.mo||{});
  if(b.rl)for(let i=0;i<roofLoot.length;i++)roofLoot[i].got=b.rl[i]==='1';tickets=b.tk||0;if(b.of)P.outfit=b.of;if(b.tr2)Object.assign(treasure,b.tr2);if(b.cl)clues=b.cl;casinoDone=!!b.cs}catch(e){}};
