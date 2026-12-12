// ===== sistemas extra: mundo vivo, personagens, veículos especiais, progressão e modos =====
const mp={on:false,vs:false,t:0,arrest:0,over:false};
const P2={alive:false,x:0,y:0,a:0,vx:0,vy:0,hp:100,car:null,cool:0,walk:0,stun:0,deadT:0};
let survival=null;
const noSave=()=>mp.on||!!survival;
const islandOpen=()=>storyProg.reduce((a,b)=>a+b,0)>=3||mp.on||!!survival;

// ---------- novos locais ----------
const metroSites=[site('metro',1,2,3,5,{name:'Estação Cais'}),site('metro',4,5,3,5,{name:'Estação Avenida'}),site('metro',6,1,3,5,{name:'Estação Pinhal'}),site('metro',2,6,3,5,{name:'Estação Mercado'})];
const pressSite=site('press',3,4,1,4),heistSite=site('heist',0,5,0,4),infoSite=site('info',5,1,2,5),armsSite=site('arms',3,2,2,5),museumSite=site('museum',5,6,1,2);
const raceSites=[site('race',1,6,1,5,{d:0}),site('race',4,1,0,5,{d:1}),site('race',7,3,2,5,{d:2})];
const fuelSites=[site('fuel',2,4,0,5),site('fuel',6,6,2,3),site('fuel',0,0,1,3),site('fuel',4,7,0,3)];
const mansion={type:'prop',x:93.5*T,y:28.5*T,name:'Mansão da Ilha',price:60000,income:600,owned:false,id:props.length,bx:9,by:2};sites.push(mansion);props.push(mansion);
const docks=[7,31,58,72].map(r=>({x:(CITYN+.6)*T,y:(r+.5)*T,bx:(CITYN+2.9)*T,by:(r+.5)*T})).concat([{x:(ISL.x0-.6)*T,y:64.5*T,bx:(ISL.x0-3)*T,by:64.5*T}]);
for(const d of docks){d.site=Object.assign({type:'dock',x:d.x,y:d.y,bx:0,by:0});sites.push(d.site)}
function nearestDock(x,y){let b=docks[0],bd=1e9;for(const d of docks){const k=hyp(d.x-x,d.y-y);if(k<bd){bd=k;b=d}}return b}
const PLANE_SPOT={x:94.5*T,y:51.5*T};
const hideSites=[],tagSites=[];
{const used=[];const okSep=(x,y,m)=>used.every(u=>hyp(u.x-x,u.y-y)>m);
 for(let i=0;i<26;i++){const p=freeSpot((t,tx,ty)=>t===WALK&&nearBld(tx,ty)&&tx<CITYN,100);if(!okSep(p.x,p.y,200))continue;used.push(p);const s={type:'hide',x:p.x,y:p.y,bx:0,by:0};sites.push(s);hideSites.push(s)}
 for(let d=0;d<3;d++){let n=0;for(let k=0;k<200&&n<4;k++){const p=freeSpot((t,tx,ty)=>t===WALK&&nearBld(tx,ty)&&tx<CITYN&&districtOfB(Math.floor(tx/BS))===d,100);if(!okSep(p.x,p.y,260))continue;used.push(p);
   let wa=0;for(const [i,dx,dy] of [[0,1,0],[1,0,1],[2,-1,0],[3,0,-1]])if(tileAt(p.x+dx*T*.6,p.y+dy*T*.6)===BLD){wa=i;break}
   const s={type:'tag',x:p.x,y:p.y,bx:0,by:0,d,id:tagSites.length,done:false,wa};sites.push(s);tagSites.push(s);n++}}}
// câmaras de vigilância no Centro
const cams=[[30,20],[40,30],[50,20],[40,50],[60,40],[30,60],[50,60],[60,10],[30,40],[50,40]].map(([c,r])=>({x:(c+2)*T+10,y:(r+2)*T+10,a:Math.atan2(-1,-1),hp:30,dead:false}));
let camNote=0;
function cameraSees(x,y){if(blackout>0||mp.vs)return;for(const c of cams){if(c.dead)continue;const d=hyp(x-c.x,y-c.y);if(d>280)continue;if(Math.abs(angDiff(c.a,Math.atan2(y-c.y,x-c.x)))>1)continue;if(!losClear(c.x,c.y,x,y))continue;
  if(recorded<=0||now-camNote>8){camNote=now;note('Uma câmara filmou-te! Ficas com uma estrela guardada','#ff9a7a')}recorded=180;return}}
function hitCamera(x,y,dmg){for(const c of cams){if(c.dead)continue;if(hyp(x-c.x,y-c.y)<10){c.hp-=dmg;sparks(c.x,c.y,4);if(c.hp<=0){c.dead=true;noise(.2,.3,2500)}return true}}return false}

// ---------- ponte levadiça ----------
const bridge={open:0,want:0};
const bridgeBarrier={x:(CITYN+.25)*T,y:(BRIDGE_ROW+1)*T,hw:9,hh:T,bridge:true,off:false};obstacles.push(bridgeBarrier);
function bridgeGapAt(x,y){const tx=Math.floor(x/T),ty=Math.floor(y/T);return bridge.open>.5&&ty>=BRIDGE_ROW&&ty<=BRIDGE_ROW+1&&tx>=CITYN+2&&tx<=CITYN+3}
function nearestLand(x,y){const tx0=Math.floor(x/T),ty0=Math.floor(y/T);for(let r=0;r<12;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const t=tile(tx0+dx,ty0+dy);
  if(t!==WATER&&t!==BLD&&!(t===BRIDGE&&bridge.open>.3))return {x:(tx0+dx+.5)*T,y:(ty0+dy+.5)*T}}return {x:HOSP.x,y:HOSP.y}}
function sinkCheck(c){if(c.plane&&c.alt>0)return false;const t=tileAt(c.x,c.y);if(t===WATER||(t===BRIDGE&&bridgeGapAt(c.x,c.y))){sinkCar(c);return true}return false}
function sinkCar(c){
  for(let i=0;i<16;i++)part(c.x+R(-20,20),c.y+R(-20,20),R(-60,60),R(-60,60),R(.5,1),R(4,9),'rgba(220,240,255,.9)','smoke');noise(.6,.5*vol(c.x,c.y),700);
  c.dead=true;c.gone=true;c.burning=0;
  if(P.car===c){P.car=null;c.driver=null;const l=nearestLand(c.x,c.y);P.x=l.x;P.y=l.y;msg('CAÍSTE AO RIO!',2,'#7fd3ff');hurtPlayer(15)}
  if(mp.on&&P2.car===c){P2.car=null;const l=nearestLand(c.x,c.y);P2.x=l.x;P2.y=l.y}
  if(c.tow){c.tow.towedBy=null;c.tow=null}
}
function updateBridge(dt){
  const h=Math.floor(clock/60)%24,m=Math.floor(clock)%60;bridge.want=(h%3===1&&m<45)?1:0;
  const was=bridge.open;bridge.open=clamp(bridge.open+(bridge.want?1:-1)*dt*.5,0,1);
  if(was<.05&&bridge.open>=.05&&hyp(me().x-(CITYN+3)*T,me().y-(BRIDGE_ROW+1)*T)<1400)note('A ponte levadiça está a abrir!','#ffd66a');
  bridgeBarrier.off=islandOpen();
  for(const c of cars){if(c.dead||c.air>0||c.boat||c.plane)continue;
    const tx=Math.floor(c.x/T),ty=Math.floor(c.y/T);if(ty<BRIDGE_ROW||ty>BRIDGE_ROW+1)continue;
    const east=Math.abs(angDiff(c.a,0))<.5&&c.fs>0,west=Math.abs(angDiff(c.a,Math.PI))<.5&&c.fs>0;
    if(bridge.open>.25&&Math.abs(c.fs)>240&&((east&&tx===CITYN+1)||(west&&tx===CITYN+4))){c.air=c.airMax=clamp(Math.abs(c.fs)/430,.6,1.4);c.bridgeJump=true;noise(.2,.3*vol(c.x,c.y),600)}}
  for(const c of cars)if(c.bridgeJump&&c.air<=0){c.bridgeJump=false;if(!c.dead&&c.driver==='player'){stats.bridgeJumps++;P.money+=500;msg('SALTO DA PONTE!  +$500',2,'#7fd3ff')}}
}

