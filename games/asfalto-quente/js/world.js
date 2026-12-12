// ===== mundo: polícia, população, colisões, projéteis, tempo, sistemas =====
let clock=9*60,raining=false,rainAmt=0,weatherT=150,combo=0,comboT=0,frenzy=null,roadblockT=0,lastIncomeH=9;
let weather='sol',fogAmt=0,snowAmt=0,blackout=0,recorded=0;
const SEASONS=['Primavera','Verão','Outono','Inverno'];
const gameDay=()=>Math.floor(clock/1440),season=()=>gameDay()%4;
function setWeather(w){weather=w;raining=w==='chuva';
  if(w==='chuva')note('Começou a chover. A estrada escorrega.','#9cc4ff');else if(w==='nevoeiro')note('Nevoeiro cerrado. Vê-se mal, para todos.','#cfd6de');else if(w==='neve')note('Está a nevar! Cuidado nas curvas.','#e6f0ff')}
function rollWeather(){const s=season(),r=Math.random();
  const table=[[['sol',.6],['chuva',.4]],[['sol',.9],['chuva',.1]],[['sol',.4],['chuva',.3],['nevoeiro',.3]],[['sol',.35],['neve',.4],['nevoeiro',.15],['chuva',.1]]][s];
  let acc=0;for(const [w,p] of table){acc+=p;if(r<acc)return w}return 'sol'}