// ---------- comboio ----------
const TRAIN_Y=(RAIL_ROW+.5)*T,WAGON=[96,84,84,84,84,84,84],TRAIN_HH=15;
let train=null,trainT=12;
function trainWagons(){const out=[];if(!train)return out;let x=train.x;for(let i=0;i<WAGON.length;i++){const l=WAGON[i];const cx=x-train.dir*l/2;out.push({x:cx,y:TRAIN_Y,hw:l/2,hh:TRAIN_HH,i});x-=train.dir*(l+6)}return out}
function updateTrain(dt){
  if(!train){trainT-=dt;if(trainT<=0){const dir=Math.random()<.5?1:-1;train={dir,x:dir>0?-200:CITYW+200,sp:330,cashHp:220,robbed:false};if(hyp(me().y-TRAIN_Y,0)<900)tone(220,.8,.06*vol(me().x,TRAIN_Y),'sawtooth')}return}
  train.x+=train.dir*train.sp*dt;
  const tail=train.x-train.dir*700;if((train.dir>0&&tail>CITYW+300)||(train.dir<0&&tail<-300)){train=null;trainT=R(25,45);return}
  const ws=trainWagons();
  for(const w of ws){
    for(const c of cars){if(c.dead||c.boat||(c.plane&&c.alt>0)||c.air>0)continue;if(Math.abs(c.x-w.x)>w.hw+c.l/2||Math.abs(c.y-w.y)>w.hh+c.l/2)continue;
      for(let i=0;i<c.circ;i++){const [x,y]=carCircle(c,i),r=c.w/2;if(Math.abs(x-w.x)<w.hw+r&&Math.abs(y-w.y)<w.hh+r){const s=y<w.y?-1:1;c.y+=s*(w.hh+r-Math.abs(y-w.y)+2);c.vy=s*360;c.vx+=train.dir*train.sp*.8;
        if(!c.hitTrain||now-c.hitTrain>.6){c.hitTrain=now;damageCar(c,45,false);zoneHit(c,0,-s,40);sparks(x,w.y+s*w.hh,10);noise(.4,.7*vol(c.x,c.y),500);if(c===P.car)shake=Math.max(shake,.5)}break}}}
    for(const p of peds){if(p.dead)continue;if(Math.abs(p.x-w.x)<w.hw+6&&Math.abs(p.y-w.y)<w.hh+6)killPed(p,false)}
    if(!P.car&&!P.dead&&!P.hidden&&!P.onTrain&&Math.abs(P.x-w.x)<w.hw+6&&Math.abs(P.y-w.y)<w.hh+6){hurtPlayer(70);P.y+=(P.y<w.y?-1:1)*30}
    if(mp.on&&P2.alive&&!P2.car&&Math.abs(P2.x-w.x)<w.hw+6&&Math.abs(P2.y-w.y)<w.hh+6){p2Hurt(70);P2.y+=(P2.y<w.y?-1:1)*30}}
}
function hitTrain(b){if(!train||b.k==='w')return false;if(Math.abs(b.y-TRAIN_Y)>TRAIN_HH)return false;
  for(const w of trainWagons()){if(Math.abs(b.x-w.x)<w.hw){
    if(w.i===3&&b.by&&!train.robbed){train.cashHp-=b.k==='r'||b.k==='s'?120:(b.dmg||20);sparks(b.x,b.y,3);
      if(train.cashHp<=0){train.robbed=true;for(let k=0;k<6;k++)pickups.push({x:w.x+R(-40,40),y:TRAIN_Y+(Math.random()<.5?-1:1)*R(26,40),type:'cash',on:true,t:0,temp:40,amt:400});
        msg('ASSALTO AO COMBOIO!',2,'#ffc21a');crime(w.x,w.y,40);logEvent('Vagão de dinheiro assaltado em andamento')}}
    else if(b.k==='b'||b.k==='n')sparks(b.x,b.y,2);
    if(b.k==='r'||b.k==='s')explosion(b.x,b.y,70,b.by,null);return true}}return false}

// ---------- obras na estrada ----------
let obras=[],obrasDay=-1;const obrasSet=new Set();
function segBlockedFrom(ix,iy,dir){const hz=dir===0||dir===2;const road=hz?iy:ix,base=hz?ix:iy;const seg=(dir===0||dir===1)?base/BS:base/BS-1;return obrasSet.has((hz?1:0)+','+road+','+seg)}
function posBlocked(x,y){const tx=Math.floor(x/T),ty=Math.floor(y/T);if(isRoadLine(ty)&&!isRoadLine(tx))return obrasSet.has('1,'+Math.floor(ty/BS)*BS+','+Math.floor(tx/BS));if(isRoadLine(tx)&&!isRoadLine(ty))return obrasSet.has('0,'+Math.floor(tx/BS)*BS+','+Math.floor(ty/BS));return false}
function rollObras(){
  for(const o of obras){const i=obstacles.indexOf(o.ob);if(i>=0)obstacles.splice(i,1)}obras=[];obrasSet.clear();
  for(let k=0;k<40&&obras.length<3;k++){const hz=Math.random()<.5,road=RI(0,NB)*BS,seg=RI(0,NB-1);if(road===0||road===MAXI)continue;
    const x=hz?(seg*BS+6)*T:(road+1)*T,y=hz?(road+1)*T:(seg*BS+6)*T;if(hyp(x-P.x,y-P.y)<500||hyp(x-HOSP.x,y-HOSP.y)<400||hyp(x-homeSite.x,y-homeSite.y)<400)continue;
    const key=(hz?1:0)+','+road+','+seg;if(obrasSet.has(key))continue;obrasSet.add(key);
    const ob={x,y,hw:hz?10:T,hh:hz?T:10,obra:true,hz};obstacles.push(ob);obras.push({hz,road,seg,x,y,ob})}
  cars=cars.filter(c=>c===P.car||c.mission||!posBlocked(c.x,c.y)||onScreen(c.x,c.y,100));
}

// ---------- metro ----------
function openMetro(s){
  const cost=Math.round(20*talentPrice());
  dialog('anon',['Metro da cidade. Bilhete: '+fmt(cost)+'.',stars()>0?'Com a polícia atrás de ti, o metro pode ajudar a desaparecer.':'Para onde queres ir?'],
    metroSites.filter(m=>m!==s).map(m=>({t:m.name,dis:P.money<cost,fn:()=>{P.money-=cost;P.x=m.x;P.y=m.y+4;cam.x=P.x;cam.y=P.y;noise(1,.25,500);
      const st=stars();if(st>0&&st<=3){heat=recorded>0?20:0;note('Despistaste a polícia no metro','#7ee36a')}else if(st>3){heat=Math.max(300,heat-250);note('Viram-te entrar no metro, mas ganhaste distância','#9cc4ff')}
      msg(m.name.toUpperCase(),1.6,'#7fd3ff')}})).concat([{t:'Sair'}]),null,s.name);
}

// ---------- apagão ----------
let lastBlackH=-1;
function updateBlackout(dt){
  if(blackout>0){blackout-=dt;if(blackout<=0)note('A luz voltou à cidade.','#ffd66a');return}
  const h=Math.floor(clock/60);if(h!==lastBlackH){lastBlackH=h;if(isNight()&&Math.random()<.07&&!mp.vs){blackout=30;msg('APAGÃO!',2,'#ffd66a');note('Câmaras e telefones em baixo. Bom momento para um assalto.','#ffd66a');logEvent('Apagão deixa a cidade às escuras')}}
}

// ---------- eventos aleatórios ----------
let eventT=45,eventPts=[],lastDefendDay=-1,lastDetDay=-1,lastBroAsk=-1;
function streetEvent(){
  if(M||state!=='play'||P.dead||P.busted||mp.vs||survival)return;
  const day=gameDay();
  if(broAvailable()&&lastBroAsk!==day){lastBroAsk=day;dialog('bro',['Estás aí? Preciso de ti.'],[{t:'Atender',fn:()=>setTimeout(openBro,50)},{t:'Ignorar'}]);return}
  if(props.some(p=>p.owned)&&lastDefendDay!==day&&Math.random()<.25){lastDefendDay=day;const s=pick(props.filter(p=>p.owned)),e=RI(0,2);if(GANGS[e].dead)return;
    dialog('shop',['Patrão! Os '+GANGS[e].n+' estão a caminho do '+s.name+'.','Se não vieres, vão partir tudo e perdemos o dinheiro do dia.'],[{t:'Vou defender',fn:()=>{const m=tDefender({site:s,enemy:e,reward:2500});m.giver=-1;m.enemy=e;startM(m)}},{t:'Deixa estar',fn:()=>{s.closedDay=day;note(s.name+' não rende hoje.','#ff9a7a')}}],null,s.name);return}
  if(storyProg.reduce((a,b)=>a+b,0)>=2&&lastDetDay!==day&&!lobsDeal&&Math.random()<.3){lastDetDay=day;detectiveAppears();return}
  const k=pick(['chase','accident','robbery','gangfight','chase','robbery']);
  if(k==='chase'){const s=laneSpawn(500,900,true);if(!s)return;const cr=spawnCar(s,pick(['esportivo','sedan','pickup']),'crook','#5a1a1a');cr.ai.cruise=270;cr.evt='crook';
    const s2=laneSpawn(200,500,true,cr);if(s2){const pc=spawnCar(s2,'policia','chase');pc.tgt=cr;pc.crew=2;pc.fast=true;pc.ai.cruise=290;pc.siren=1;pc.evtChase=true}
    eventPts.push({e:cr,t:40,col:'#ff9a7a'});note('Perseguição policial nas redondezas!','#9cc4ff')}
  else if(k==='accident'){const s=laneSpawn(350,700,false);if(!s)return;const a=makeCar(randType(),s.x,s.y,Math.atan2(DY[s.dir],DX[s.dir])+.6);const b=makeCar(randType(),s.x+Math.cos(a.a)*42,s.y+Math.sin(a.a)*42+10,a.a+2);
    cars.push(a,b);a.hp=a.maxhp*.3;b.hp=b.maxhp*.2;a.dmg=[70,10,30,0];b.dmg=[60,0,0,40];b.lost=[1,0,0,1];a.evtAcc=true;
    const p=makePed(s.x+R(-30,30),s.y+40,'civ');p.inj=true;p.acc=true;const [px,py]=resolveCircle(p.x,p.y,7);p.x+=px;p.y+=py;peds.push(p);eventPts.push({e:p,t:40,col:'#ff8a8a'});note('Houve um acidente aqui perto','#ff8a8a')}
  else if(k==='robbery'){const s=pick(props.filter(p=>!p.owned));if(!s||hyp(s.x-P.x,s.y-P.y)>1600)return;const r=makePed(s.x,s.y+10,'robber');r.loot=RI(3,8)*100;r.state='flee';r.flee={x:s.x,y:s.y-40};r.timer=12;peds.push(r);
    eventPts.push({e:r,t:35,col:'#ff4b3a'});note('Assalto em curso: '+s.name+'!','#ff9a7a')}
  else if(k==='gangfight'){const pos=randWalk(400,750),g1=RI(0,2),g2=(g1+RI(1,2))%3;if(GANGS[g1].dead||GANGS[g2].dead)return;
    const A=[],B=[];for(let i=0;i<4;i++){const a=makePed(pos.x-60+R(-20,20),pos.y+R(-30,30),'gang',g1),b=makePed(pos.x+60+R(-20,20),pos.y+R(-30,30),'gang',g2);for(const q of [a,b]){const [px,py]=resolveCircle(q.x,q.y,7);q.x+=px;q.y+=py;peds.push(q)}A.push(a);B.push(b)}
    for(let i=0;i<4;i++){A[i].foe=B[i];B[i].foe=A[(i+1)%4]}eventPts.push({e:{x:pos.x,y:pos.y},t:25,col:'#ffd66a'});note('Tiroteio entre os '+GANGS[g1].n+' e os '+GANGS[g2].n+'!','#ffd66a')}
}
function updateEvents(dt){
  eventT-=dt;if(eventT<=0){eventT=R(40,75);streetEvent()}
  eventPts=eventPts.filter(e=>(e.t-=dt)>0&&!e.e.dead&&!e.e.gone&&!(e.e.burning>0));
  for(const c of cars){if(c.evt==='crook'&&(c.dead||c.burning>0)&&!c.evtPaid){c.evtPaid=true;if(c.byPlayer){P.money+=800;heat=Math.max(0,heat-80);floatText(c.x,c.y,'Ajudaste a polícia +$800','#7ee36a')}}
    if(c.evtChase&&(!c.tgt||c.tgt.dead||c.tgt.gone)){c.evtChase=false;c.role='traffic';c.tgt=null;if(c.ai)c.ai.plan=false}}
  if(P.car&&P.car.type==='ambulancia')for(const p of peds){if(p.acc&&!p.dead&&hyp(p.x-P.car.x,p.y-P.car.y)<50&&Math.abs(P.car.fs)<60){p.dead=true;P.money+=300;stats.saved++;floatText(p.x,p.y,'Socorreste um ferido +$300','#7ee36a')}}
  for(const p of peds)if(p.role==='robber'&&!p.hostile&&!p.dead&&hyp(p.x-me().x,p.y-me().y)<110&&!P.car)p.hostile=true;
}

// ---------- detective Lobo ----------
function detectiveAppears(){
  const s=laneSpawn(450,800,true);if(!s)return;const c=spawnCar(s,'sedan','det','#3a3026');c.crew=0;c.ai.cruise=290;c.hp=c.maxhp=200;c.det=true;c.label='Det. Lobo';
  dialog('det',pick([['Ora, ora. Sei o que fizeste no cais.','Desta vez não me escapas.'],['Tenho um dossier com o teu nome.','E hoje vou fechá-lo.'],['Cidade pequena, não é?','Os teus amigos podem pagar ao Rocha. A mim não.']]),null,()=>{addHeat(Math.max(0,140-heat))});
}
function updateDetective(){for(const c of cars){if(!c.det)continue;if(c.dead||c.burning>0){if(!c.detSaid){c.detSaid=true;note('O Lobo sobreviveu. Vai voltar.','#9cc4ff')}c.det=false;continue}
  if(stars()===0&&!onScreen(c.x,c.y,100)){c.gone=true}}}

// ---------- rádio ----------
const STATIONS=[{n:'Rádio Asfalto',bpm:128,root:110,sc:[0,3,5,7,10],w:'sawtooth'},{n:'Fado Rodas',bpm:72,root:147,sc:[0,2,3,5,7,8,11],w:'triangle'},{n:'Batida FM',bpm:96,root:82,sc:[0,3,7,10],w:'square'},{n:'Rádio desligado'}];
const radio={st:0,next:0,beat:0,text:'',textT:0,talkT:8};
function radioCycle(){radio.st=(radio.st+1)%STATIONS.length;radio.next=0;radioSay(STATIONS[radio.st].n+(radio.st<3?' · a tocar para ti':''))}
function radioSay(t){radio.text=t;radio.textT=6}
function radioLine(){const s=STATIONS[radio.st];if(!s.bpm)return;const st=stars();const ev=events.length?events[events.length-1].t:null;
  const lines=[];if(ev)lines.push('Notícias: '+ev.toLowerCase()+'.');
  if(st>=4)lines.push('Alerta: caos nas ruas do '+DNAME[district(me().x,me().y)]+'. Fiquem em casa!');else if(st>=2)lines.push('A polícia anda numa perseguição pelo '+DNAME[district(me().x,me().y)]+'.');
  if(weather==='chuva')lines.push('Chuva na cidade: tirem o pé do acelerador.');if(weather==='neve')lines.push('Neve em '+SEASONS[season()].toLowerCase()+'! Os pneus agradecem calma.');if(weather==='nevoeiro')lines.push('Nevoeiro cerrado. Liguem os faróis.');
  if(blackout>0)lines.push('O apagão continua. Estamos a emitir a gerador!');
  if(bridge.want)lines.push('A ponte levadiça está aberta. Há quem a salte, não façam isso.');
  lines.push(s.n+': a música que acompanha as tuas fugas.','Trânsito: obras em '+obras.length+' ruas da cidade. Procurem alternativas.','Previsão: '+SEASONS[season()].toLowerCase()+' na cidade, '+clockStr()+'.');
  radioSay(pick(lines))}
function updateRadio(dt){
  radio.textT-=dt;
  if(!P.car||P.car.boat&&false||state!=='play'){radio.next=0;return}
  radio.talkT-=dt;if(radio.talkT<=0){radio.talkT=R(18,28);radioLine()}
  const s=STATIONS[radio.st];if(!AC||muted||!s.bpm)return;
  const t=AC.currentTime,spb=60/s.bpm;if(radio.next<t)radio.next=t+.05;
  while(radio.next<t+.25){const d=radio.next-t,b=radio.beat++,f=k=>s.root*Math.pow(2,s.sc[((k%s.sc.length)+s.sc.length)%s.sc.length]/12+Math.floor(k/s.sc.length));
    tone(f(b%8<4?0:(b%8<6?3:2))/2,spb*.9,.035,s.w,d);
    if(radio.st!==1&&b%2===1)noise(.05,.05,6000);
    if(b%2===0&&Math.random()<.7)tone(f(RI(0,9))*2,spb*.8,.02,radio.st===1?'triangle':'square',d);
    radio.next+=spb/(radio.st===1?1:2)}
}