const roadblocks=[],spikes=[],stuntDone=new Set(),garage=[null,null,null];
const upgradesUnlocked={};
const clockStr=()=>{const m=Math.floor(clock)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
function darkness(){const h=(clock%1440)/60;if(h>=20||h<5)return 1;if(h<7)return 1-(h-5)/2;if(h>=18)return (h-18)/2;return 0}
const isNight=()=>darkness()>.5;
const mult=()=>Math.min(8,1+Math.floor(combo/3));

function score(base,x,y,label){
  const v=Math.round(base*mult());P.money+=v;combo++;comboT=5;if(typeof gainXP==='function')gainXP(base);
  floatText(x,y,(label?label+' ':'')+'+'+fmt(v)+(mult()>1?' x'+mult():''));
}

// ---------- polícia ----------
function heliDamage(d,by){if(!heli||heli.down)return;heli.hp-=d;sparks(heli.x,heli.y,4);if(heli.hp<=0){heli.down=1.5;if(by){addHeat(200);score(300,heli.x,heli.y,'Helicóptero');logEvent('Helicóptero da polícia abatido no '+DNAME[district(heli.x,heli.y)])}}}
function updateHeli(dt){
  const st=stars();
  if(!heli&&st>=5&&!P.dead&&!P.busted&&!P.hidden){const a=R(0,TAU);heli={x:P.x+Math.cos(a)*900,y:P.y+Math.sin(a)*900,vx:0,vy:0,a:0,rot:0,hp:300,cool:3,down:0,light:{x:P.x,y:P.y}}}
  if(!heli)return;
  heli.rot+=dt*30;
  if(heli.down>0){heli.down-=dt;heli.vx*=.98;heli.vy*=.98;heli.x+=heli.vx*dt;heli.y+=heli.vy*dt;heli.a+=dt*6;if(Math.random()<.6)flame(heli.x,heli.y);
    if(heli.down<=0){const h=heli;heli=null;explosion(h.x,h.y,100,false,null)}return}
  if(st<4){heli.vx+=(heli.x-P.x)*.002;heli.vy+=(heli.y-P.y)*.002}
  const tg=me(),dx=tg.x+(tg.vx||0)*.6-heli.x,dy=tg.y+(tg.vy||0)*.6-heli.y,d=hyp(dx,dy)||1;
  if(st>=4){const want=Math.min(320,d*1.2);heli.vx=lerp(heli.vx,dx/d*want,dt*1.2);heli.vy=lerp(heli.vy,dy/d*want,dt*1.2)}
  heli.x+=heli.vx*dt;heli.y+=heli.vy*dt;heli.a=Math.atan2(heli.vy,heli.vx);
  heli.light.x=lerp(heli.light.x,tg.x,dt*3);heli.light.y=lerp(heli.light.y,tg.y,dt*3);
  if(st>=4&&d<520&&!P.hidden&&weather!=='nevoeiro')lastSeen=now;
  if(st<4&&hyp(heli.x-P.x,heli.y-P.y)>1600){heli=null;return}
  if(st>=5&&d<380&&!P.dead&&!P.hidden){heli.cool-=dt;if(heli.cool<=0){heli.cool=2.4;for(let i=0;i<4;i++){const a=Math.atan2(dy,dx)+R(-.12,.12);
    bullets.push({k:'b',x:heli.x,y:heli.y,vx:Math.cos(a)*760,vy:Math.sin(a)*760,life:.7,dmg:7,by:false,owner:heli,air:true})}noise(.3,.4*vol(heli.x,heli.y),2400)}}
}
function makeRoadblock(){
  const c=P.car;if(!c||Math.abs(c.fs)<120)return;
  const d=((Math.round(Math.atan2(c.vy,c.vx)/(Math.PI/2))%4)+4)%4,hz=d===0||d===2,p=(hz?c.x:c.y)/T;
  let next=(d===0||d===1)?Math.floor(p/BS)*BS+BS:Math.floor((p-2)/BS)*BS;
  if(hyp((hz?next*T:c.x)-c.x,(hz?c.y:next*T)-c.y)<350)next+=(d===0||d===1)?BS:-BS;
  if(next<0||next>MAXI)return;
  const road=clamp(Math.round(((hz?c.y:c.x)/T-1)/BS)*BS,0,MAXI);
  const edge=(d===0||d===1)?next*T-T*1.2:(next+2)*T+T*1.2;
  const cx=hz?edge:(road+1)*T,cy=hz?(road+1)*T:edge;
  if(onScreen(cx,cy,-40)||hyp(cx-c.x,cy-c.y)>1100)return;
  const rb={t:45,cars:[],x:cx,y:cy};
  for(const s of [-1,1]){const x=cx+(hz?0:s*T*.5),y=cy+(hz?s*T*.5:0);const car=makeCar('policia',x,y,hz?Math.PI/2:0);car.crew=0;car.role=null;car.rb=true;car.siren=1;cars.push(car);rb.cars.push(car);
    for(let i=0;i<1;i++){const cp=makePed(x+(hz?-DX[d]*36:s*10),y+(hz?s*10:-DY[d]*36),'cop');peds.push(cp)}}
  const sx=cx-DX[d]*T*1.6,sy=cy-DY[d]*T*1.6;spikes.push({x:sx,y:sy,hz,t:45});
  roadblocks.push(rb);note('Barreira policial à frente!','#9cc4ff');
}
function policeLogic(dt){
  const st=stars();
  const vr=weather==='nevoeiro'?.5:1;
  if(heat>0&&!P.hidden){const o=me();
    if(Math.random()<dt*4){
      for(const c of cars)if((c.role==='police'||c.role==='swat'||c.role==='army'||c.role==='coast'||c.rb)&&hyp(c.x-o.x,c.y-o.y)<600*vr&&losClear(c.x,c.y,o.x,o.y)){lastSeen=now;break}
      for(const p of peds)if((p.role==='cop'||p.role==='swat'||p.role==='dog')&&!p.dead&&hyp(p.x-o.x,p.y-o.y)<500*vr&&losClear(p.x,p.y,o.x,o.y)){lastSeen=now;break}}}
  const floor=recorded>0&&blackout<=0?20:0;
  if(now-lastSeen>(P.hidden?3:7)&&heat>floor){const was=stars();heat=Math.max(floor,heat-(P.hidden?70:35)*dt*talentEscape());if(was>=3&&heat===0){stats.escapes++;note('Fugiste à polícia!','#7ee36a')}}
  recorded=Math.max(0,recorded-dt);
  updateHeli(dt);
  if(st>=3&&P.car&&!P.dead&&!P.car.boat&&!(P.car.plane&&P.car.alt>0)){roadblockT-=dt;if(roadblockT<=0){roadblockT=R(16,26);makeRoadblock()}}
  for(let i=roadblocks.length-1;i>=0;i--){const rb=roadblocks[i];rb.t-=dt;if(rb.t<=0||hyp(rb.x-P.x,rb.y-P.y)>2200){for(const c of rb.cars)if(!c.driver)c.gone=true;roadblocks.splice(i,1)}}
  for(let i=spikes.length-1;i>=0;i--){const s=spikes[i];s.t-=dt;if(s.t<=0){spikes.splice(i,1);continue}
    for(const c of cars){if(c.flat||c.air>0||c.upg.pneus||c.type==='tanque')continue;const inS=s.hz?(Math.abs(c.x-s.x)<10&&Math.abs(c.y-s.y)<T):(Math.abs(c.y-s.y)<10&&Math.abs(c.x-s.x)<T);
      if(inS){c.flat=true;noise(.3,.5*vol(c.x,c.y),3000);if(c===P.car)note('Pneus furados! Vai à pintura para reparar','#ff9a7a')}}}
  if(P.dead||P.busted||st===0||P.hidden){P.arrest=0;return}
  let close=false;
  if(!P.car){for(const p of peds)if((p.role==='cop'||p.role==='swat')&&!p.dead&&!p.stun&&hyp(p.x-P.x,p.y-P.y)<19){close=true;break}}
  else if(Math.abs(P.car.fs)<30&&P.car.type!=='tanque'&&!(P.car.plane&&P.car.alt>0)){for(const c of cars)if((c.role==='police'||c.role==='swat')&&hyp(c.x-P.x,c.y-P.y)<60){close=true;break}
    for(const p of peds)if((p.role==='cop'||p.role==='swat')&&!p.dead&&hyp(p.x-P.x,p.y-P.y)<34){close=true;break}}
  P.arrest=close?P.arrest+dt:Math.max(0,P.arrest-dt*.7);
  if(P.arrest>(P.car?2.2:1.1))bust();
}

// ---------- população ----------
function randWalk(minD,maxD,from,land){from=from||P;for(let i=0;i<500;i++){const tx=RI(0,N-1),ty=RI(0,N-1);if(grid[ty*N+tx]!==WALK)continue;if(tx>=CITYN&&!islandOpen())continue;if(tx>=CITYN&&tx<ISL.x0)continue;
  const x=(tx+.5)*T,y=(ty+.5)*T,d=hyp(x-from.x,y-from.y);if(d>=minD&&d<=maxD)return {x,y}}return {x:HOSP.x,y:HOSP.y}}
function laneSpawn(minD,maxD,offscreen,from){
  from=from||P;
  for(let i=0;i<50;i++){
    const hz=Math.random()<.5,dir=hz?pick([0,2]):pick([1,3]);
    const base=hz?from.y:from.x,road=clamp(Math.round((base/T-1)/BS)*BS+RI(-2,2)*BS,0,MAXI);
    const along=clamp((hz?from.x:from.y)+(Math.random()<.5?-1:1)*R(0,maxD),2*T,WORLD-2*T);
    let x,y;if(hz){x=along;y=laneY(dir,road)}else{y=along;x=laneX(dir,road)}
    const d=hyp(x-from.x,y-from.y);if(d<minD||d>maxD)continue;
    if(offscreen&&onScreen(x,y,60))continue;
    if(isRoadLine(Math.floor(x/T))&&isRoadLine(Math.floor(y/T)))continue;
    if(tileAt(x,y)!==ROAD||x>=CITYW)continue;
    if(typeof posBlocked==='function'&&posBlocked(x,y))continue;
    let clear=true;for(const c of cars)if(Math.abs(c.x-x)<70&&Math.abs(c.y-y)<70){clear=false;break}
    if(clear)return {x,y,dir,road};
  }
  return null;
}
const TYPES=[['sedan',30],['compacto',22],['van',10],['taxi',10],['esportivo',5],['policia',5],['pickup',8],['mota',5],['autocarro',2],['camiao',3],['ambulancia',2],['bombeiros',1],['reboque',2]];
const TYPESUM=TYPES.reduce((a,b)=>a+b[1],0);
function randType(){let s=Math.random()*TYPESUM;for(const [t,w] of TYPES){if((s-=w)<=0)return t}return 'sedan'}
function spawnCar(s,type,role,color){
  const c=makeCar(type,s.x,s.y,Math.atan2(DY[s.dir],DX[s.dir]),color);
  c.driver='npc';c.role=role||'traffic';
  c.ai={dir:s.dir,road:s.road,plan:false,cruise:type==='autocarro'||type==='camiao'?R(150,190):R(185,255),wait:0};
  c.vx=DX[s.dir]*140;c.vy=DY[s.dir]*140;cars.push(c);return c;
}
let popT=0;
function population(dt){
  popT-=dt;if(popT>0)return;popT=.35;
  const st=stars(),night=isNight();
  cars=cars.filter(c=>{if(c.gone&&c!==P.car&&!(mp.on&&c===P2.car))return false;if(c===P.car||c.mission||c.rb||c.keep||c.tow||c.towedBy||(mp.on&&c===P2.car))return true;
    return hyp(c.x-P.x,c.y-P.y)<((c.role==='police'||c.role==='swat'||c.role==='army')&&st>0?2400:1900)||onScreen(c.x,c.y,100)});
  peds=peds.filter(p=>!p.dead&&(p.mission||p.keep||hyp(p.x-P.x,p.y-P.y)<1500||onScreen(p.x,p.y,60)));
  const traffic=cars.filter(c=>c.role==='traffic').length;
  for(let i=0;i<3&&traffic+i<(night?24:32);i++){const s=laneSpawn(650,1350,true);if(!s)continue;
    const d=district(s.x,s.y),g=GANGS[d];
    if(!g.dead&&Math.random()<(night?.28:.14)){const c=spawnCar(s,g.car,'traffic',g.c);c.gang=d}
    else if(Math.random()<.025&&typeof spawnSignature==='function'&&spawnSignature(s,d)){}
    else{const t=randType();const c=spawnCar(s,t,t==='policia'?'police':'traffic');if(t==='policia')c.crew=2}}
  if(mp.vs){}else if(st>0){const cops=cars.filter(c=>c.role==='police').length,want=Math.round(Math.min(9,st*2)*(night?.6:1));
    if(cops<want){const s=laneSpawn(700,1150,true);if(s){const c=spawnCar(s,'policia','police');c.crew=2;c.ai.cruise=240}}
    if(st>=4){const sw=cars.filter(c=>c.role==='swat').length;if(sw<(st>=5?2:1)){const s=laneSpawn(800,1200,true);if(s){const c=spawnCar(s,'swat','swat');c.crew=4;c.ai.cruise=230}}}
    if(st>=6){const ar=cars.filter(c=>c.role==='army').length;if(ar<3){const s=laneSpawn(800,1300,true);if(s){const tk=Math.random()<.4;const c=spawnCar(s,tk?'tanque':'militar','army');c.crew=tk?0:4;c.ai.cruise=tk?170:230;if(ar===0)note('O exército entrou na cidade!','#ff6a4a')}}}
    if(P.car&&P.car.boat){const cg=cars.filter(c=>c.role==='coast').length;if(cg<Math.min(3,st)&&typeof spawnCoast==='function')spawnCoast()}}
  const civ=peds.filter(p=>p.role==='civ').length;
  for(let i=0;i<4&&civ+i<(night?38:55);i++)spawnPedNear('civ');
  // gangues no seu bairro
  const d=district(P.x,P.y),g=GANGS[d];
  if(!g.dead){const n=peds.filter(p=>p.role==='gang'&&p.g===d).length;if(n<(night?12:7)){const pos=spawnPedNear('gang',d);if(pos)for(let k=0;k<RI(1,2);k++){const q=makePed(pos.x+R(-14,14),pos.y+R(-14,14),'gang',d);peds.push(q)}}}
  // soldados da base
  if(BASE&&hyp(P.x-(BASE.x+BASE.w/2),P.y-(BASE.y+BASE.h/2))<1200&&peds.filter(p=>p.role==='soldier').length<5){
    for(let i=0;i<5;i++){const p=makePed(BASE.x+R(40,BASE.w-40),BASE.y+R(40,BASE.h-40),'soldier');p.keep=false;peds.push(p)}}
  if(BASE){const inB=P.x>BASE.x&&P.x<BASE.x+BASE.w&&P.y>BASE.y&&P.y<BASE.y+BASE.h;if(inB&&baseAlarm<=0){baseAlarm=40;note('Zona militar! Os soldados abrem fogo','#ff9a7a')}else if(inB)baseAlarm=Math.max(baseAlarm,10)}
  if(BASE&&TANK_SPOT&&!cars.some(c=>c.type==='tanque')&&hyp(P.x-TANK_SPOT.x,P.y-TANK_SPOT.y)<1300&&!onScreen(TANK_SPOT.x,TANK_SPOT.y,40)){const t=makeCar('tanque',TANK_SPOT.x,TANK_SPOT.y,-Math.PI/2);t.keep=false;cars.push(t)}
  if(P.hidden||mp.vs){}
  for(const k of pickups)if(!k.on&&!k.temp){k.t-=.35;if(k.t<=0)k.on=true}
  for(let i=pickups.length-1;i>=0;i--){const k=pickups[i];if(k.temp){k.temp-=.35;if(k.temp<=0||k.gone)pickups.splice(i,1)}}
}
function spawnPedNear(role,g){
  for(let k=0;k<20;k++){const a=R(0,TAU),d=R(520,1100),x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d;
    if(tileAt(x,y)!==WALK||onScreen(x,y,40))continue;if(g!=null&&district(x,y)!==g)continue;
    const tx=Math.floor(x/T),ty=Math.floor(y/T);const p=makePed((tx+R(.25,.75))*T,(ty+R(.25,.75))*T,role,g);peds.push(p);return p}
  return null;
}

// ---------- colisões ----------
function collisions(){
  const skip=c=>c.air>0||(c.plane&&c.alt>0)||c.towedBy;
  for(let i=0;i<cars.length;i++){const a=cars[i];if(skip(a))continue;
    for(let j=i+1;j<cars.length;j++){const b=cars[j];if(skip(b))continue;if(a.boat!==b.boat)continue;const lim=(a.l+b.l)/2+10;if(Math.abs(a.x-b.x)>lim||Math.abs(a.y-b.y)>lim)continue;
      for(let u=0;u<a.circ;u++)for(let v=0;v<b.circ;v++){
        const [ax,ay]=carCircle(a,u),[bx,by]=carCircle(b,v),r=a.w/2+b.w/2,dx=bx-ax,dy=by-ay,d=hyp(dx,dy);
        if(d>=r||d===0)continue;
        const nx=dx/d,ny=dy/d,ma=a.m,mb=b.m,ov=r-d;a.x-=nx*ov*mb/(ma+mb);a.y-=ny*ov*mb/(ma+mb);b.x+=nx*ov*ma/(ma+mb);b.y+=ny*ov*ma/(ma+mb);
        const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
        if(rv<0){const jj=-1.3*rv/(1/ma+1/mb);a.vx-=jj/ma*nx;a.vy-=jj/ma*ny;b.vx+=jj/mb*nx;b.vy+=jj/mb*ny;
          const imp=-rv;if(imp>110){const byA=a.driver==='player',byB=b.driver==='player';
            const k=(imp-110)*.09;damageCar(a,k*mb/ma*(b.type==='tanque'?6:1),byB);damageCar(b,k*ma/mb*(a.type==='tanque'?6:1),byA);zoneHit(a,nx,ny,k*1.2*mb/ma);zoneHit(b,-nx,-ny,k*1.2*ma/mb);
            if(imp>170){sparks((ax+bx)/2,(ay+by)/2,7);noise(.2,.45*vol(a.x,a.y),800)}
            if(a.type==='mota'&&a.driver==='player'&&imp>150)bikeFall(a);if(b.type==='mota'&&b.driver==='player'&&imp>150)bikeFall(b);
            if((byA&&(b.role==='police'||b.role==='swat'))||(byB&&(a.role==='police'||a.role==='swat')))addHeat(heat<20?25:8)}}
      }}}
  for(const c of cars){if(skip(c)||c.boat)continue;const sp=hyp(c.vx,c.vy),lim=c.l/2+20;
    const segs=c.trailer?[c,c.trailer]:[c];
    for(const p of peds){if(p.dead)continue;
      for(const s of segs){if(Math.abs(p.x-s.x)>(s.l||c.l)/2+16||Math.abs(p.y-s.y)>(s.l||c.l)/2+16)continue;
        const n=s===c?c.circ:2;let hit=false;
        for(let u=0;u<n;u++){let cx,cy;if(s===c)[cx,cy]=carCircle(c,u);else{const o=(u?-1:1)*(s.l/2-s.w/2);cx=s.x+Math.cos(s.a)*o;cy=s.y+Math.sin(s.a)*o}
          const r=(s.w||c.w)/2+7,dx=p.x-cx,dy=p.y-cy,d=hyp(dx,dy);
          if(d>=r||d===0)continue;
          if(p.role==='buddy'&&c.driver==='player'){p.x+=dx/d*(r-d);p.y+=dy/d*(r-d);continue}
          if(sp>105&&(c.vx*dx+c.vy*dy)>0){killPed(p,c.driver==='player'||c.driver==='p2');if(c.driver==='player')shake=Math.max(shake,.1);hit=true;break}
          p.x+=dx/d*(r-d);p.y+=dy/d*(r-d);}
        if(hit)break}}
    if(!P.car&&!P.dead&&!P.busted&&!P.hidden&&!(P.chute>0)&&!P.roof&&!P.onTrain&&Math.abs(P.x-c.x)<lim&&Math.abs(P.y-c.y)<lim){for(let u=0;u<c.circ;u++){const [cx,cy]=carCircle(c,u),r=c.w/2+7,dx=P.x-cx,dy=P.y-cy,d=hyp(dx,dy);
      if(d>=r||d===0)continue;P.x+=dx/d*(r-d);P.y+=dy/d*(r-d);if(sp>140&&(c.vx*dx+c.vy*dy)>0&&P.hitCd<=0){hurtPlayer(sp*.055);P.hitCd=.7;P.x+=dx/d*10;P.y+=dy/d*10}}}
  }
}

// ---------- projéteis e fogo ----------
function bulletHitsP2(b){return mp.on&&P2.alive&&!P2.car&&b.own!=='p2'&&(!b.by||(mp.vs&&b.own==='p1'))&&(P2.x-b.x)**2+(P2.y-b.y)**2<70}
function updateBullets(dt){
  for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];b.life-=dt;let hit=false;
    if(b.k==='bomb'){b.z-=dt*50;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=.98;b.vy*=.98;if(b.z<=0||b.life<=0){explosion(b.x,b.y,85,b.by,null);bullets.splice(i,1)}continue}
    if(b.k==='g'||b.k==='m'){
      b.vz-=420*dt;b.z+=b.vz*dt;b.spin+=dt*12;
      const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt;
      if(tileAt(nx,ny)===BLD){if(b.k==='m'){molotovBurst(b.x,b.y,b.by);bullets.splice(i,1);continue}if(tileAt(nx,b.y)===BLD)b.vx*=-.5;else b.vy*=-.5}
      else{b.x=nx;b.y=ny}
      if(b.z<=0){if(b.k==='m'){molotovBurst(b.x,b.y,b.by);bullets.splice(i,1);continue}b.z=0;b.vz=-b.vz*.4;b.vx*=.6;b.vy*=.6}
      if(b.k==='g'&&b.life<=0){explosion(b.x,b.y,80,b.by,null);bullets.splice(i,1)}
      continue}
    const steps=Math.max(1,Math.ceil(hyp(b.vx,b.vy)*dt/8)),ang=Math.atan2(b.vy,b.vx);
    for(let s=0;s<steps&&!hit;s++){
      b.x+=b.vx*dt/steps;b.y+=b.vy*dt/steps;
      if(b.k==='r'&&Math.random()<.4)part(b.x,b.y,R(-10,10),R(-10,10),.5,R(3,5),'#bbb','smoke');
      if(b.k==='t'&&Math.random()<.5)part(b.x,b.y,0,0,.1,2,'#9fd8ff','spark');
      if(!b.air&&tileAt(b.x,b.y)===BLD){if(b.k==='r'||b.k==='s')explosion(b.x-b.vx*.02,b.y-b.vy*.02,b.k==='s'?90:80,b.by,null);else if(b.k==='b'||b.k==='n')sparks(b.x,b.y,3);hit=true;break}
      if(b.by&&typeof hitCamera==='function'&&(b.k==='b'||b.k==='n'||b.k==='r')&&hitCamera(b.x,b.y,b.dmg||40)){hit=true;break}
      if(typeof hitTrain==='function'&&hitTrain(b)){hit=true;break}
      if(b.k==='w'){
        for(const c of cars)if(c.burning>0&&inCar(c,b.x,b.y)){c.ext+=1;if(c.ext>28){c.burning=0;c.hp=Math.max(c.hp,25);c.ext=0;c.extinguished=true}hit=true;break}
        for(const p of peds)if(p.burn>0&&hyp(p.x-b.x,p.y-b.y)<12){p.burn=0;hit=true}
        for(const f of fires)if(hyp(f.x-b.x,f.y-b.y)<f.r)f.t-=.08;
        if(!hit)for(const p of peds)if(!p.dead&&hyp(p.x-b.x,p.y-b.y)<9){p.x+=b.vx*.02;p.y+=b.vy*.02;if(p.role==='civ'&&p.state!=='flee'){p.state='flee';p.flee={x:P.x,y:P.y};p.timer=3}hit=true;break}
        if(hit)break;continue}
      for(const p of peds){if(p===b.owner||p.dead)continue;if(p.role==='buddy'&&b.by)continue;if((p.x-b.x)**2+(p.y-b.y)**2<(p.role==='dog'?64:81)){
        if(b.k==='f'){p.burn=Math.max(p.burn,4);p.burnBy=b.by;hurtPed(p,2,b.by,ang,'f')}
        else if(b.k==='t'){p.stun=4;p.state='walk';if(b.by&&(p.role==='cop'||p.role==='swat'))addHeat(heat<20?25:5);tone(1900,.1,.06,'sawtooth')}
        else if(b.k==='r'||b.k==='s')explosion(b.x,b.y,b.k==='s'?90:80,b.by,null);
        else hurtPed(p,b.dmg,b.by,ang,b.k);hit=true;break}}
      if(hit)break;
      for(const c of cars){if(b.by&&c===(b.own==='p2'?P2.car:P.car))continue;if(b.owner===c)continue;if(c.air>0||(c.plane&&c.alt>.3))continue;if(inCar(c,b.x,b.y)){
        if(b.k==='r'||b.k==='s')explosion(b.x,b.y,b.k==='s'?90:80,b.by,null);
        else if(b.k==='t'){sparks(b.x,b.y,2)}
        else if(!c.dead){damageCar(c,b.k==='f'?1.2:b.dmg*.4,b.by);zoneHit(c,-Math.cos(ang),-Math.sin(ang),b.k==='f'?.05:b.dmg*.06);if(c===P.car)hurtFlash=.12;if(b.k==='b'||b.k==='n')sparks(b.x,b.y,3);
          if(b.k==='n'&&!c.flat&&!c.upg.pneus&&!c.boat&&Math.random()<.35){c.flat=true;noise(.2,.3*vol(c.x,c.y),3000)}}
        hit=true;break}}
      if(hit)break;
      if(heli&&!heli.down&&b.by&&hyp(heli.x-b.x,heli.y-b.y)<24){if(b.k==='r')explosion(b.x,b.y,80,true,null);else heliDamage(b.k==='f'?1:b.dmg*.5,true);hit=true;break}
      if(bulletHitsP2(b)){if(b.k==='t')P2.stun=2.5;else if(b.k==='r'||b.k==='s')explosion(b.x,b.y,80,b.by,null);else p2Hurt(b.k==='f'?2:b.dmg);hit=true;break}
      if(mp.on&&P2.alive&&P2.car&&b.own!=='p2'&&(mp.vs&&b.own==='p1')&&inCar(P2.car,b.x,b.y)){damageCar(P2.car,(b.dmg||20)*.4,false);hit=true;break}
      const hitsP1=!b.by||(mp.vs&&b.own==='p2');
      if(hitsP1&&!P.dead&&!P.hidden&&!(P.chute>0)&&(P.x-b.x)**2+(P.y-b.y)**2<70){if(b.k==='t'){if(!P.car){P.stunT=2}}else if(P.car){damageCar(P.car,(b.dmg||8)*.4,false);hurtFlash=.12}else hurtPlayer(b.k==='f'?2:b.dmg);hit=true}
    }
    if(!hit&&b.life<=0&&b.k==='r')explosion(b.x,b.y,80,b.by,null);
    if(hit||b.life<=0)bullets.splice(i,1);
  }
  // minas
  for(let i=mines.length-1;i>=0;i--){const m=mines[i];m.arm-=dt;if(m.arm>0)continue;let boom=false;
    for(const c of cars){if(c.dead||c.boat||(c.plane&&c.alt>0)||c.air>0)continue;if(hyp(c.x-m.x,c.y-m.y)<c.w/2+14){boom=true;break}}
    if(!boom)for(const p of peds){if(p.dead||p.role==='buddy')continue;if(hyp(p.x-m.x,p.y-m.y)<14&&(p.role!=='civ'||Math.random()<.02)){boom=true;break}}
    if(boom){mines.splice(i,1);explosion(m.x,m.y,75,m.by,null)}}
}
function molotovBurst(x,y,by){fires.push({x,y,r:46,t:5,by});noise(.4,.5*vol(x,y),1200);for(let i=0;i<14;i++)flame(x+R(-30,30),y+R(-30,30),R(5,10));if(by)crime(x,y,15)}
function updateFires(dt){
  for(let i=fires.length-1;i>=0;i--){const f=fires[i];f.t-=dt;if(f.t<=0){fires.splice(i,1);continue}
    if(Math.random()<.8)flame(f.x+R(-f.r,f.r)*.8,f.y+R(-f.r,f.r)*.8,R(5,10));
    for(const p of peds)if(!p.dead&&hyp(p.x-f.x,p.y-f.y)<f.r){p.burn=Math.max(p.burn,3);p.burnBy=f.by}
    for(const c of cars)if(!c.dead&&hyp(c.x-f.x,c.y-f.y)<f.r)damageCar(c,15*dt,f.by);
    if(!P.car&&!P.dead&&hyp(P.x-f.x,P.y-f.y)<f.r)P.burn=Math.max(P.burn,1.5);}
  for(let i=bullets.length-1;i>=0;i--)if(bullets[i].k==='f'&&Math.random()<.5)flame(bullets[i].x,bullets[i].y,R(3,6));
}
function updateParts(dt){
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt;if(p.life<=0){parts.splice(i,1);continue}
    p.x+=p.vx*dt;p.y+=p.vy*dt;const f=p.type==='smoke'?.6:3;p.vx-=p.vx*f*dt;p.vy-=p.vy*f*dt;if(p.type==='smoke')p.s+=dt*10}
  for(let i=floats.length-1;i>=0;i--){floats[i].t-=dt;floats[i].y-=dt*30;if(floats[i].t<=0)floats.splice(i,1)}
}