// ---------- graffiti ----------
let sprayT=0,sprayS=null;
function startSpray(s){if(s.done){note('Este já é teu.');return}sprayS=s;sprayT=1.6;noise(1.6,.12,3000)}
function updateSpray(dt){if(!sprayS)return;if(P.car||hyp(P.x-sprayS.x,P.y-sprayS.y)>40||P.dead){sprayS=null;return}sprayT-=dt;if(Math.random()<.6)part(sprayS.x+R(-8,8),sprayS.y+R(-8,8),0,0,.3,3,pick(['#ff4bd0','#7fd3ff','#ffc21a']),'spark');
  if(sprayT<=0){const s=sprayS;sprayS=null;s.done=true;stats.tags++;P.money+=200;
    let best=-1,bv=-1e9;GANGS.forEach((g,i)=>{if(!g.dead&&resp[i]>bv){bv=resp[i];best=i}});if(best>=0)resp[best]=Math.min(100,resp[best]+5);if(!GANGS[s.d].dead&&s.d!==best)resp[s.d]=Math.max(-100,resp[s.d]-2);
    const n=tagSites.filter(t=>t.done).length;note('Graffiti '+n+'/'+tagSites.length+(best>=0?' · respeito dos '+GANGS[best].n+' +5':''),'#ff9ae0');
    if(n===tagSites.length){P.money+=5000;msg('A CIDADE TEM A TUA ASSINATURA  +$5 000',3,'#ff9ae0');logEvent('Graffitis misteriosos cobrem os três bairros')}autoSave()}}

// ---------- parceiro ----------
let buddy=null,buddyDay=-1;
function hireBuddy(){if(P.money<500)return;P.money-=Math.round(500*talentPrice());const p=makePed(P.x+20,P.y,'buddy');p.keep=true;const [px,py]=resolveCircle(p.x,p.y,7);p.x+=px;p.y+=py;peds.push(p);buddy=p;
  dialog('buddy',['Tó Martelo, ao teu dispor.','Vou contigo para todo o lado. Se for preciso, disparo da janela.'])}
function buddyThreat(q){if(q.dead||q.role==='buddy'||q.stun>0)return false;if((q.role==='cop'||q.role==='swat'||q.role==='dog')&&stars()>0)return true;if(q.role==='soldier'&&(stars()>0||baseAlarm>0))return true;
  return (q.role==='gang'||q.role==='guard'||q.role==='boss'||q.role==='robber')&&q.hostile}
function updateBuddy(p,dt){
  if(P.dead||P.busted){p.dead=true;buddy=null;return}
  p.cool-=dt;let tg=null,bd=330;const from=P.car||p;
  for(const q of peds){if(!buddyThreat(q))continue;const d=hyp(q.x-from.x,q.y-from.y);if(d<bd&&losClear(from.x,from.y,q.x,q.y)){bd=d;tg=q}}
  if(P.car){p.boarded=false;p.inCar=true;p.x=P.car.x;p.y=P.car.y;if(tg&&p.cool<=0){const a=Math.atan2(tg.y-p.y,tg.x-p.x);const ox=p.x+Math.cos(a)*(P.car.w/2+6),oy=p.y+Math.sin(a)*(P.car.w/2+6);
      const sp=.12;bullets.push({k:'b',x:ox,y:oy,vx:Math.cos(a+R(-sp,sp))*720,vy:Math.sin(a+R(-sp,sp))*720,life:.7,dmg:6,by:true,own:'buddy',owner:p});noise(.08,.25,2600);p.cool=R(.35,.6)}return}
  if(p.inCar){p.inCar=false;p.x=P.x+18;p.y=P.y+4;const [px,py]=resolveCircle(p.x,p.y,7);p.x+=px;p.y+=py}
  const d=hyp(P.x-p.x,P.y-p.y);if(d>900){p.x=P.x+20;p.y=P.y;}
  if(tg){p.a=Math.atan2(tg.y-p.y,tg.x-p.x);if(p.cool<=0)npcShoot(p,p.a)}
  if(d>38){const a=Math.atan2(P.y-p.y,P.x-p.x);if(!tg)p.a=a;const sp=d>160?170:145;p.x+=Math.cos(a)*sp*dt;p.y+=Math.sin(a)*sp*dt;p.walk+=dt*sp*.13}
  const [px,py]=resolveCircle(p.x,p.y,7);p.x+=px;p.y+=py;
}
function buddyDied(p){if(p!==buddy)return;buddy=null;buddyDay=gameDay();note('O Tó Martelo caiu. Podes chamar outro amanhã.','#ff9a7a')}

// ---------- informador ----------
let intel=[],intelDay=-1;
function openInfo(){
  const day=gameDay(),cost=Math.round(1000*talentPrice());
  if(intelDay===day)return dialog('info',['Já te disse tudo o que sabia hoje. Volta amanhã.']);
  dialog('info',['Psst. Informação fresca custa '+fmt(cost)+'.','Um carro raro, uma carrinha cheia de dinheiro e alguém com a cabeça a prémio.'],[{t:'Pagar '+fmt(cost),dis:P.money<cost,fn:()=>{P.money-=cost;intelDay=day;spawnIntel();note('O Bufo marcou três alvos no teu mapa (azul)','#7fb6ff')}},{t:'Sair'}]);
}
function spawnIntel(){intel=[];
  let s=laneSpawn(900,1700,true)||laneSpawn(600,1800,false);if(s){const c=makeCar(pick(['esportivo','mota','pickup']),s.x,s.y,Math.atan2(DY[s.dir],DX[s.dir]),'#c0c0c0');c.rare=true;c.keep=true;c.label='Raro';cars.push(c);intel.push({k:'rare',e:c,t:400})}
  s=laneSpawn(900,1700,true)||laneSpawn(600,1800,false);if(s){const c=makeCar('van',s.x,s.y,Math.atan2(DY[s.dir],DX[s.dir]),'#2f5a3a');c.hp=c.maxhp=220;c.cash=true;c.keep=true;c.label='$$$';cars.push(c);intel.push({k:'cash',e:c,t:400})}
  const p=randWalk(900,1700);const t=makePed(p.x,p.y,'target');t.hp=120;t.keep=true;t.bounty=2500;peds.push(t);guardsAt(t.x,t.y,2,'guard').forEach(g=>{g.mission=false;g.keep=true});intel.push({k:'bounty',e:t,t:400});
}
function updateIntel(dt){for(const it of intel){it.t-=dt;const e=it.e;
  if(it.k==='cash'&&(e.dead||e.burning>0)&&!it.done){it.done=true;for(let i=0;i<5;i++)pickups.push({x:e.x+R(-40,40),y:e.y+R(-40,40),type:'cash',on:true,t:0,temp:40,amt:500});note('A carrinha largou o dinheiro!','#ffd66a')}
  if(it.k==='bounty'&&e.dead&&!it.done){it.done=true;P.money+=e.bounty;floatText(e.x,e.y,'Prémio +'+fmt(e.bounty),'#ffd66a')}
  if(it.k==='rare'&&P.car===e&&!it.done){it.done=true;note('Carro raro! Leva-o ao museu ao pé de casa','#ffd66a')}
  if(it.t<=0){e.keep=false}}
  intel=intel.filter(it=>it.t>0&&!it.done&&!it.e.dead&&!it.e.gone)}

// ---------- carros de assinatura ----------
const GANG_SIG=[{g:0,type:'van',name:'A Ferruginosa',col:'#8b3a0e',horn:[196,247,196,165],hp:1.5,max:1.15},{g:1,type:'esportivo',name:'Cristal',col:'#bfefff',horn:[880,1175,1568],hp:1.1,max:1.2},{g:2,type:'pickup',name:'A Raizona',col:'#2f5a1f',horn:[262,330,392,523],hp:1.6,max:1.1}];
function spawnSignature(s,d){const sg=GANG_SIG[d];if(!sg||GANGS[d].dead||cars.some(c=>c.sig&&c.sig.g===d))return false;const c=spawnCar(s,sg.type,'traffic',sg.col);c.gang=d;c.sig=sg;c.maxhp=c.hp=Math.round(c.maxhp*sg.hp);c.max*=sg.max;c.label=sg.name;return true}
function honk(){const c=P.car;if(!c)return;const notes=c.sig?c.sig.horn:[330,330];notes.forEach((f,i)=>tone(f,.18,.08,'square',i*.15));
  for(const p of peds)if(p.role==='civ'&&hyp(p.x-c.x,p.y-c.y)<160&&!p.inj){p.state='flee';p.flee={x:c.x,y:c.y};p.timer=1.5}}

// ---------- esconderijos ----------
function hideIn(s){
  if(stars()>0)for(const p of peds)if((p.role==='cop'||p.role==='swat'||p.role==='dog')&&!p.dead&&hyp(p.x-P.x,p.y-P.y)<260&&losClear(p.x,p.y,P.x,P.y)){note('Estão a ver-te! Não te podes esconder agora.','#ff9a7a');return}
  if(stars()>0)for(const c of cars)if((c.role==='police'||c.role==='swat')&&hyp(c.x-P.x,c.y-P.y)<300&&losClear(c.x,c.y,P.x,P.y)){note('Estão a ver-te! Não te podes esconder agora.','#ff9a7a');return}
  P.hidden={x:s.x,y:s.y};note('Escondido. Mexe-te ou carrega em E para sair.','#9cc4ff');tone(200,.15,.08,'triangle')}
function unhide(){if(!P.hidden)return;P.hidden=null;P.x+=R(-1,1)*4;P.y+=22;const [px,py]=resolveCircle(P.x,P.y,7);P.x+=px;P.y+=py}
let garageHideT=0;
function updateHiding(dt){if(P.car&&stars()>0&&stars()<=3&&hyp(P.car.x-garageSite.x,P.car.y-garageSite.y)<70&&Math.abs(P.car.fs)<40&&now-lastSeen>2){garageHideT+=dt;if(garageHideT>2){garageHideT=0;heat=recorded>0?20:0;note('Escondeste o carro na garagem. A polícia desistiu.','#7ee36a')}}else garageHideT=0}

// ---------- combustível ----------
function updateFuel(){if(!settings.fuel||!P.car||P.car.boat)return;const c=P.car;for(const s of fuelSites){if(hyp(s.x-c.x,s.y-c.y)<60&&Math.abs(c.fs)<40&&c.fuel<.98){const cost=Math.round((1-c.fuel)*150*talentPrice());if(P.money<cost){if(Math.random()<.01)note('Não tens dinheiro para atestar');return}P.money-=cost;c.fuel=1;note('Depósito cheio  -'+fmt(cost),'#7ee36a');tone(500,.2,.08,'triangle')}}}

// ---------- barcos e guarda costeira ----------
function updateDocks(){for(const d of docks){if(cars.some(c=>c.boat&&!c.dead&&hyp(c.x-d.bx,c.y-d.by)<160))continue;if(onScreen(d.bx,d.by,60)&&hyp(P.x-d.bx,P.y-d.by)<900)continue;if(hyp(P.x-d.bx,P.y-d.by)>2600)continue;
  const b=makeCar(Math.random()<.6?'barco':'motaagua',d.bx,d.by,Math.PI/2);b.keep=true;cars.push(b)}}
function waterAt(x,y){const t=tileAt(x,y);return t===WATER||t===BRIDGE}
function spawnCoast(){const o=me();for(let i=0;i<30;i++){const a=R(0,TAU),r=R(500,800),x=o.x+Math.cos(a)*r,y=o.y+Math.sin(a)*r;if(!waterAt(x,y)||!waterAt(x+20,y)||!waterAt(x-20,y)||onScreen(x,y,40))continue;
  const c=makeCar('lancha',x,y,Math.atan2(o.y-y,o.x-x));c.driver='npc';c.role='coast';c.siren=1;cars.push(c);return}}
function boatChase(c,dt){
  const tg=(stars()>0&&P.car&&P.car.boat)?me():null;
  if(!tg){c.thr=.4;c.steer=Math.sin(now+c.x)*.3;if(!onScreen(c.x,c.y,200)&&hyp(c.x-P.x,c.y-P.y)>1400)c.gone=true}
  else{const d=hyp(tg.x-c.x,tg.y-c.y);steerTo(c,tg.x+(tg.vx||0)*.3,tg.y+(tg.vy||0)*.3,d<90?.2:1);c.hand=false;
    c.cool-=dt;if(d<320&&c.cool<=0&&losClear(c.x,c.y,tg.x,tg.y)){const a=Math.atan2(tg.y-c.y,tg.x-c.x);bullets.push({k:'b',x:c.x+Math.cos(a)*20,y:c.y+Math.sin(a)*20,vx:Math.cos(a+R(-.1,.1))*720,vy:Math.sin(a+R(-.1,.1))*720,life:.6,dmg:7,by:false,owner:c});c.cool=1.1;noise(.1,.3*vol(c.x,c.y),2400)}}
  const ax=c.x+Math.cos(c.a)*55,ay=c.y+Math.sin(c.a)*55;if(!waterAt(ax,ay)){const l=waterAt(c.x+Math.cos(c.a-.8)*55,c.y+Math.sin(c.a-.8)*55);c.steer=l?-1:1;c.thr=Math.min(c.thr,.5)}
}

// ---------- avioneta ----------
function planeStep(c,dt){
  if(c.alt<=0){
    if((c.driver==='player'||c.driver==='p2')&&c.thr>0&&c.fs>400&&!c.dead){const t=tileAt(c.x,c.y);if(t===ROAD||t===LOT||t===BRIDGE){c.alt=.02;if(c.driver==='player'){stats.flights++;msg('DESCOLAGEM!',1.4,'#7fd3ff')}}}
    return false}
  if(c.burning>0||c.dead){c.alt-=dt*.6}
  const ctrl=c.driver==='player'||c.driver==='p2';
  if(ctrl){c.fs=clamp(c.fs+(c.thr>0?220:c.thr<0?-200:-25)*dt,0,720);c.a+=c.steer*1.5*dt}
  else c.fs=Math.max(0,c.fs-35*dt);
  if(c.fs>=330&&(!ctrl||c.thr>=0)&&!c.dead)c.alt=Math.min(1,c.alt+dt*.45);else c.alt-=dt*(c.fs<330?.4:.32);
  c.vx=Math.cos(c.a)*c.fs;c.vy=Math.sin(c.a)*c.fs;c.x+=c.vx*dt;c.y+=c.vy*dt;
  if(c.x<60||c.x>WORLD-60||c.y<60||c.y>WORLD-60){c.a+=Math.PI*dt*1.2;c.x=clamp(c.x,40,WORLD-40);c.y=clamp(c.y,40,WORLD-40)}
  if(Math.random()<.4)part(c.x-Math.cos(c.a)*30,c.y-Math.sin(c.a)*30,R(-10,10),R(-10,10),.6,R(2,4),'rgba(240,240,240,.6)','smoke');
  c.cool-=dt;
  if(c.alt<=0){c.alt=0;const t=tileAt(c.x,c.y),ok=(t===ROAD||t===LOT||t===BRIDGE)&&c.fs<380&&!c.dead;
    if(ok){c.fs*=.8;noise(.3,.4,500);if(c.driver==='player'){if(!c.landed){c.landed=true;P.money+=500;msg('ATERRAGEM PERFEITA  +$500',2,'#7ee36a')}else note('Aterraste.','#7ee36a')}}
    else if(t===WATER){sinkCar(c);return true}
    else{c.byPlayer=c.byPlayer||c.driver==='player';c.burning=0;explodeCar(c);return true}}
  return true;
}

// ---------- reboque ----------
const TOW_PRICE={sedan:500,compacto:400,van:600,esportivo:1500,pickup:700,taxi:500,policia:1200,swat:2500,ambulancia:900,bombeiros:1400,mota:350,autocarro:1800,camiao:1500,tanque:6000,reboque:800,prisional:1600,militar:2200,aviao:4000};
function toggleTow(c){
  if(c.tow){c.tow.towedBy=null;c.tow=null;note('Carro solto','#9cc4ff');return}
  const rx=c.x-Math.cos(c.a)*(c.l/2+20),ry=c.y-Math.sin(c.a)*(c.l/2+20);let best=null,bd=55;
  for(const o of cars){if(o===c||o.dead||o.boat||o.plane||o.driver||o.towedBy||o.type==='tanque')continue;const d=hyp(o.x-rx,o.y-ry);if(d<bd){bd=d;best=o}}
  if(!best){note('Não há nenhum carro vazio atrás do reboque','#ff9a7a');return}
  c.tow=best;best.towedBy=c;best.vx=best.vy=0;note(CNAME[best.type]+' preso. Leva-o ao desmanche para o vender','#7ee36a');tone(300,.2,.08,'square')}
function updateTow(){const c=P.car;if(!c||!c.tow)return;if(hyp(c.x-chopSite.x,c.y-chopSite.y)<110&&Math.abs(c.fs)<90){const t=c.tow,v=Math.round((TOW_PRICE[t.type]||500)*(t.hp/t.maxhp*.5+.5));P.money+=v;t.towedBy=null;c.tow=null;t.gone=true;floatText(c.x,c.y,'Vendido +'+fmt(v),'#ffd66a');tone(500,.2,.1,'sawtooth')}}

// ---------- talentos e experiência ----------
const talents={cond:0,tiro:0,res:0,lab:0};const TALENT_INFO={cond:['Condução','mais aderência e fugas mais rápidas'],tiro:['Tiro','mais dano e mais pontaria'],res:['Resistência','+25 de saúde máxima por nível'],lab:['Lábia','subornos, compras e reparações mais baratos']};
const prog={xp:0,lvl:1,pts:0};
const nextXP=()=>300+prog.lvl*250;
function gainXP(v){if(mp.on||survival||!(v>0))return;prog.xp+=v;while(prog.xp>=nextXP()){prog.xp-=nextXP();prog.lvl++;prog.pts++;msg('NÍVEL '+prog.lvl+'!',2,'#c49aff');note('Tens um ponto de talento. Usa-o na pausa (P).','#c49aff')}}
function applyTalents(){P.maxhp=100+25*talents.res;P.hp=Math.min(P.hp,P.maxhp)}
function spendTalent(k){if(prog.pts<=0||talents[k]>=3)return;prog.pts--;talents[k]++;applyTalents();if(k==='res')P.hp=P.maxhp;tone(700,.1,.1,'triangle');autoSave()}
const talentGrip=c=>c.driver==='player'?1+.12*talents.cond:1;
const talentDmg=()=>1+.15*talents.tiro;
const talentSpread=()=>1-.2*talents.tiro;
const talentPrice=()=>1-.15*talents.lab;
const talentEscape=()=>1+.2*talents.cond;