// ---------- pacotes, frenesi, propriedades ----------
const PKG_REWARDS={10:'Pistola e colete',20:'Submetralhadora',30:'Caçadeira e colete completo',40:'Lança-chamas e granadas',50:'Lança-mísseis, molotovs e um tanque'};
const pkgCount=()=>pkgs.filter(p=>p.got).length;
function takePackage(k){k.got=true;P.money+=100;const n=pkgCount();tone(1200,.08,.1,'triangle');tone(1600,.1,.1,'triangle',.08);
  if(PKG_REWARDS[n]){msg('PACOTE '+n+'/50',2,'#7fd3ff');note('Desbloqueado no esconderijo: '+PKG_REWARDS[n],'#7fd3ff')}else note('Pacote escondido '+n+'/50  +$100','#7fd3ff');
  autoSave()}
function startFrenzy(f){
  const ws=[4,7,2,5];const w=ws[f.id%ws.length];
  frenzy={f,t:30,kills:0,need:15,w};P.frenzyW=w;P.w=w;
  msg('FRENESI!',2,'#ff4b3a');note('Elimina 15 pessoas em 30 segundos com '+WEAP[w].n.toLowerCase(),'#ffb0a0');noise(.6,.5,400);
}
function endFrenzy(ok){if(!frenzy)return;if(ok){frenzy.f.done=true;P.money+=5000;msg('FRENESI CONCLUÍDO  +$5 000',2.6,'#7ee36a');jingle();autoSave()}else if(ok===null){msg('FRENESI FALHADO',2,'#ff6a4a');sadTone()}
  frenzy=null;P.frenzyW=-1;if(P.ammo[P.w]<=0)P.w=0}