// ---------- desafios diários ----------
const CHAL=[{k:'jumps',t:'Salta 3 vezes com o carro',n:3},{k:'wrecked',t:'Destrói 5 veículos',n:5},{k:'fares',t:'Faz 3 corridas de táxi',n:3},{k:'driftT',t:'Derrapa durante 20 segundos',n:20},{k:'escapes',t:'Foge à polícia depois de ter 3 estrelas',n:1},
  {k:'gangKills',t:'Elimina 10 membros de gangues',n:10},{k:'stolen',t:'Rouba 6 veículos',n:6},{k:'races',t:'Ganha uma corrida de rua',n:1},{k:'flights',t:'Levanta voo na avioneta',n:1},{k:'tags',t:'Pinta 2 graffitis',n:2},
  {k:'bridgeJumps',t:'Salta a ponte levadiça aberta',n:1},{k:'heroes',t:'Trava um assalto na rua',n:1},{k:'jobs',t:'Completa 2 trabalhos rápidos',n:2},{k:'saved',t:'Socorre 2 feridos de ambulância',n:2}];
const chal={day:-1,list:[]};
function rollChallenges(){chal.day=gameDay();const pool=CHAL.slice().sort(()=>Math.random()-.5).slice(0,3);chal.list=pool.map(c=>({k:c.k,t:c.t,n:c.n,base:stats[c.k]||0,done:false}))}
function chalProgress(c){return Math.min(c.n,(stats[c.k]||0)-c.base)}
function updateChallenges(){if(mp.on||survival)return;if(chal.day!==gameDay()){rollChallenges();if(state==='play'&&now>5)note('Novos desafios do dia (ver na pausa)','#c49aff')}
  for(const c of chal.list)if(!c.done&&chalProgress(c)>=c.n){c.done=true;P.money+=1500;gainXP(300);msg('DESAFIO CUMPRIDO  +$1 500',2.2,'#c49aff');note(c.t,'#c49aff');autoSave()}}

// ---------- colecção (museu) ----------
const COLLECT=Object.keys(CT).filter(t=>!CT[t].boat&&!CT[t].nocol).concat(['sig0','sig1','sig2']);
const collection=new Set();
const colName=k=>k.startsWith('sig')?GANG_SIG[+k[3]].name:CNAME[k];
function openMuseum(){
  const c=P.car;
  if(c){const key=c.sig?'sig'+c.sig.g:c.type;if(c.boat)return note('Barcos não cabem no museu');
    if(collection.has(key))return dialog('museum',['Já tens um '+colName(key).toLowerCase()+' em exposição.']);
    return dialog('museum',['Expor o '+colName(key).toLowerCase()+' no museu?','Fica lá para sempre: não o voltas a conduzir.'],[{t:'Expor',fn:()=>{collection.add(key);c.driver=null;P.car=null;P.x=museumSite.x+20;P.y=museumSite.y;const [px,py]=resolveCircle(P.x,P.y,7);P.x+=px;P.y+=py;c.gone=true;
      const n=collection.size;let bonus=0;if(n===5)bonus=5000;else if(n===10)bonus=10000;else if(n===COLLECT.length)bonus=25000;else bonus=500;P.money+=bonus;msg('TROFÉU '+n+'/'+COLLECT.length+'  +'+fmt(bonus),2.4,'#c9a227');autoSave()}},{t:'Agora não'}])}
  dialog('museum',['Colecção: '+collection.size+'/'+COLLECT.length+' veículos.','Em exposição: '+(collection.size?[...collection].map(colName).join(', '):'nada ainda')+'.','Traz um veículo que ainda não tenhas e entra com ele aqui. Prémios aos 5, aos 10 e com a colecção completa.']);
}

// ---------- armeiro ----------
function openArms(){const k=talentPrice();const items=[['Bastão',300,()=>{P.ammo[8]=1;P.w=8}],['Taser (8 cargas)',500,()=>{P.ammo[9]+=8;P.w=9}],['Pistola de pregos (80)',800,()=>{P.ammo[10]+=80;P.w=10}],['Minas (4)',1200,()=>{P.ammo[11]+=4;P.w=11}],
  ['Pistola (48)',400,()=>{P.ammo[1]+=48;P.w=1}],['Submetralhadora (120)',900,()=>{P.ammo[2]+=120;P.w=2}],['Colete',600,()=>{P.armor=100}]];
  dialog('arms',['O que vai ser? Tens '+fmt(P.money)+'.'],items.map(([n,p,fn])=>{const c=Math.round(p*k);return {t:n+' · '+fmt(c),dis:P.money<c,fn:()=>{P.money-=c;fn();tone(800,.08,.1,'triangle');note(n+' comprado','#ffd66a');setTimeout(openArms,40)}}}).concat([{t:'Sair'}]))}

// ---------- corridas ----------
function openRace(s){const d=s.d,bet=[500,1000,2000][d];
  if(M)return dialog('racer',['Primeiro acaba o que estás a fazer.']);
  dialog('racer',['Corrida do '+DNAME[d]+'. Os pilotos: '+RACERS[d].join(', ')+'.','A aposta é de '+fmt(bet)+'. Quem ganha leva o triplo'+(isNight()?', e de noite há bónus':'')+'.',raceWins[d]?'Já és campeão deste bairro, mas o dinheiro também conta.':'Ganha as três e és campeão da cidade.'],
    [{t:'Apostar '+fmt(bet),dis:P.money<bet,fn:()=>{P.money-=bet;const m=tRua(d);m.giver=-1;startM(m)}},{t:'Agora não'}],null,'Corrida do '+DNAME[d])}

// ---------- interacções ----------
function extraInteract(s){
  if(s.type==='station'&&!P.car&&lobsDeal&&!ending&&!M){startM(tTestemunha());return true}
  if(!P.car){
    switch(s.type){
      case 'metro':openMetro(s);return true;
      case 'press':openPress();return true;
      case 'heist':openHeist();return true;
      case 'info':openInfo();return true;
      case 'arms':openArms();return true;
      case 'museum':openMuseum();return true;
      case 'race':openRace(s);return true;
      case 'tag':if(s.done)return false;startSpray(s);return true;
      case 'hide':hideIn(s);return true;
    }
  }else{if(s.type==='museum'){openMuseum();return true}}
  return false;
}
function extraPrompt(s,k){
  if(s.type==='station'&&lobsDeal&&!ending&&!P.car)return k+': testemunhar contra o Vasco Agulha';
  if(!P.car){
    switch(s.type){
      case 'metro':return k+': apanhar o metro ('+s.name+')';
      case 'press':return k+': falar com a jornalista';
      case 'heist':return k+': planear o golpe do século';
      case 'info':return k+': falar com o Bufo';
      case 'arms':return k+': loja do armeiro';
      case 'museum':return k+': ver a colecção do museu';
      case 'race':return k+': corrida ilegal do '+DNAME[s.d];
      case 'tag':return s.done?'Graffiti teu':k+': pintar um graffiti';
      case 'hide':return k+': esconder-te no contentor';
      case 'dock':return 'Cais: entra num barco';
      case 'fuel':return settings.fuel?'Bomba de gasolina':'';
    }
  }else{
    if(s.type==='museum')return k+': expor este veículo no museu';
    if(s.type==='fuel'&&settings.fuel)return 'Pára aqui para atestar';
  }
  return null;
}
function homeExtras(ch){
  if(!buddy&&buddyDay!==gameDay())ch.push({t:'Chamar o Tó Martelo · '+fmt(Math.round(500*talentPrice())),dis:P.money<500,fn:hireBuddy});
  if(flashAvailable())ch.push({t:'Recordar: '+FLASH[flashDone].title,fn:()=>setTimeout(playFlash,40)});
  if(broAvailable())ch.push({t:'Mensagem do Duarte',fn:()=>setTimeout(openBro,40)});
}
function onEnterCar(c){if(c.boat||c.plane||!P.car)return;if(radio.st<3&&radio.textT<=0)radioSay(STATIONS[radio.st].n+' · R muda de estação')}
function onExitCar(c){}
function onPlayerDown(kind){if(buddy){buddy.dead=true;buddy=null}if(survival&&!survival.over){survival.over=true;const t=survival.t,best=Math.max(t,store.get('asfalto_surv_best')||0);store.set('asfalto_surv_best',best);
  setTimeout(()=>showModeEnd('Fim da sobrevivência',(kind==='dead'?'Caíste':'Foste preso')+' ao fim de '+fmtTime(t)+'.','Melhor tempo: '+fmtTime(best)+' · Abates: '+stats.kills+' · Carros destruídos: '+stats.wrecked),1200)}}
const fmtTime=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function showModeEnd(title,p,small){const el=document.getElementById('end');document.getElementById('endT').textContent=title;document.getElementById('endP').textContent=p;document.getElementById('endS').textContent=small;
  const b=document.getElementById('bEnd');b.textContent='Voltar ao menu';b.dataset.reload='1';state='dialog';dlgResume='play';el.hidden=false;b.focus()}

// ---------- gravação ----------
function extraSave(){return {tal:talents,prog,ch:choices,ca:copAngry,cat:copAngryTold,pj:pressJobs,pp:pressPending,bs:broStage,bn:broNext,fd:flashDone,hd:heistDone,rw:raceWins,tags:tagSites.filter(t=>t.done).map(t=>t.id),
  col:[...collection],chal,ld:lobsDeal,arr:GANGS.map(g=>!!g.arrested),bd:buddyDay,id:intelDay,cams:cams.map(c=>c.dead?1:0).join('')}}
function extraLoad(x){try{
  if(x.tal)Object.assign(talents,x.tal);if(x.prog)Object.assign(prog,x.prog);if(x.ch)Object.assign(choices,x.ch);copAngry=!!x.ca;copAngryTold=!!x.cat;pressJobs=x.pj||0;pressPending=x.pp||0;broStage=x.bs||0;broNext=x.bn||1;flashDone=x.fd||0;heistDone=!!x.hd;
  if(x.rw)raceWins=x.rw.slice();if(x.tags)for(const id of x.tags)if(tagSites[id])tagSites[id].done=true;if(x.col)x.col.forEach(k=>collection.add(k));if(x.chal&&x.chal.list){chal.day=x.chal.day;chal.list=x.chal.list}
  lobsDeal=!!x.ld;if(x.arr)x.arr.forEach((v,i)=>GANGS[i].arrested=v);buddyDay=x.bd!=null?x.bd:-1;intelDay=x.id!=null?x.id:-1;if(x.cams)for(let i=0;i<cams.length;i++)cams[i].dead=x.cams[i]==='1';applyTalents()}catch(e){}}

// ---------- repetição e modo foto ----------
const replay={buf:[],t:0,on:false,i:0,acc:0};
const CAR_KEYS=['type','x','y','a','color','dead','air','airMax','l','w','fs','thr','hand','tur','alt','plane','boat','gang','role','rb','driver','fireSvc','siren','flat','burning','sig','label','dmg','lost','upg'];
const PED_KEYS=['x','y','a','walk','color','hair','skin','role','weapon','inj','arm','shield','dead','boarded','stun','patrol'];
function snap(o,keys){const r={};for(const k of keys)r[k]=o[k];return r}
function recordFrame(dt){replay.acc+=dt;if(replay.acc<1/20)return;replay.acc=0;
  const o=me(),vis=c=>hyp(c.x-o.x,c.y-o.y)<1100;
  const f={cam:{x:cam.x,y:cam.y,z:zoom},cars:[],peds:[],bul:[],parts:[],P:{x:P.x,y:P.y,a:P.a,walk:P.walk,car:P.car?cars.indexOf(P.car):-1,dead:P.dead,busted:P.busted,w:P.w},heli:heli?{x:heli.x,y:heli.y,a:heli.a,rot:heli.rot,down:heli.down,light:{x:heli.light.x,y:heli.light.y}}:null};
  for(const c of cars)if(vis(c)){const s=snap(c,CAR_KEYS);s.dmg=c.dmg.slice();s.lost=c.lost.slice();if(c.trailer)s.trailer={x:c.trailer.x,y:c.trailer.y,a:c.trailer.a,l:c.trailer.l,w:c.trailer.w};s.idx=cars.indexOf(c);f.cars.push(s)}
  for(const p of peds)if(!p.dead&&vis(p))f.peds.push(snap(p,PED_KEYS));
  for(const b of bullets)if(vis(b))f.bul.push({k:b.k,x:b.x,y:b.y,vx:b.vx,vy:b.vy,z:b.z||0});
  for(let i=Math.max(0,parts.length-160);i<parts.length;i++){const p=parts[i];if(vis(p))f.parts.push({x:p.x,y:p.y,vx:0,vy:0,life:p.life,max:p.max,s:p.s,c:p.c,type:p.type})}
  replay.buf.push(f);if(replay.buf.length>200)replay.buf.shift()}
let replaySaved=null;
function startReplay(){if(replay.buf.length<20||state!=='play')return;replay.on=true;replay.i=0;replay.acc=0;state='replay';releaseInput()}
function stopReplay(){replay.on=false;state='play'}
function renderReplay(dt){
  replay.acc+=dt*10;while(replay.acc>=1){replay.acc-=1;replay.i++}
  if(replay.i>=replay.buf.length){stopReplay();return}
  const f=replay.buf[replay.i];
  const save={cars,peds,bullets,parts,heli,px:P.x,py:P.y,pa:P.a,pw:P.walk,pcar:P.car,pdead:P.dead,pbust:P.busted,camx:cam.x,camy:cam.y,z:zoom,hid:P.hidden};
  cars=f.cars.map(c=>Object.assign({mission:false,cool:0,trailer:null},c));peds=f.peds;bullets=f.bul;parts=f.parts;heli=f.heli;
  P.x=f.P.x;P.y=f.P.y;P.a=f.P.a;P.walk=f.P.walk;P.dead=f.P.dead;P.busted=f.P.busted;P.hidden=null;P.car=f.P.car>=0?(cars.find(c=>c.idx===f.P.car)||null):null;
  cam.x=f.cam.x;cam.y=f.cam.y;zoom=f.cam.z;
  hudMode='replay';try{render()}finally{hudMode=null;
    cars=save.cars;peds=save.peds;bullets=save.bullets;parts=save.parts;heli=save.heli;P.x=save.px;P.y=save.py;P.a=save.pa;P.walk=save.pw;P.car=save.pcar;P.dead=save.pdead;P.busted=save.pbust;cam.x=save.camx;cam.y=save.camy;zoom=save.z;P.hidden=save.hid}
}
let hudMode=null;
const photo={on:false,x:0,y:0,z:1};
function startPhoto(){if(state!=='play')return;photo.on=true;photo.x=cam.x;photo.y=cam.y;photo.z=zoom;state='photo';releaseInput();document.getElementById('photoBar').hidden=false}
function stopPhoto(){photo.on=false;state='play';document.getElementById('photoBar').hidden=true}
function updatePhoto(dt){const s=520/photo.z*dt;if(keys.KeyW||keys.ArrowUp)photo.y-=s;if(keys.KeyS||keys.ArrowDown)photo.y+=s;if(keys.KeyA||keys.ArrowLeft)photo.x-=s;if(keys.KeyD||keys.ArrowRight)photo.x+=s;
  if(keys.Equal||keys.NumpadAdd)photo.z=Math.min(2.5,photo.z*(1+dt));if(keys.Minus||keys.NumpadSubtract)photo.z=Math.max(.3,photo.z*(1-dt));
  photo.x=clamp(photo.x,0,WORLD);photo.y=clamp(photo.y,0,WORLD);cam.x=photo.x;cam.y=photo.y;zoom=photo.z}
function savePhoto(){try{const a=document.createElement('a');a.download='asfalto-quente-foto.png';a.href=cv.toDataURL('image/png');document.body.appendChild(a);a.click();a.remove();note('Foto guardada','#7ee36a')}catch(e){note('Não foi possível guardar a foto neste navegador','#ff9a7a')}}

// ---------- sobrevivência ----------
function startSurvival(){survival={t:0,over:false};P.money=0;P.debt=0;ending='A';P.ammo=freshAmmo();P.ammo[1]=120;P.ammo[2]=400;P.ammo[3]=40;P.ammo[5]=10;P.ammo[7]=6;P.armor=100;P.w=2;
  const sp=randWalk(0,3000,{x:WORLD/2,y:WORLD/2});P.x=sp.x;P.y=sp.y;heat=420;lastSeen=now;msg('SOBREVIVE!',2.4,'#ff4b3a');note('A polícia não pára de chegar e fica cada vez pior. Quanto tempo aguentas?','#ffb0a0')}
function updateSurvival(dt){if(!survival||survival.over)return;if(P.dead||P.busted)return;survival.t+=dt;heat=Math.max(heat,Math.min(1550,420+survival.t*7));lastSeen=now;
  if(Math.random()<dt/25)pickups.push({x:P.x+R(-300,300),y:P.y+R(-300,300),type:pick(['health','armor','smg','shot','rocket','gren']),on:true,t:0,temp:30})}