function updateFrenzy(dt){if(!frenzy)return;frenzy.t-=dt;if(frenzy.kills>=frenzy.need)endFrenzy(true);else if(frenzy.t<=0)endFrenzy(null)}
function propIncome(){
  const h=Math.floor(clock/60);if(h===lastIncomeH)return;const steps=(h-lastIncomeH+48)%24||1;lastIncomeH=h;
  let tot=0;for(const p of props)if(p.owned&&p.closedDay!==gameDay())tot+=p.income*steps;if(tot>0){P.money+=tot;note('Rendimentos das propriedades +'+fmt(tot),'#ffd66a')}
}

// ---------- gravação ----------
function saveData(){return {money:P.money,debt:P.debt,hp:P.hp,armor:P.armor,ammo:P.ammo.map(v=>v===Infinity?-1:v),resp:resp.slice(),dead:GANGS.map(g=>g.dead),
  story:storyProg.slice(),cop:copFavors,props:props.map(p=>p.owned),garage,pkgs:pkgs.map(p=>p.got?1:0).join(''),stunts:[...stuntDone],frz:frenzies.map(f=>f.done),
  stats,clock,ending,confiscated:P.confiscated&&P.confiscated.map(v=>v===Infinity?-1:v),x:extraSave()}}
function saveGame(){if(noSave())return;store.set(SAVE_KEY,saveData())}
function autoSave(){if(state!=='menu')saveGame()}
const hasSave=()=>!!(store.get(SAVE_KEY)||store.get('asfalto_save_v2'));
function loadGame(){const s=store.get(SAVE_KEY)||store.get('asfalto_save_v2');if(!s)return false;
  P.money=s.money||0;P.debt=s.debt!=null?s.debt:50000;P.hp=100;P.armor=s.armor||0;
  if(s.ammo){const a=freshAmmo();s.ammo.forEach((v,i)=>{if(i<NW)a[i]=v<0?Infinity:v});P.ammo=a}P.ammo[0]=Infinity;
  if(s.resp)s.resp.forEach((v,i)=>resp[i]=v);if(s.dead)s.dead.forEach((v,i)=>GANGS[i].dead=v);
  if(s.story)s.story.forEach((v,i)=>storyProg[i]=v);copFavors=s.cop||0;
  if(s.props)s.props.forEach((v,i)=>{if(props[i])props[i].owned=v});
  if(s.garage)s.garage.forEach((v,i)=>garage[i]=v);
  if(s.pkgs)for(let i=0;i<pkgs.length;i++)pkgs[i].got=s.pkgs[i]==='1';
  if(s.stunts)s.stunts.forEach(v=>stuntDone.add(v));if(s.frz)s.frz.forEach((v,i)=>{if(frenzies[i])frenzies[i].done=v});
  if(s.stats)Object.assign(stats,s.stats);if(s.clock)clock=s.clock;lastIncomeH=Math.floor(clock/60);ending=s.ending||null;
  P.confiscated=s.confiscated?s.confiscated.map(v=>v<0?Infinity:v):null;if(P.confiscated)while(P.confiscated.length<NW)P.confiscated.push(0);
  if(s.x)extraLoad(s.x);
  return true}

// ---------- locais ----------
let siteLock=null;
function siteAt(r){const o=me();let best=null,bd=r;for(const s of sites){const d=hyp(s.x-o.x,s.y-o.y);if(d<bd){bd=d;best=s}}return best}
function interactSite(){
  const s=siteAt(P.car?44:26);if(!s)return false;
  if(extraInteract(s))return true;
  if(!P.car){
    if(s.type==='home'){openHome();return true}
    if(s.type==='prop'){openProp(s);return true}
    if(s.type==='boss'){openBoss();return true}
    if(s.type==='gphone'){openGang(s.g);return true}
    if(s.type==='cphone'){openCop();return true}
  }else{
    if(s.type==='garage'){openGarage(true);return true}
    if(s.type==='tuning'){openTuning();return true}
  }
  return false;
}
function sitePrompt(){
  if(state!=='play'||P.dead||P.busted)return '';
  const s=siteAt(P.car?44:26);if(!s)return '';
  const k=touch.on?'Carro':'E';
  const ep=extraPrompt(s,k);if(ep!=null)return ep;
  if(!P.car){
    if(s.type==='home')return k+': entrar no esconderijo';
    if(s.type==='prop')return k+': '+(s.owned?'ver ':'comprar ')+s.name;
    if(s.type==='boss')return k+': falar com o agiota';
    if(s.type==='gphone')return k+': atender os '+GANGS[s.g].n;
    if(s.type==='cphone')return k+': ligar ao Inspector Rocha';
    if(s.type==='garage')return 'Traz um carro para o guardar na garagem';
  }else{
    if(s.type==='garage')return k+': guardar o carro na garagem';
    if(s.type==='tuning')return k+': oficina de melhoramentos';
    if(s.type==='paint')return 'Pintura e reparação';
  }
  return '';
}
function autoSites(dt){
  if(P.dead||P.busted||state!=='play')return;
  const o=me();
  // pintura
  if(P.car){for(const s of paintSites){if(hyp(s.x-o.x,s.y-o.y)<46&&Math.abs(P.car.fs)<160){if(siteLock!==s){siteLock=s;respray(P.car)}return}}}
  // armas apreendidas
  if(!P.car&&P.confiscated&&hyp(evidenceSite.x-P.x,evidenceSite.y-P.y)<26){P.ammo=P.confiscated.map((v,i)=>i===0?Infinity:Math.max(v,P.ammo[i]));P.confiscated=null;
    msg('ARMAS RECUPERADAS',2,'#7ee36a');addHeat(Math.max(0,140-heat));for(let i=0;i<3;i++){const p=makePed(evidenceSite.x+R(-60,60),evidenceSite.y+R(-60,60),'cop');const [px,py]=resolveCircle(p.x,p.y,7);p.x+=px;p.y+=py;peds.push(p)}}
  if(siteLock&&hyp(siteLock.x-o.x,siteLock.y-o.y)>70)siteLock=null;
}
function respray(c){
  const st=stars(),cost=Math.round((st>0?500:250)*talentPrice());
  if(P.money<cost){note('A pintura custa '+fmt(cost)+'. Não tens dinheiro.','#ff9a7a');return}
  P.money-=cost;heat=Math.min(heat,0);recorded=0;c.dmg=[0,0,0,0];c.lost=[0,0,0,0];c.fuel=Math.max(c.fuel,.3);c.color=pick(CT[c.type].cols.concat(['#5b2a86','#1f6f5c','#c0392b','#e6e2d6','#2c3e50']));c.flat=false;c.hp=Math.max(c.hp,c.maxhp);c.burning=0;
  msg(st>0?'PINTADO! A POLÍCIA PERDEU-TE':'REPARADO',2,'#7ee36a');noise(.8,.3,4000);note('-'+fmt(cost));
}