// ---------- 2 jogadores ----------
const keys2={};
const P2KEYS=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ControlRight','Numpad0','Period','Enter','NumpadEnter','Slash','ShiftRight'];
function startMP(vs){mp.on=true;mp.vs=vs;mp.t=vs?180:0;mp.arrest=0;mp.over=false;P.debt=0;ending='A';
  if(!vs){P.money=2000;P.ammo[2]=200;P.w=2}
  const a=R(0,TAU);P2.alive=true;P2.hp=100;P2.x=P.x+Math.cos(a)*40;P2.y=P.y+Math.sin(a)*40;const [px,py]=resolveCircle(P2.x,P2.y,7);P2.x+=px;P2.y+=py;
  if(vs){const s=laneSpawn(350,600,false);if(s){const c=makeCar('policia',s.x,s.y,Math.atan2(DY[s.dir],DX[s.dir]));c.driver='p2';c.keep=true;cars.push(c);P2.car=c;P2.x=c.x;P2.y=c.y}
    const s2=laneSpawn(40,200,false);if(s2){const c=makeCar('esportivo',s2.x,s2.y,Math.atan2(DY[s2.dir],DX[s2.dir]),'#e8262b');cars.push(c);c.keep=true}
    msg('POLÍCIA CONTRA LADRÃO',2.4,'#9cc4ff');note('J1 (ladrão): foge 3 minutos ou afasta-te muito. J2 (polícia): apanha-o!','#fff')}
  else{msg('COOPERAÇÃO',2,'#7ee36a');note('J2: setas, Ctrl direito dispara, Enter entra nos carros','#fff')}}
function p2Hurt(d){if(!P2.alive)return;P2.hp-=d;blood(P2.x,P2.y,4);if(P2.hp<=0){P2.alive=false;P2.deadT=4;if(P2.car){P2.car.driver=null;P2.car=null}decal({type:'body',x:P2.x,y:P2.y,a:P2.a,c:'#4a8bff',h:'#1a1a1a',r:12});note('O jogador 2 caiu','#ff9a7a')}}
function p2Controls(c){if(state!=='play'){c.thr=0;c.steer=0;c.hand=true;return}c.thr=(keys2.ArrowUp?1:0)-(keys2.ArrowDown?1:0);c.steer=(keys2.ArrowRight?1:0)-(keys2.ArrowLeft?1:0);c.hand=!!keys2.ShiftRight}
function p2Toggle(){if(!mp.on||!P2.alive||state!=='play')return;
  if(P2.car){const c=P2.car;if(Math.abs(c.fs)>220)return;const sp=exitSpot(c);if(sp){c.driver=null;P2.car=null;P2.x=sp[0];P2.y=sp[1]}return}
  let bc=null,bd=46;for(const c of cars){if(c.dead||c.burning||c===P.car||c.towedBy)continue;const d=hyp(c.x-P2.x,c.y-P2.y)-c.l*.25-(c.boat?26:0);if(d<bd){bd=d;bc=c}}
  if(!bc)return;if(bc.driver==='npc'){if(Math.abs(bc.fs)>100)return;ejectDriver(bc,true)}bc.driver='p2';bc.ai=null;bc.role=null;P2.car=bc;tone(260,.08,.1,'square')}
function p2Target(){const o=P2.car||P2;let best=null,bd=360;
  if(mp.vs){if(!P.dead&&hyp(P.x-o.x,P.y-o.y)<bd)return me();return null}
  for(const q of peds){if(!buddyThreat(q))continue;const d=hyp(q.x-o.x,q.y-o.y);if(d<bd&&losClear(o.x,o.y,q.x,q.y)){bd=d;best=q}}return best}
function updateP2(dt){
  if(!mp.on)return;
  if(!P2.alive){P2.deadT-=dt;if(P2.deadT<=0){const sp=randWalk(mp.vs?450:80,mp.vs?700:200,P);P2.x=sp.x;P2.y=sp.y;P2.hp=100;P2.alive=true;if(mp.vs){const s=laneSpawn(0,200,false,P2);if(s){const c=makeCar('policia',s.x,s.y,Math.atan2(DY[s.dir],DX[s.dir]));c.driver='p2';c.keep=true;cars.push(c);P2.car=c}}}return}
  P2.cool-=dt;if(P2.stun>0){P2.stun-=dt;return}
  const fire=keys2.ControlRight||keys2.Numpad0||keys2.Period;
  if(P2.car){const c=P2.car;if(c.dead){P2.car=null;p2Hurt(60);return}P2.x=c.x;P2.y=c.y;P2.a=c.a;P2.vx=c.vx;P2.vy=c.vy;
    if(fire&&P2.cool<=0){const t=p2Target();const a=t?Math.atan2(t.y-c.y,t.x-c.x):c.a+Math.PI/2;fireWeapon(mp.vs?1:2,c.x+Math.cos(a)*(c.w/2+4),c.y+Math.sin(a)*(c.w/2+4),a,true,'p2');P2.cool=mp.vs?.45:.13}
  }else{
    let ix=(keys2.ArrowRight?1:0)-(keys2.ArrowLeft?1:0),iy=(keys2.ArrowDown?1:0)-(keys2.ArrowUp?1:0);const m=hyp(ix,iy);if(m>1){ix/=m;iy/=m}
    P2.vx=ix*155;P2.vy=iy*155;P2.x+=P2.vx*dt;P2.y+=P2.vy*dt;const [px,py]=resolveCircle(P2.x,P2.y,7);P2.x+=px;P2.y+=py;if(m>.1){P2.a=Math.atan2(iy,ix);P2.walk+=dt*16}
    if(fire&&P2.cool<=0){const t=p2Target();const a=t?Math.atan2(t.y-P2.y,t.x-P2.x):P2.a;P2.a=a;fireWeapon(mp.vs?1:2,P2.x,P2.y,a,true,'p2');P2.cool=mp.vs?.4:.11}
    for(const c of cars){if(c.dead||c===P2.car)continue;const sp=hyp(c.vx,c.vy);if(sp>150&&hyp(c.x-P2.x,c.y-P2.y)<c.l/2+8){p2Hurt(sp*.05);P2.x+=(P2.x-c.x)*.3;P2.y+=(P2.y-c.y)*.3}}
  }
  const d=hyp(P2.x-me().x,P2.y-me().y);
  if(!mp.vs&&d>1500&&!P2.car){const sp=randWalk(60,180,P);P2.x=sp.x;P2.y=sp.y;note('O jogador 2 foi trazido para perto','#9cc4ff')}
  if(mp.vs&&!mp.over&&state==='play'){mp.t-=dt;
    let close=false;if(!P.car&&!P2.car&&d<20)close=true;if(P.car&&Math.abs(P.car.fs)<40&&d<70)close=true;if(!P.car&&P2.car&&d<40&&Math.abs(P2.car.fs)<60)close=true;
    mp.arrest=close?mp.arrest+dt:Math.max(0,mp.arrest-dt);
    if(mp.arrest>(P.car?2:1.2)||P.dead)vsEnd(false,P.dead?'O ladrão caiu.':'O polícia algemou o ladrão!');
    else if(mp.t<=0)vsEnd(true,'O ladrão aguentou 3 minutos.');else if(d>1700)vsEnd(true,'O ladrão despistou o polícia.')}
}
function vsEnd(robber,why){mp.over=true;setTimeout(()=>showModeEnd(robber?'Vitória do ladrão (J1)':'Vitória do polícia (J2)',why,'Tempo jogado: '+fmtTime(180-Math.max(0,mp.t))),600)}

// ---------- ciclo ----------
let lastDay=-1;
function updateExtras(dt){
  if(state!=='play')return;
  const day=gameDay();if(day!==lastDay){if(lastDay>=0)note('Novo dia · '+SEASONS[season()],'#ffd66a');lastDay=day;rollObras()}
  updateBridge(dt);updateTrain(dt);updateBlackout(dt);updateEvents(dt);updateDetective();updateRadio(dt);updateSpray(dt);updateIntel(dt);updateHiding(dt);updateFuel();updateTow();updateChallenges();updateSurvival(dt);updateP2(dt);
  if(Math.random()<dt)updateDocks();
  if(!cars.some(c=>c.plane&&!c.dead)&&hyp(P.x-PLANE_SPOT.x,P.y-PLANE_SPOT.y)<2600&&!onScreen(PLANE_SPOT.x,PLANE_SPOT.y,80)){const pl=makeCar('aviao',PLANE_SPOT.x,PLANE_SPOT.y,Math.PI/2);pl.keep=true;cars.push(pl)}
  for(const c of cars){if(c.driver==='npc'&&c.role==='traffic'&&c.thr>0&&Math.abs(c.fs)<6){c.stk=(c.stk||0)+dt;if(c.stk>6&&!onScreen(c.x,c.y,80))c.gone=true}else c.stk=0}
  recordFrame(dt);
}
