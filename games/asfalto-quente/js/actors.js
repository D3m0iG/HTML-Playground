// ===== atores: estado, colisão, veículos, peões, armas, projéteis =====
const NW=12;const freshAmmo=()=>{const a=new Array(NW).fill(0);a[0]=Infinity;return a};
const P={x:HOSP.x,y:HOSP.y,a:0,vx:0,vy:0,hp:100,maxhp:100,armor:0,car:null,w:1,ammo:(()=>{const a=freshAmmo();a[1]=24;return a})(),money:0,hidden:null,debt:50000,cool:0,
  dead:false,busted:false,deadT:0,walk:0,arrest:0,warned:false,hitCd:0,burn:0,punch:0,confiscated:null,frenzyW:-1};
let cars=[],peds=[],bullets=[],parts=[],decals=[],skids=[],fires=[],mines=[];
const obstacles=[];
let heat=0,lastSeen=-99,now=0,state='menu',zoom=1,shake=0,hurtFlash=0,M=null,cdMission=0,heli=null,baseAlarm=0;
const cam={x:P.x,y:P.y};
const me=()=>P.car||P;
const stars=()=>heat>=1500?6:heat>=1000?5:heat>=600?4:heat>=300?3:heat>=120?2:heat>=20?1:0;
function addHeat(v){if(typeof mp!=='undefined'&&mp.vs)return;if(typeof zmode!=='undefined'&&zmode)return;if(blackout>0)v*=.6;if(typeof heatMult==='function')v*=heatMult();heat=Math.min(1600,heat+v);lastSeen=now;stats.maxStars=Math.max(stats.maxStars,stars())}
const stats={kills:0,cops:0,stolen:0,wrecked:0,jobs:0,story:0,explosions:0,maxStars:0,jumps:0,fares:0,gangKills:0,driftT:0,escapes:0,races:0,flights:0,tags:0,bridgeJumps:0,heroes:0,saved:0,fires:0};
const events=[];function logEvent(t){events.push({t,at:clockStr()});if(events.length>12)events.shift()}

// ---------- colisão com o mundo ----------
function solidFor(t,mode){if(mode==='boat')return t!==WATER&&t!==BRIDGE;if(mode==='amph')return t===BLD;return t===BLD||t===WATER}
function solidAt(tx,ty,mode){const t=tile(tx,ty);if(t===WATER&&typeof sandAt==='function'&&sandAt(tx,ty))return mode==='boat';return solidFor(t,mode)}
function resolveCircle(x,y,r,mode){
  let px=0,py=0;
  const tx0=Math.floor((x-r)/T),tx1=Math.floor((x+r)/T),ty0=Math.floor((y-r)/T),ty1=Math.floor((y+r)/T);
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
    if(!solidAt(tx,ty,mode))continue;
    const qx=x+px,qy=y+py,cx=clamp(qx,tx*T,tx*T+T),cy=clamp(qy,ty*T,ty*T+T),dx=qx-cx,dy=qy-cy,d=hyp(dx,dy);
    if(d>=r)continue;
    if(d<1e-4){const l=qx-tx*T,rr=tx*T+T-qx,u=qy-ty*T,dd=ty*T+T-qy,m=Math.min(l,rr,u,dd);
      if(m===l)px-=l+r;else if(m===rr)px+=rr+r;else if(m===u)py-=u+r;else py+=dd+r;continue}
    px+=dx/d*(r-d);py+=dy/d*(r-d);
  }
  if(mode!=='boat')for(const t of trees){const dx=x+px-t.x,dy=y+py-t.y,rr=r+7;if(Math.abs(dx)>rr||Math.abs(dy)>rr)continue;const d=hyp(dx,dy);if(d<rr&&d>0){px+=dx/d*(rr-d);py+=dy/d*(rr-d)}}
  for(const o of obstacles){if(o.off||(mode==='boat')!==!!o.boat)continue;const qx=x+px,qy=y+py,cx=clamp(qx,o.x-o.hw,o.x+o.hw),cy=clamp(qy,o.y-o.hh,o.y+o.hh),dx=qx-cx,dy=qy-cy,d=hyp(dx,dy);
    if(d>=r)continue;if(d<1e-4){if(Math.abs(qx-o.x)/o.hw>Math.abs(qy-o.y)/o.hh)px+=(qx>o.x?1:-1)*(o.hw-Math.abs(qx-o.x)+r);else py+=(qy>o.y?1:-1)*(o.hh-Math.abs(qy-o.y)+r);continue}
    px+=dx/d*(r-d);py+=dy/d*(r-d)}
  return [px,py];
}
function losClear(x0,y0,x1,y1){const d=hyp(x1-x0,y1-y0),n=Math.ceil(d/24);for(let i=1;i<n;i++){const t=i/n;if(tileAt(x0+(x1-x0)*t,y0+(y1-y0)*t)===BLD)return false}return true}
function onScreen(x,y,m){const hw=W/2/zoom+m,hh=H/2/zoom+m;return Math.abs(x-cam.x)<hw&&Math.abs(y-cam.y)<hh}
const vol=(x,y)=>clamp(1-hyp(x-cam.x,y-cam.y)/900,0,1);

// ---------- partículas e marcas ----------
function part(x,y,vx,vy,life,s,c,type){if(parts.length>800)parts.shift();parts.push({x,y,vx,vy,life,max:life,s,c,type})}
function sparks(x,y,n){for(let i=0;i<(n||5);i++)part(x,y,R(-160,160),R(-160,160),R(.1,.25),R(1,2.2),'#ffd56a','spark')}
function blood(x,y,n){for(let i=0;i<(n||6);i++)part(x,y,R(-90,90),R(-90,90),R(.2,.45),R(1.5,3),'#9b1111','spark')}
function flame(x,y,s){part(x+R(-5,5),y+R(-5,5),R(-25,25),R(-25,25),R(.25,.5),s||R(4,8),pick(['#ff8a1f','#ffcb3d','#ff5a1a']),'fire')}
function decal(d){if(decals.length>180)decals.shift();decals.push(d)}

// ---------- veículos ----------
const CT={
 sedan:{l:40,w:19,max:430,acc:300,hp:100,m:1,cols:['#d8d4cc','#2e5d8a','#8a2e2e','#3d6b4a','#5a5a62','#7a6a4f','#1f1f24']},
 compacto:{l:33,w:17,max:380,acc:290,hp:80,m:.8,cols:['#e07a3c','#7fb0d9','#d9d36a','#b04a7a','#efefe8','#4fa38f']},
 van:{l:50,w:22,max:330,acc:220,hp:150,m:1.5,cols:['#f2f0ea','#6d7b86','#3b4f7a','#8a8f5a']},
 esportivo:{l:42,w:19,max:620,acc:470,hp:90,m:.9,cols:['#e8262b','#15161a','#1b8f6a','#f2f2f2']},
 pickup:{l:44,w:20,max:450,acc:320,hp:120,m:1.2,cols:['#8a5a3a','#3a4a6a','#c9c3b4','#6a2a2a']},
 taxi:{l:40,w:19,max:440,acc:310,hp:100,m:1,cols:['#ffc21a']},
 policia:{l:42,w:20,max:570,acc:440,hp:140,m:1.1,cols:['#f4f4f4']},
 swat:{l:54,w:24,max:430,acc:300,hp:340,m:2.2,cols:['#262a33']},
 ambulancia:{l:52,w:23,max:430,acc:290,hp:160,m:1.6,cols:['#f2f2f0']},
 bombeiros:{l:62,w:24,max:370,acc:240,hp:260,m:2.5,cols:['#c8231e']},
 mota:{l:26,w:10,max:650,acc:580,hp:50,m:.4,cols:['#d62828','#1b1b1b','#2a6fd6','#f2c230']},
 autocarro:{l:78,w:26,max:300,acc:170,hp:320,m:4,cols:['#e8a317','#2f7fb8']},
 camiao:{l:36,w:24,max:340,acc:220,hp:220,m:2.5,cols:['#3f6fb0','#b03f3f','#e0e0e0'],trailer:true},
 tanque:{l:58,w:34,max:230,acc:200,hp:1000,m:9,cols:['#4d5a32']},
 reboque:{l:48,w:21,max:410,acc:280,hp:170,m:1.8,cols:['#f2a60c','#d9d9d9']},
 prisional:{l:54,w:23,max:400,acc:260,hp:280,m:2.2,cols:['#3a3f4a']},
 militar:{l:60,w:25,max:400,acc:270,hp:420,m:3,cols:['#4d5a32']},
 barco:{l:46,w:18,max:480,acc:300,hp:130,m:1.2,boat:true,cols:['#f2f2f0','#d9a33a','#2f6fa8']},
 motaagua:{l:24,w:11,max:570,acc:540,hp:60,m:.5,boat:true,cols:['#e2412f','#ffc21a','#38c6d9']},
 lancha:{l:46,w:18,max:530,acc:400,hp:170,m:1.3,boat:true,cols:['#f4f4f4']},
 aviao:{l:56,w:20,max:520,acc:260,hp:140,m:1.6,plane:true,cols:['#f2f2f2','#d62828']},
 bicicleta:{l:24,w:9,max:300,acc:260,hp:30,m:.3,bike:true,silent:true,cols:['#2a6fd6','#e2412f','#3aa35a','#f2c230']},
 skate:{l:17,w:8,max:270,acc:250,hp:20,m:.2,bike:true,silent:true,cols:['#e07a3c','#7a3fd6','#1b1b1b']},
 anfibio:{l:44,w:21,max:420,acc:280,hp:160,m:1.4,amph:true,cols:['#4f7f4a','#d9a33a']},
 helic:{l:46,w:16,max:560,acc:300,hp:160,m:1.4,plane:true,heli:true,nocol:true,cols:['#1f2f5a','#d62828','#f2f2f2']},
 lixo:{l:52,w:23,max:360,acc:240,hp:260,m:2.6,cols:['#3f8a4f']},
 funicular:{l:58,w:22,max:200,acc:120,hp:600,m:8,nocol:true,cols:['#e8c547']},
 carrinho:{l:26,w:20,max:200,acc:260,hp:9999,m:.8,nocol:true,cols:['#e2412f','#2f7fd9','#3aa35a','#f2c230','#c94f7c']},
 projecto:{l:42,w:19,max:500,acc:360,hp:120,m:1,nocol:true,cols:['#e8262b']},
 classico:{l:44,w:19,max:470,acc:300,hp:140,m:1.1,cols:['#7a1f1f','#1f3f6a','#d9c9a3','#2f5a3a']},
};
const CNAME={bicicleta:'Bicicleta',skate:'Skate',anfibio:'Carro anfíbio',helic:'Helicóptero',lixo:'Camião do lixo',funicular:'Funicular',carrinho:'Carrinho de choque',projecto:'O Projecto',classico:'Clássico',reboque:'Reboque',prisional:'Carrinha prisional',militar:'Camião militar',barco:'Barco',motaagua:'Mota de água',lancha:'Lancha da guarda costeira',aviao:'Avioneta',sedan:'Sedã',compacto:'Compacto',van:'Carrinha',esportivo:'Desportivo',pickup:'Pick-up',taxi:'Táxi',policia:'Viatura',swat:'Blindado',ambulancia:'Ambulância',bombeiros:'Bombeiros',mota:'Mota',autocarro:'Autocarro',camiao:'Camião',tanque:'Tanque'};
const GANGS=[{n:'Ferrugem',c:'#d2691e',car:'van',boss:'Zé Ferrugem',dead:false},{n:'Vidraça',c:'#38c6d9',car:'esportivo',boss:'Lara Vidro',dead:false},{n:'Raiz',c:'#4f9a3a',car:'pickup',boss:'Avó Raiz',dead:false}];
const resp=[0,0,0];
function makeCar(type,x,y,a,color){const t=CT[type];
  const c={type,x,y,a,vx:0,vy:0,fs:0,l:t.l,w:t.w,max:t.max,acc:t.acc,hp:t.hp,maxhp:t.hp,m:t.m,color:color||pick(t.cols),driver:null,role:null,ai:null,
    thr:0,steer:0,hand:false,burning:0,dead:false,crew:0,siren:0,stuckA:0,stuckT:0,steerMem:1,mission:false,byPlayer:false,gone:false,flat:false,
    upg:{},nitro:0,nitroT:0,air:0,airMax:0,gang:-1,tur:a,cool:0,ext:0,circ:Math.max(2,Math.round(t.l/t.w)),drift:0,
    fuel:R(.5,1),dmg:[0,0,0,0],lost:[0,0,0,0],boat:!!t.boat,plane:!!t.plane,heli:!!t.heli,amph:!!t.amph,bike:!!t.bike,alt:0,tow:null,towedBy:null,sig:null,slip:0};
  if(t.trailer){c.trailer={x:x-Math.cos(a)*(c.l/2+30),y:y-Math.sin(a)*(c.l/2+30),a,l:58,w:24}}
  return c}
function carCircle(c,i){const n=c.circ,o=c.l/2-c.w/2,off=-o+2*o*i/(n-1);return [c.x+Math.cos(c.a)*off,c.y+Math.sin(c.a)*off]}
function inCar(c,x,y){const dx=x-c.x,dy=y-c.y,co=Math.cos(c.a),si=Math.sin(c.a);
  if(Math.abs(dx*co+dy*si)<c.l/2&&Math.abs(-dx*si+dy*co)<c.w/2)return true;
  if(c.trailer){const t=c.trailer,ex=x-t.x,ey=y-t.y,tc=Math.cos(t.a),ts=Math.sin(t.a);return Math.abs(ex*tc+ey*ts)<t.l/2&&Math.abs(-ex*ts+ey*tc)<t.w/2}
  return false}
const carMax=c=>c.max*(c.upg.motor?1.2:1)*(c.amph&&c.inWater?.55:1)*(c.flat?.6:1)*(c.hp<c.maxhp*.35?.75:1)*(c.tow?.75:1)*(c.dmg[0]>70?.85:1);
const nx0=c=>Math.cos(c.a),ny0=c=>Math.sin(c.a);

// ---- navegação pelas estradas ----
function navTarget(c){
  if(c.role==='police'||c.role==='swat'||c.role==='army')return stars()>0&&!P.dead&&!P.busted&&!P.hidden?me():null;
  if(c.role==='det')return me();
  if(c.role==='hunter')return c.tgt&&!c.tgt.dead?c.tgt:me();
  if(c.role==='nav'||c.role==='racer'||c.role==='chase')return c.tgt;
  return null;
}
function plan(c){
  const ai=c.ai,d=ai.dir,hz=d===0||d===2,p=(hz?c.x:c.y)/T;
  const next=(d===0||d===1)?Math.floor(p/BS)*BS+BS:Math.floor((p-2)/BS)*BS;
  ai.plan=false;
  if(next<0||next>MAXI)return false;
  const valid=(nd,idx)=>(nd===0||nd===1)?idx<MAXI:idx>0;
  let opts=[];
  if(valid(d,next))opts.push(d);
  for(const nd of [(d+1)%4,(d+3)%4])if(valid(nd,ai.road))opts.push(nd);
  if(typeof segBlockedFrom==='function'){const ix=hz?next:ai.road,iy=hz?ai.road:next,ok=opts.filter(o=>!segBlockedFrom(ix,iy,o));if(ok.length)opts=ok}
  if(!opts.length)return false;
  let nd=opts[0];const tg=navTarget(c),away=c.role==='crook';
  if(tg||away){const ix=hz?next:ai.road,iy=hz?ai.road:next,cx=(ix+1)*T,cy=(iy+1)*T,ref=tg||P.car||P;let bs=away?-1:1e18;
    for(const o of opts){const s=hyp(ref.x-(cx+DX[o]*BS*T),ref.y-(cy+DY[o]*BS*T))+(away?R(0,300):0);if(away?s>bs:s<bs){bs=s;nd=o}}}
  else nd=(opts.includes(d)&&Math.random()<.45)?d:pick(opts);
  ai.next=next;ai.nd=nd;
  ai.turnAt=nd===d?((d===0||d===1)?(next+2)*T:next*T):(hz?laneX(nd,next):laneY(nd,next));
  ai.plan=true;return true;
}
function reorient(c){const ai=c.ai,d=((Math.round(c.a/(Math.PI/2))%4)+4)%4;ai.dir=d;
  const perp=((d===0||d===2)?c.y:c.x)/T;ai.road=clamp(Math.round((perp-1)/BS)*BS,0,MAXI);
  if(!plan(c)){ai.dir=(d+2)%4;plan(c)}}
function aiDrive(c,dt,aggr){
  const ai=c.ai;
  if(!ai.plan){if(aggr||c.role!=='traffic')reorient(c);else if(!plan(c)){c.gone=true;return}}
  if(!ai.plan){c.thr=0;c.hand=true;return}
  const d=ai.dir,hz=d===0||d===2,along=hz?c.x:c.y,sg=(d===0||d===1)?1:-1;
  const rem=(ai.turnAt-along)*sg;
  if(rem<=0){if(ai.nd!==d){ai.road=ai.next;ai.dir=ai.nd}if(!plan(c)){if(c.role==='traffic')c.gone=true;else ai.plan=false}c.thr=.3;return}
  let tx,ty;
  if(ai.nd!==d&&rem<46){const nd=ai.nd;if(hz){tx=ai.turnAt;ty=c.y+DY[nd]*44}else{ty=ai.turnAt;tx=c.x+DX[nd]*44}}
  else if(hz){tx=c.x+DX[d]*58;ty=laneY(d,ai.road)}else{ty=c.y+DY[d]*58;tx=laneX(d,ai.road)}
  const des=Math.atan2(ty-c.y,tx-c.x),diff=angDiff(c.a,des);
  c.steer=clamp(diff*2.6,-1,1);
  let want=aggr?ai.cruise*1.7:ai.cruise;
  if(ai.nd!==d&&rem<140)want=Math.min(want,ai.nd===(d+1)%4?115:150);
  if(Math.abs(diff)>.9)want=Math.min(want,110);
  if(!aggr){
    const fx=Math.cos(c.a),fy=Math.sin(c.a);let block=false;const look=c.l/2+42+Math.max(0,c.fs)*.25;
    for(const o of cars){if(o===c||o.air>0)continue;const dx=o.x-c.x,dy=o.y-c.y;if(dx*dx+dy*dy>16000)continue;const f=dx*fx+dy*fy,l=-dx*fy+dy*fx;if(f>0&&f<look+o.l/2-20&&Math.abs(l)<22){block=true;break}}
    if(!block)for(const p of peds){if(p.dead)continue;const dx=p.x-c.x,dy=p.y-c.y;if(dx*dx+dy*dy>8000)continue;const f=dx*fx+dy*fy,l=-dx*fy+dy*fx;if(f>0&&f<c.l/2+32&&Math.abs(l)<16){block=true;break}}
    if(!block&&!P.car&&!P.dead){const dx=P.x-c.x,dy=P.y-c.y,f=dx*fx+dy*fy,l=-dx*fy+dy*fx;if(f>0&&f<c.l/2+38&&Math.abs(l)<17){block=true;if(Math.random()<.01)tone(330,.25,.08*vol(c.x,c.y),'square')}}
    if(block){ai.wait=(ai.wait||0)+dt;if(ai.wait<2.5)want=0;else if(ai.wait>3.6)ai.wait=0}else ai.wait=0;
  }
  if(want===0){c.thr=0;c.hand=true}
  else{c.hand=false;c.thr=c.fs<want-12?1:(c.fs>want+25&&c.fs>15)?-.6:.12}
}
function steerTo(c,tx,ty,thr){const des=Math.atan2(ty-c.y,tx-c.x),diff=angDiff(c.a,des);c.steer=clamp(diff*2.6,-1,1);c.thr=thr;c.hand=Math.abs(diff)>1.3&&c.fs>220;return diff}
function stuckCheck(c,dt){
  if(c.stuckT>0){c.stuckT-=dt;c.thr=-1;c.steer=-c.steerMem;c.hand=false;if(c.stuckT<=0&&c.ai)c.ai.plan=false;return true}
  if(c.thr>0&&Math.abs(c.fs)<25){c.stuckA+=dt;if(c.stuckA>1){c.stuckT=.9;c.steerMem=(c.steer>=0?1:-1);c.stuckA=0}}else c.stuckA=0;
  return false;
}
function policeDrive(c,dt){
  if(stars()===0||P.dead||P.busted||P.hidden){aiDrive(c,dt,false);return}
  c.siren+=dt;
  if(stuckCheck(c,dt))return;
  const tg=me(),d=hyp(tg.x-c.x,tg.y-c.y),swat=c.role==='swat';
  if(d<430&&losClear(c.x,c.y,tg.x,tg.y)){
    if((!P.car||swat)&&d<(swat?230:130)){c.thr=c.fs>30?-1:0;c.hand=c.fs<30;c.steer=0}
    else steerTo(c,tg.x+(tg.vx||0)*.35,tg.y+(tg.vy||0)*.35,1);
    c.ai.plan=false;
    if(c.crew>0&&Math.abs(c.fs)<70&&((!P.car&&d<170)||(swat&&d<240)))dropCrew(c);
    if(c.type==='tanque'&&c.cool<=0&&d<420&&d>90){const a=Math.atan2(tg.y-c.y,tg.x-c.x);c.tur=a;bullets.push({k:'s',x:c.x+Math.cos(a)*36,y:c.y+Math.sin(a)*36,vx:Math.cos(a)*620,vy:Math.sin(a)*620,life:1.2,by:false,owner:c});c.cool=3.5;noise(.5,.6*vol(c.x,c.y),500)}
  }else aiDrive(c,dt,true);
}
function hunterDrive(c,dt){
  if(stuckCheck(c,dt))return;
  const tg=navTarget(c),d=hyp(tg.x-c.x,tg.y-c.y);
  if(d<420&&losClear(c.x,c.y,tg.x,tg.y)){steerTo(c,tg.x+(tg.vx||0)*.3,tg.y+(tg.vy||0)*.3,1);c.ai.plan=false;
    if(c.crew>0&&d<120&&!P.car&&tg===P)dropCrew(c)}
  else aiDrive(c,dt,true);
}
function navDrive(c,dt){
  if(c.frozen){c.thr=0;c.hand=true;c.steer=0;return}
  if(stuckCheck(c,dt))return;
  const tg=c.tgt;if(!tg){aiDrive(c,dt,false);return}
  const d=hyp(tg.x-c.x,tg.y-c.y);
  if(d<230&&losClear(c.x,c.y,tg.x,tg.y)){steerTo(c,tg.x,tg.y,d<60?.2:1);c.ai.plan=false}
  else aiDrive(c,dt,c.role==='racer'||c.fast);
}
function dropCrew(c){
  const role=c.role==='swat'?'swat':c.role==='army'?'soldier':c.role==='hunter'?'gang':'cop';
  for(let i=0;i<c.crew;i++){const s=i%2?1:-1,nx=-Math.sin(c.a)*s,ny=Math.cos(c.a)*s,back=(i>>1)*14;
    const dog=role==='cop'&&i===c.crew-1&&stars()>=3&&c.type==='policia';
    const p=makePed(c.x+nx*(c.w/2+9)-Math.cos(c.a)*back,c.y+ny*(c.w/2+9)-Math.sin(c.a)*back,dog?'dog':role,c.gang);if(role==='soldier')p.army=true;
    if(role==='gang')p.hostile=true;const [px,py]=resolveCircle(p.x,p.y,7);p.x+=px;p.y+=py;peds.push(p)}
  c.crew=0;c.driver=null;c.ai=null;c.role=null;
}
function ejectDriver(c,byPlayer){
  if(!c.driver||c.driver==='player')return null;
  if(c.role==='police'||c.role==='swat'||c.role==='hunter'||c.role==='army'){if(c.crew<1)c.crew=1;const before=peds.length;dropCrew(c);return peds[before]||null}
  const nx=-Math.sin(c.a),ny=Math.cos(c.a);
  const p=makePed(c.x-nx*(c.w/2+9),c.y-ny*(c.w/2+9),c.gang>=0?'gang':'civ',c.gang);
  const [px,py]=resolveCircle(p.x,p.y,7);p.x+=px;p.y+=py;
  if(byPlayer&&c.gang>=0){p.hostile=true;p.provoked=true;resp[c.gang]=Math.max(-100,resp[c.gang]-6)}
  else if(byPlayer&&Math.random()<.3){p.role='owner';p.chaseT=9;p.color=p.color}
  else{p.state='flee';p.flee={x:c.x,y:c.y};p.timer=5}
  peds.push(p);c.driver=null;c.ai=null;c.role=null;return p;
}
function damageCar(c,amt,byP){
  if(c.dead||amt<=0)return;
  if(c.type==='tanque')amt*=.15;
  if(c.upg.blind)amt*=.55;
  c.hp-=amt;
  if(byP&&(c.role==='police'||c.role==='swat'||c.role==='army'||c.role==='coast'))addHeat(amt*.6);
  if(c.hp<=0&&!c.burning){c.burning=c.fireSvc?22:2.6;c.byPlayer=byP;if(c.driver!=='player')ejectDriver(c,false)}
}
function zoneHit(c,nx,ny,amt){if(amt<=0||c.boat||c.plane)return;const co=Math.cos(c.a),si=Math.sin(c.a),f=nx*co+ny*si,l=-nx*si+ny*co;
  const z=Math.abs(f)>Math.abs(l)?(f>0?0:1):(l<0?2:3);c.dmg[z]=Math.min(100,c.dmg[z]+amt);
  if(z>=2&&c.dmg[z]>55&&!c.lost[z]){c.lost[z]=1;const s=z===2?-1:1;decal({type:'door',x:c.x-si*s*(c.w/2+8),y:c.y+co*s*(c.w/2+8),a:c.a+R(-.6,.6),c:c.color,r:0});noise(.2,.3*vol(c.x,c.y),1500)}
  if(z===0&&c.dmg[0]>70&&!c.lost[0]){c.lost[0]=1}}
function explosion(x,y,rad,by,src){
  for(let i=0;i<24;i++)part(x,y,R(-220,220)*rad/90,R(-220,220)*rad/90,R(.3,.8),R(6,16),pick(['#ffb02e','#ff6a1a','#ffe08a']),'fire');
  for(let i=0;i<14;i++)part(x+R(-10,10),y+R(-10,10),R(-50,50),R(-50,50),R(1,2.2),R(10,20),'#2b2b2b','smoke');
  decal({type:'scorch',x,y,r:rad*.45});
  noise(1.1,.9*Math.max(.2,vol(x,y)),600);shake=Math.max(shake,.5*vol(x,y)+.1);
  stats.explosions++;
  for(const p of peds){if(p.dead)continue;const d=hyp(p.x-x,p.y-y);if(d<rad)killPed(p,by);else if(d<rad*1.5){hurtPed(p,40,by);p.burn=3;p.burnBy=by}}
  for(const o of cars){if(o===src||o.dead)continue;const dx=o.x-x,dy=o.y-y,d=hyp(dx,dy)||1,rr=rad*1.25;
    if(d<rr){o.vx+=dx/d*260;o.vy+=dy/d*260;damageCar(o,80*(1-d/rr)+12,by);zoneHit(o,-dx/d,-dy/d,30)}}
  if(!P.car&&!P.dead){const d=hyp(P.x-x,P.y-y);if(d<rad*1.3)hurtPlayer(90*(1-d/(rad*1.45)))}
  if(heli&&!heli.down&&hyp(heli.x-x,heli.y-y)<rad)heliDamage(120,by);
  if(by)crime(x,y,25);
}
function explodeCar(c){
  c.burning=0;c.dead=true;c.hp=0;const by=c.byPlayer;
  if(P.car===c){P.car=null;c.driver=null;P.x=c.x;P.y=c.y;killPlayer()}
  explosion(c.x,c.y,c.type==='tanque'?110:90,by,c);
  if(c.trailer)explosion(c.trailer.x,c.trailer.y,60,by,c);
  if(by){stats.wrecked++;score(c.role==='police'||c.type==='policia'?120:60,c.x,c.y);if(c.type==='policia')addHeat(100)}
  if(c.tow){c.tow.towedBy=null;c.tow=null}if(c.towedBy){c.towedBy.tow=null;c.towedBy=null}
  c.driver=null;c.role=null;
}
function skidMark(c){
  const fx=Math.cos(c.a),fy=Math.sin(c.a),rx=-fy,ry=fx,b=c.l*.32,s=c.w*.36;
  if(skids.length>1600)skids.splice(0,4);
  skids.push(c.x-fx*b+rx*s,c.y-fy*b+ry*s,c.x-fx*b-rx*s,c.y-fy*b-ry*s);
}
function playerControls(c){
  if(state!=='play'){c.thr=0;c.steer=0;c.hand=true;return}
  if(touch.on&&hyp(touch.sx,touch.sy)>.2){
    const m=Math.min(1,hyp(touch.sx,touch.sy)),des=Math.atan2(touch.sy,touch.sx),df=angDiff(c.a,des);
    if(Math.abs(df)<2.1||c.fs>120){c.thr=m;c.steer=clamp(df*2.2,-1,1)}else{c.thr=-m;c.steer=-clamp(angDiff(c.a+Math.PI,des)*2.2,-1,1)}
  }else{
    c.thr=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);
    c.steer=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
  }
  c.hand=!!(keys.Space||touch.brake);
  if(settings.fuel&&c.fuel<=0&&!c.boat){if(c.thr>0){c.thr=0;if(Math.random()<.01)note('Sem combustível! Procura uma bomba de gasolina','#ff9a7a')}}
  if((keys.ShiftLeft||keys.ShiftRight||keys.KeyN||touch.nitro)&&c.upg.nitro&&c.nitro>=1&&c.nitroT<=0){c.nitroT=2.5;c.nitro=0;tone(140,.5,.12,'sawtooth');note('Nitro!','#7fd3ff')}
}
function updateCar(c,dt){
  if(c.burning>0){c.burning-=dt;if(Math.random()<.6)flame(c.x,c.y);
    if(Math.random()<.3)part(c.x,c.y,R(-15,15),R(-15,15),R(1,1.8),R(8,14),'#333','smoke');if(c.burning<=0){explodeCar(c);return}}
  else if(!c.dead&&c.hp<c.maxhp*.35&&Math.random()<.2)part(c.x+Math.cos(c.a)*c.l*.35,c.y+Math.sin(c.a)*c.l*.35,R(-15,15),R(-15,15),R(.8,1.5),R(5,10),'#6d6d6d','smoke');
  if(c.towedBy){c.cool-=dt;return}
  if(c.upg.nitro&&c.nitro<1)c.nitro=Math.min(1,c.nitro+dt/12);
  if(c.dead){c.thr=0;c.steer=0;c.hand=true}
  else if(c.driver==='player')playerControls(c);
  else if(c.driver==='p2')p2Controls(c);
  else if(c.driver==='npc'){
    if(c.role==='police'||c.role==='swat'||c.role==='army')policeDrive(c,dt);
    else if(c.role==='coast')boatChase(c,dt);
    else if(c.role==='hunter'||c.role==='det')hunterDrive(c,dt);
    else if(c.role==='nav'||c.role==='racer'||c.role==='chase')navDrive(c,dt);
    else if(c.role==='crook'){if(!stuckCheck(c,dt))aiDrive(c,dt,true)}
    else aiDrive(c,dt,false);
  }else if(c.driver==='script'&&c.ctrl)c.ctrl(c,dt);
  else{c.thr=0;c.steer=0;c.hand=true}
  if(c.wreck){c.thr=0}
  if(c.gone)return;
  if(c.track){trackStep(c,dt);return}
  if(c.plane&&planeStep(c,dt))return;
  if(settings.fuel&&c.driver==='player'&&c.thr>0&&!c.dead)c.fuel=Math.max(0,c.fuel-c.thr*dt/260);
  // fisica
  const air=c.air>0;
  const fs0=c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a);
  if(!air){const turn=(c.type==='mota'||c.bike||c.type==='carrinho'?3.3:c.type==='tanque'?1.6:2.7)*clamp(fs0/110,-1,1)*(1-Math.min(.35,Math.abs(fs0)/1700));
    c.a+=c.steer*turn*dt*(c.hand?1.4:1)+(c.flat&&Math.abs(fs0)>60?R(-.6,.6)*dt:0)}
  const nx=Math.cos(c.a),ny=Math.sin(c.a);
  let fs=c.vx*nx+c.vy*ny,ls=-c.vx*ny+c.vy*nx;
  const mx=carMax(c)*(c.nitroT>0?1.45:1);
  if(air){c.air-=dt;if(c.air<=0)land(c)}
  else{
    const acc=c.acc*(c.upg.motor?1.25:1)*(c.nitroT>0?2:1)*slopeAcc(c);fs+=slopeGrav(c)*dt;
    if(c.thr>0)fs+=(fs<-10?700:acc)*c.thr*dt;
    else if(c.thr<0)fs+=(fs>10?-760:-acc*.6)*(-c.thr)*dt;
    else fs-=Math.sign(fs)*Math.min(Math.abs(fs),110*dt);
    if(c.hand)fs-=Math.sign(fs)*Math.min(Math.abs(fs),(c.dead?600:c.driver==='player'&&skills.abs?420:270)*dt);
    fs=clamp(fs,-mx*.35,mx);fs-=fs*.12*dt;
    let grip=c.hand?1.6:9;if(raining)grip*=c.upg.pneus?.85:.6;if(weather==='neve')grip*=c.upg.pneus?.75:.55;if(c.flat)grip*=.4;if(c.type==='tanque')grip=14;
    grip*=talentGrip(c);if(c.gripK)grip*=c.gripK;
    if(c.slip>0){grip*=.1;c.slip-=dt;c.a+=c.steer*dt*1.5}
    if(c.boat||(c.amph&&c.inWater)){grip=c.hand?.8:2.6;fs-=fs*.35*dt}
    ls-=ls*Math.min(1,grip*dt);
    const drifting=!c.boat&&(Math.abs(ls)>110||(c.hand&&Math.abs(fs)>130)||(c.thr<0&&fs>200));
    if(!c.dead&&drifting){skidMark(c);if(c.driver==='player'&&Math.abs(ls)>150){c.drift+=dt;stats.driftT+=dt;if(c.drift>1){c.drift=0;score(15,c.x,c.y,'Derrapagem')}}}
    else c.drift=Math.max(0,c.drift-dt);
    if(c.boat&&!c.dead&&Math.abs(fs)>60&&Math.random()<.5)part(c.x-nx0(c)*c.l/2,c.y-ny0(c)*c.l/2,R(-20,20),R(-20,20),R(.4,.8),R(3,6),'rgba(230,245,255,.8)','smoke');
  }
  if(c.nitroT>0){c.nitroT-=dt;if(Math.random()<.8)part(c.x-nx*c.l/2,c.y-ny*c.l/2,-nx*120+R(-20,20),-ny*120+R(-20,20),.25,R(3,6),'#7fd3ff','fire')}
  c.vx=nx*fs-ny*ls;c.vy=ny*fs+nx*ls;c.fs=fs;
  c.x+=c.vx*dt;c.y+=c.vy*dt;
  // rampas
  if(!air&&!c.boat&&Math.abs(fs)>240)for(const r of ramps){if(Math.abs(r.x-c.x)>70||Math.abs(r.y-c.y)>70)continue;
    const inR=r.hz?(Math.abs(c.x-r.x)<20&&Math.abs(c.y-r.y)<T):(Math.abs(c.y-r.y)<20&&Math.abs(c.x-r.x)<T);
    if(inR&&Math.abs(angDiff(c.a,Math.atan2(DY[r.dir],DX[r.dir])))<.6&&fs>0){c.air=c.airMax=clamp(fs/480,.55,1.4);c.rampId=r.id;c.airX=c.x;c.airY=c.y;noise(.2,.3*vol(c.x,c.y),600);break}}
  // paredes
  let imp=0;
  let iqx=0,iqy=0;
  for(let i=0;i<c.circ;i++){const [x,y]=carCircle(c,i),[px,py]=resolveCircle(x,y,c.w/2,c.boat?'boat':c.amph?'amph':undefined);
    if(px||py){c.x+=px;c.y+=py;const d=hyp(px,py),qx=px/d,qy=py/d,vn=c.vx*qx+c.vy*qy;if(vn<0){c.vx-=1.3*vn*qx;c.vy-=1.3*vn*qy;if(-vn>imp){imp=-vn;iqx=qx;iqy=qy}}}}
  c.x=clamp(c.x,10,WORLD-10);c.y=clamp(c.y,10,WORLD-10);
  if(c.amph){const t=tileAt(c.x,c.y);c.inWater=t===WATER&&!(typeof sandAt==='function'&&sandAt(Math.floor(c.x/T),Math.floor(c.y/T)));if(c.inWater&&Math.abs(fs)>60&&Math.random()<.5)part(c.x-nx*c.l/2,c.y-ny*c.l/2,R(-20,20),R(-20,20),R(.4,.8),R(3,6),'rgba(230,245,255,.8)','smoke')}
  else if(!c.boat&&!c.dead&&c.air<=0&&sinkCheck(c))return;
  if(imp>130){damageCar(c,(imp-130)*.1,false);zoneHit(c,-iqx,-iqy,(imp-130)*.12);if(imp>190){sparks(c.x+nx*c.l/2,c.y+ny*c.l/2,6);noise(.18,.35*vol(c.x,c.y),900)}
    if((c.type==='mota'||c.bike)&&c.driver==='player'&&imp>170)bikeFall(c)}
  // reboque
  if(c.trailer){const t=c.trailer,hx=c.x-nx*c.l/2,hy=c.y-ny*c.l/2,dx=hx-t.x,dy=hy-t.y,d=hyp(dx,dy)||1;
    t.x=hx-dx/d*(t.l/2+4);t.y=hy-dy/d*(t.l/2+4);t.a=Math.atan2(dy,dx);
    const [px,py]=resolveCircle(t.x,t.y,t.w/2-2);t.x+=px*.5;t.y+=py*.5}
  if(c.tow){const t=c.tow,hx=c.x-nx*c.l/2,hy=c.y-ny*c.l/2,dx=hx-t.x,dy=hy-t.y,d=hyp(dx,dy)||1;
    t.x=hx-dx/d*(t.l/2+6);t.y=hy-dy/d*(t.l/2+6);t.a=Math.atan2(dy,dx);t.vx=c.vx;t.vy=c.vy;t.fs=c.fs}
  // tanque: torre
  if(c.type==='tanque'&&c.driver==='player'){const aim=playerAim();c.tur+=clamp(angDiff(c.tur,aim),-3*dt,3*dt)}
  else if(c.type==='tanque')c.tur+=angDiff(c.tur,c.a)*dt*2;
  c.cool-=dt;
}
function land(c){
  c.air=0;noise(.25,.4*vol(c.x,c.y),500);sparks(c.x,c.y,6);
  if(c.driver==='player'&&c.airMax>.6){stats.jumps++;score(Math.round(c.airMax*80),c.x,c.y,'Salto');
    if(c.rampId!=null&&!stuntDone.has(c.rampId)&&c.airMax>.75){stuntDone.add(c.rampId);P.money+=1000;msg('SALTO ÚNICO!  +$1 000',2.2,'#7fd3ff');jingle();autoSave()}}
  if(typeof onLand==='function')onLand(c);c.rampId=null;
}
function bikeFall(c){
  c.driver=null;P.car=null;const nx=Math.cos(c.a),ny=Math.sin(c.a);P.x=c.x+nx*22;P.y=c.y+ny*22;const [px,py]=resolveCircle(P.x,P.y,7);P.x+=px;P.y+=py;
  hurtPlayer(18);note('Caíste da mota!','#ff9a7a');
}

// ---------- peões ----------
const SKIN=['#f1c9a5','#d9a27a','#a86f4c','#6b4430','#ffdcb8'];
const HAIR=['#1a1a1a','#3b2516','#7a4b25','#c9a15a','#8a8a8a','#5a1a1a','#1d2a44'];
const CLOTH=['#e2d8c3','#3a6ea5','#a33b3b','#4f7f4a','#d9a441','#6c4f8f','#2d2d2d','#cfcfcf','#e07a5f','#3d9a9a','#f2f2f2','#7d5a3c'];
const NPCW={pistol:{rate:[.8,1.2],dmg:8,pel:1,sp:.15},smg:{rate:[.12,.18],dmg:5,pel:1,sp:.2},shot:{rate:[1.1,1.5],dmg:5,pel:4,sp:.25}};
function makePed(x,y,role,g){role=role||'civ';if(g==null)g=-1;
  const p={x,y,a:R(0,TAU),hp:30,role,g,color:pick(CLOTH),hair:pick(HAIR),skin:pick(SKIN),dir:RI(0,3),state:'walk',timer:R(1,3),walk:R(0,6),
    weapon:null,cool:R(.4,1.2),hostile:false,mission:false,flee:null,burn:0,burnBy:false,witness:null,inj:false,chaseT:0,home:{x,y},provoked:false,arm:false,shield:false,stun:0,foe:null};
  if(role==='cop'){p.hp=60;p.color='#21407f';p.hair='#0d1a3a';p.weapon='pistol'}
  else if(role==='swat'){p.hp=130;p.color='#1a1c22';p.hair='#0a0a0a';p.weapon='smg';p.arm=true;p.shield=Math.random()<.4}
  else if(role==='soldier'){p.hp=110;p.color='#4d5a32';p.hair='#2f3820';p.weapon='smg';p.arm=true}
  else if(role==='gang'){p.hp=60;p.color=GANGS[g]?GANGS[g].c:'#6b2a8f';p.hair='#151515';p.weapon=pick(['pistol','pistol','smg','shot']);p.arm=Math.random()<.2}
  else if(role==='guard'){p.hp=70;p.color='#2b2b2b';p.hair='#111';p.weapon=pick(['pistol','smg']);p.arm=Math.random()<.3}
  else if(role==='dog'){p.hp=40;p.color='#6b4a2a';p.hair='#3a2614'}
  else if(role==='robber'){p.hp=50;p.color='#3a3a3a';p.hair='#111';p.weapon='pistol'}
  else if(role==='buddy'){p.hp=160;p.color='#7a3fd6';p.hair='#1a1a1a';p.weapon='smg';p.arm=true}
  else if(role==='target'){p.hp=90;p.color='#d62828'}
  else if(role==='boss'){p.hp=220;p.weapon='smg';p.color=g>=0?shade(GANGS[g].c,-.3):'#c9a227'}
  return p}
function panic(x,y,r){for(const p of peds){if(p.role!=='civ'||p.witness||p.inj||p.boarded)continue;const d=hyp(p.x-x,p.y-y);if(d<r){p.state='flee';p.flee={x,y};p.timer=R(3,6)}}}
function npcShoot(p,ang){
  const w=NPCW[p.weapon]||NPCW.pistol;
  const spread=w.sp*(p.role==='buddy'?.6:1)*(weather==='nevoeiro'?1.5:1);
  for(let i=0;i<w.pel;i++){const a=ang+R(-spread,spread);bullets.push({k:'b',x:p.x+Math.cos(ang)*12,y:p.y+Math.sin(ang)*12,vx:Math.cos(a)*720,vy:Math.sin(a)*720,life:.7,dmg:w.dmg,by:p.role==='buddy',own:p.role==='buddy'?'buddy':undefined,owner:p})}
  p.cool=R(w.rate[0],w.rate[1]);
  part(p.x+Math.cos(ang)*13,p.y+Math.sin(ang)*13,0,0,.06,6,'#ffe9a0','flash');
  noise(.1,.3*vol(p.x,p.y),2200);panic(p.x,p.y,220);
}
function isHostile(p,pd,tg){
  if(P.dead||P.busted)return false;
  if(P.hidden&&pd>30)return false;
  switch(p.role){
    case 'cop':case 'swat':case 'dog':return stars()>0;
    case 'soldier':return baseAlarm>0||stars()>(p.army?0:0);
    case 'guard':case 'boss':case 'robber':return p.hostile;
    case 'zombie':return !P.roof;
    case 'gang':
      if(p.hostile)return pd<700;
      if(resp[p.g]<=-25&&pd<230&&losClear(p.x,p.y,tg.x,tg.y)){p.hostile=true;return true}
      return false;
  }
  if(p.melee&&p.hostile)return true;
  return false;
}
function updatePed(p,dt){
  if(p.inj||p.boarded){p.walk=0;return}
  if(p.stun>0){p.stun-=dt;p.walk=0;if(Math.random()<.2)part(p.x+R(-6,6),p.y+R(-6,6),0,0,.15,2,'#9fd8ff','spark');return}
  if(p.role==='buddy'){updateBuddy(p,dt);return}
  if(p.patrol&&!p.hostile){const t=p.patrol[p.pi||0],dx=t.x-p.x,dy=t.y-p.y,d=hyp(dx,dy);
    if(p.wait>0){p.wait-=dt;p.a+=Math.sin(now*1.7+p.x)*dt*1.4}else if(d<8){p.pi=((p.pi||0)+1)%p.patrol.length;p.wait=R(.8,1.8)}else{p.a=Math.atan2(dy,dx);p.x+=dx/d*48*dt;p.y+=dy/d*48*dt;p.walk+=dt*6}
    const [px,py]=resolveCircle(p.x,p.y,7);p.x+=px;p.y+=py;return}
  if(p.follow&&!P.dead){const d=hyp(P.x-p.x,P.y-p.y);if(d>30){const ang=Math.atan2(P.y-p.y,P.x-p.x);p.a=ang;const sp=d>200?175:140;p.x+=Math.cos(ang)*sp*dt;p.y+=Math.sin(ang)*sp*dt;p.walk+=dt*sp*.13}
    const [px,py]=resolveCircle(p.x,p.y,7);p.x+=px;p.y+=py;return}
  let mx=0,my=0,sp=0;const tg=me(),pd=hyp(tg.x-p.x,tg.y-p.y);
  if(p.foe){const f=p.foe;if(f.dead||hyp(f.x-p.x,f.y-p.y)>600)p.foe=null;else if(!isHostile(p,pd,tg)){const ang=Math.atan2(f.y-p.y,f.x-p.x),d=hyp(f.x-p.x,f.y-p.y);p.a=ang;
    if(d<300&&losClear(p.x,p.y,f.x,f.y)){p.cool-=dt;if(p.cool<=0){npcShoot(p,ang);p.cool*=1.5}}else{p.x+=Math.cos(ang)*90*dt;p.y+=Math.sin(ang)*90*dt;p.walk+=dt*12}
    const [px,py]=resolveCircle(p.x,p.y,7);p.x+=px;p.y+=py;return}}
  if(p.burn>0){p.burn-=dt;p.hp-=14*dt;if(Math.random()<.5)flame(p.x,p.y,R(3,6));
    if(p.hp<=0){killPed(p,p.burnBy);return}
    p.timer-=dt;if(p.timer<=0){p.a=R(0,TAU);p.timer=R(.3,.8)}sp=150;mx=Math.cos(p.a);my=Math.sin(p.a);
  }else if(p.role==='pass'){p.a=Math.atan2(tg.y-p.y,tg.x-p.x);p.walk=0;return}
  else if(isHostile(p,pd,tg)){
    const ang=Math.atan2(tg.y-p.y,tg.x-p.x);p.a=ang;sp=p.role==='swat'?105:p.role==='cop'?128:110;
    const los=pd<420&&losClear(p.x,p.y,tg.x,tg.y);
    if(p.role==='dog'||p.melee||p.role==='zombie'){sp=p.msp||200;if(pd<(p.role==='dog'?16:18)){sp=0;p.cool-=dt;if(p.cool<=0){p.cool=p.mcd||.5;if(!P.car)hurtPlayer(p.mdmg||7);else if(p.role==='zombie')damageCar(P.car,2,false);tone(p.role==='zombie'?90:260,.05,.08,'sawtooth')}}mx=Math.cos(ang);my=Math.sin(ang);p.x+=mx*sp*dt;p.y+=my*sp*dt;if(sp>0)p.walk+=dt*sp*.2;const [qx,qy]=resolveCircle(p.x,p.y,6);p.x+=qx;p.y+=qy;return}
    const shoots=p.role!=='cop'||stars()>=2;
    if(shoots&&los&&pd<330){if(pd<(p.role==='cop'?110:150))sp=0;p.cool-=dt;if(p.cool<=0)npcShoot(p,ang)}
    if(!shoots&&pd<14)sp=0;
    mx=Math.cos(ang);my=Math.sin(ang);
  }else if(p.role==='owner'&&p.chaseT>0&&!P.dead){
    p.chaseT-=dt;const ang=Math.atan2(tg.y-p.y,tg.x-p.x);p.a=ang;sp=135;mx=Math.cos(ang);my=Math.sin(ang);
    if(pd<18){sp=0;p.cool-=dt;if(p.cool<=0){p.cool=.6;if(!P.car)hurtPlayer(5);else damageCar(P.car,2,false);tone(120,.06,.1,'square')}}
    if(p.chaseT<=0){p.role='civ'}
  }else if(p.witness){
    const w=p.witness,ang=Math.atan2(w.to.y-p.y,w.to.x-p.x);p.a=ang;sp=125;mx=Math.cos(ang);my=Math.sin(ang);
    if(hyp(w.to.x-p.x,w.to.y-p.y)<24){if(blackout>0){note('A testemunha não conseguiu ligar: o apagão cortou os telefones','#9cc4ff')}else{addHeat(w.heat);note('Uma testemunha chamou a polícia!','#9cc4ff')}p.witness=null;p.state='walk'}
  }else if(p.state==='flee'){
    p.timer-=dt;sp=140;const ang=Math.atan2(p.y-p.flee.y,p.x-p.flee.x)+Math.sin(p.walk*.25)*.35;p.a=ang;mx=Math.cos(ang);my=Math.sin(ang);
    if(p.timer<=0)p.state='walk';
  }else{
    sp=p.role==='civ'?44:36;
    const ahead=tileAt(p.x+DX[p.dir]*14,p.y+DY[p.dir]*14);p.timer-=dt;
    if(!walkable(ahead)||(p.timer<=0&&Math.random()<.03)){
      const opts=[0,1,2,3].filter(d=>walkable(tileAt(p.x+DX[d]*22,p.y+DY[d]*22)));
      const nr=opts.filter(d=>d!==(p.dir+2)%4);
      p.dir=nr.length?pick(nr):opts.length?pick(opts):(p.dir+2)%4;p.timer=R(1.5,5);if(!opts.length)sp=0;
    }
    if(p.role==='guard'||p.role==='boss'||p.role==='soldier'){if(hyp(p.x-p.home.x,p.y-p.home.y)>90){p.dir=Math.abs(p.home.x-p.x)>Math.abs(p.home.y-p.y)?(p.home.x>p.x?0:2):(p.home.y>p.y?1:3)}sp=26}
    mx=DX[p.dir];my=DY[p.dir];p.a=Math.atan2(my,mx);
    if((p.role==='target'&&!p.calm||p.role==='runner')&&pd<210){p.state='flee';p.flee={x:tg.x,y:tg.y};p.timer=6}
    if((p.role==='guard'||p.role==='boss')&&pd<220&&losClear(p.x,p.y,tg.x,tg.y))alertGroup(p);
  }
  if(p.state==='flee'&&p.role==='runner')sp=152;
  p.x+=mx*sp*dt;p.y+=my*sp*dt;if(sp>0)p.walk+=dt*sp*.13;
  const [px,py]=resolveCircle(p.x,p.y,7);p.x+=px;p.y+=py;
}
function alertGroup(p){for(const o of peds){if((o.role==='guard'||o.role==='boss'||(o.role==='gang'&&o.g===p.g))&&hyp(o.x-p.x,o.y-p.y)<420)o.hostile=true}p.hostile=true}
function hurtPed(p,dmg,byP,ang,kind){
  if(p.dead)return;
  if(p.shield&&ang!=null&&(kind==='b'||kind==='n')&&Math.abs(angDiff(p.a,ang+Math.PI))<1.1){sparks(p.x+Math.cos(p.a)*10,p.y+Math.sin(p.a)*10,4);tone(1800,.03,.04,'square');return}
  if(p.arm&&kind!=='x')dmg*=.5;
  if(byP&&!p.arm)dmg*=talentDmg();
  p.hp-=dmg;blood(p.x,p.y,5);
  if(byP){
    if(p.role==='gang'){p.provoked=true;alertGroup(p)}
    else if(p.role==='guard'||p.role==='boss'||p.role==='soldier'){alertGroup(p);if(p.role==='soldier')baseAlarm=60}
    else if(p.role==='cop'||p.role==='swat'||p.role==='dog'){if(stars()<2)addHeat(Math.max(20,130-heat))}
    else if(p.role==='robber'){p.hostile=true}
    else if(!p.inj&&p.role!=='pass'){p.state='flee';p.flee={x:P.x,y:P.y};p.timer=6}
  }
  if(p.hp<=0)killPed(p,byP);
}
function killPed(p,byP){
  if(p.dead)return;p.hp=0;p.dead=true;blood(p.x,p.y,10);p.witness=null;
  decal({type:'body',x:p.x,y:p.y,a:p.a,c:p.color,h:p.hair,r:R(9,14)});
  if(byP){
    stats.kills++;
    if(p.role==='cop'||p.role==='swat'||p.role==='dog'){stats.cops++;addHeat(p.role==='dog'?60:150);score(40,p.x,p.y)}
    else if(p.role==='robber'){stats.heroes++;P.money+=p.loot||500;floatText(p.x,p.y,'Herói! +'+fmt(p.loot||500),'#7ee36a');heat=Math.max(0,heat-60)}
    else if(p.role==='buddy'){}
    else if(p.role==='gang'){stats.gangKills++;resp[p.g]=Math.max(-100,resp[p.g]-4);crime(p.x,p.y,10,p);score(25,p.x,p.y)}
    else if(p.role==='soldier'){addHeat(100);score(50,p.x,p.y)}
    else{crime(p.x,p.y,p.role==='civ'||p.role==='owner'?40:20,p);score(10,p.x,p.y)}
    panic(p.x,p.y,300);
    if(frenzy)frenzy.kills++;
  }
  if(M&&M.onKill)M.onKill(p,byP);
  if(p.role==='buddy'&&typeof buddyDied==='function')buddyDied(p);
  if(Math.random()<(p.role==='civ'?.25:.55)&&!p.inj&&p.role!=='dog'&&p.role!=='buddy'&&p.role!=='robber'){
    const t=p.weapon?(p.weapon==='pistol'?'pistol':p.weapon):'cash';
    pickups.push({x:p.x+R(-6,6),y:p.y+R(-6,6),type:t,on:true,t:0,temp:30,amt:t==='cash'?RI(1,6)*10:0});
  }
}
function crime(x,y,amt,victim){
  if(typeof cameraSees==='function')cameraSees(x,y);
  if(stars()>0){addHeat(amt);return}
  for(const c of cars)if((c.role==='police'||c.role==='swat')&&hyp(c.x-x,c.y-y)<520&&losClear(c.x,c.y,x,y)){addHeat(amt);return}
  for(const p of peds)if((p.role==='cop'||p.role==='swat')&&!p.dead&&hyp(p.x-x,p.y-y)<480&&losClear(p.x,p.y,x,y)){addHeat(amt);return}
  let best=null,bd=340;
  for(const p of peds){if(p===victim||p.dead||p.role!=='civ'||p.inj)continue;const d=hyp(p.x-x,p.y-y);if(d<bd&&losClear(p.x,p.y,x,y)){bd=d;best=p}}
  if(!best)return;
  if(best.witness){best.witness.heat+=amt;return}
  let ph=null,pd=1e9;for(const s of phones){const d=hyp(s.x-best.x,s.y-best.y);if(d<pd){pd=d;ph=s}}
  best.witness={heat:amt,to:ph};best.state='walk';
}

// ---------- jogador ----------
const WEAP=[
 {n:'Punhos',melee:true,rate:.38},
 {n:'Pistola',rate:.3,dmg:34,spd:950,sp:.035,pel:1,snd:[.12,.45,2600]},
 {n:'Submetralhadora',rate:.085,dmg:20,spd:980,sp:.09,pel:1,snd:[.08,.35,2800]},
 {n:'Caçadeira',rate:.8,dmg:24,spd:820,sp:.22,pel:6,snd:[.25,.7,1500]},
 {n:'Lança-chamas',rate:.035,flame:true},
 {n:'Granadas',rate:.75,thrown:'g'},
 {n:'Cocktail molotov',rate:.75,thrown:'m'},
 {n:'Lança-mísseis',rate:1.1,rocket:true},
 {n:'Bastão',melee:true,rate:.45,bat:true},
 {n:'Taser',rate:.9,taser:true},
 {n:'Pistola de pregos',rate:.13,dmg:15,spd:900,sp:.06,pel:1,nail:true,snd:[.05,.22,4200]},
 {n:'Minas',rate:.7,mine:true},
];
function hurtPlayer(d){if(P.dead||P.busted||d<=0||P.hidden||P.roll>0)return;
  if(P.armor>0){const a=Math.min(P.armor,d*.7);P.armor-=a;d-=a}
  P.hp-=d;hurtFlash=.35;blood(P.x,P.y,4);if(P.hp<=0)killPlayer()}
function playerTakesHit(d){if(P.car)damageCar(P.car,d*.4,false);else hurtPlayer(d)}
function killPlayer(){if(P.dead)return;P.hp=0;P.dead=true;P.deadT=3.5;P.burn=0;
  if(P.car){P.car.driver=null;P.x=P.car.x;P.y=P.car.y;P.car=null}
  decal({type:'body',x:P.x,y:P.y,a:P.a,c:'#e9e4d6',h:'#2a1b10',r:13});
  const lost=Math.floor(P.money*.1);P.money-=lost;P.ammo=freshAmmo();P.w=0;P.armor=0;P.hidden=null;
  msg('MORRESTE',3.4,'#ff4b3a');if(lost)note('Conta do hospital: -'+fmt(lost),'#ff8a7a');
  endFrenzy(false);if(M)failMission('');if(typeof onPlayerDown==='function')onPlayerDown('dead');
}
function bust(){if(P.busted||P.dead)return;P.busted=true;P.deadT=3.5;
  if(P.car){P.car.driver=null;P.car=null}
  const lost=Math.floor(P.money*.2);P.money-=lost;
  if(P.ammo.some((v,i)=>i>0&&v>0))P.confiscated=P.ammo.slice();
  P.ammo=freshAmmo();P.w=0;P.hidden=null;
  msg('PRESO!',3.4,'#5aa0ff');note((lost?'Fiança: -'+fmt(lost)+'. ':'')+(P.confiscated?'As armas ficaram apreendidas na esquadra.':''),'#9cc4ff');
  endFrenzy(false);if(M)failMission('');if(typeof onPlayerDown==='function')onPlayerDown('busted');
}
function respawn(){
  const sp=P.busted?STATION:HOSP;P.x=sp.x;P.y=sp.y;P.hp=P.maxhp;P.dead=P.busted=false;P.arrest=0;P.warned=false;heat=0;P.burn=0;baseAlarm=0;
  peds=peds.filter(p=>p.role!=='cop'&&p.role!=='swat'&&p.role!=='dog'&&!p.army);cars=cars.filter(c=>!(c.role==='police'||c.role==='swat'||c.role==='army'||c.role==='coast'));heli=null;roadblocks.length=0;
  cam.x=P.x;cam.y=P.y;
}
function playerAim(){
  if(!touch.on&&now-mouse.t<4){const wx=(mouse.x-W/2)/zoom+cam.x,wy=(mouse.y-H/2)/zoom+cam.y,o=me();return Math.atan2(wy-o.y,wx-o.x)}
  const t=autoTarget(P.car?P.car.tur:P.a,P.car?Math.PI:.75);if(t){const o=me();return Math.atan2(t.y-o.y,t.x-o.x)}
  return P.car?P.car.a:P.a;
}
function autoTarget(face,cone){
  let best=null,bd=1e9;const o=me();
  for(const p of peds){if(p.dead||p.inj)continue;const threat=p.role!=='buddy'&&(p.role==='target'||p.role==='boss'||((p.role==='cop'||p.role==='swat'||p.role==='dog')&&stars()>0)||((p.role==='gang'||p.role==='guard'||p.role==='soldier'||p.role==='robber')&&p.hostile)||(frenzy&&p.role!=='pass'));
    if(!threat)continue;
    const d=hyp(p.x-o.x,p.y-o.y);if(d>380)continue;const ad=Math.abs(angDiff(face,Math.atan2(p.y-o.y,p.x-o.x)));
    if((ad<cone||d<160)&&d<bd&&losClear(o.x,o.y,p.x,p.y)){bd=d;best=p}}
  if(!best&&M&&M.hitCar&&!M.hitCar.dead){const c=M.hitCar;if(hyp(c.x-o.x,c.y-o.y)<380)best=c}
  return best;
}
function fireWeapon(w,ox,oy,a,by,own){
  const wp=WEAP[w];own=own||(by?'p1':undefined);
  if(wp.taser){bullets.push({k:'t',x:ox+Math.cos(a)*12,y:oy+Math.sin(a)*12,vx:Math.cos(a)*620,vy:Math.sin(a)*620,life:.35,by,own});tone(2400,.08,.06,'sawtooth');return}
  if(wp.mine){mines.push({x:ox,y:oy,arm:1.2,by,own});tone(500,.06,.08,'square');return}
  if(wp.flame){for(let i=0;i<2;i++){const aa=a+R(-.12,.12),s=R(320,420);bullets.push({k:'f',x:ox+Math.cos(a)*14,y:oy+Math.sin(a)*14,vx:Math.cos(aa)*s,vy:Math.sin(aa)*s,life:R(.3,.42),by})}
    if(Math.random()<.3)noise(.08,.15,700);return}
  if(wp.rocket){bullets.push({k:'r',x:ox+Math.cos(a)*16,y:oy+Math.sin(a)*16,vx:Math.cos(a)*560,vy:Math.sin(a)*560,life:2,by,own});noise(.4,.5,900);return}
  if(wp.thrown){bullets.push({k:wp.thrown,x:ox+Math.cos(a)*12,y:oy+Math.sin(a)*12,vx:Math.cos(a)*400,vy:Math.sin(a)*400,z:6,vz:170,life:wp.thrown==='g'?1.5:3,by,own,spin:0});tone(300,.05,.06,'triangle');return}
  const sp=wp.sp*(own==='p1'?talentSpread():1);
  for(let i=0;i<wp.pel;i++){const aa=a+R(-sp,sp);bullets.push({k:wp.nail?'n':'b',x:ox+Math.cos(a)*12,y:oy+Math.sin(a)*12,vx:Math.cos(aa)*wp.spd,vy:Math.sin(aa)*wp.spd,life:.6,dmg:wp.dmg,by,own})}
  part(ox+Math.cos(a)*14,oy+Math.sin(a)*14,0,0,.06,w===3?10:7,'#ffe9a0','flash');
  noise(wp.snd[0],wp.snd[1],wp.snd[2]);
}
function shoot(){
  let w=P.frenzyW>=0?P.frenzyW:P.w;
  if(P.frenzyW<0&&P.ammo[w]<=0){P.w=0;w=0}
  const useMouse=!touch.on&&now-mouse.t<4;
  let a=P.a;if(!useMouse&&w!==0){const t=autoTarget(P.a,.75);if(t){a=Math.atan2(t.y-P.y,t.x-P.x);P.a=a}}
  if(WEAP[w].melee){punch(WEAP[w].bat?30:14,WEAP[w].bat?32:24);P.cool=WEAP[w].rate;return}
  fireWeapon(w,P.x,P.y,a,true);
  if(P.frenzyW<0)P.ammo[w]--;
  P.cool=WEAP[w].rate;
  panic(P.x,P.y,340);
  if(w!==4||Math.random()<.1)for(const p of peds)if((p.role==='cop'||p.role==='swat')&&!p.dead&&hyp(p.x-P.x,p.y-P.y)<380){addHeat(heat<20?25:3);break}
}
function punch(dmg,range){
  dmg=dmg||14;range=range||24;P.punch=.18;tone(160,.05,.08,'square');
  P.combo=now-(P.lastPunch||-9)<.75?(P.combo||0)+1:1;P.lastPunch=now;const fin=P.combo>=3;if(fin){P.combo=0;dmg*=2.5;floatText(P.x+Math.cos(P.a)*20,P.y+Math.sin(P.a)*20,'COMBO!','#ffd66a');shake=Math.max(shake,.15)}
  const fx=Math.cos(P.a),fy=Math.sin(P.a);
  for(const p of peds){if(p.dead||p.role==='buddy')continue;const dx=p.x-P.x,dy=p.y-P.y,d=hyp(dx,dy);if(d<range&&(dx*fx+dy*fy)>0){hurtPed(p,dmg,true,null,'m');p.x+=fx*(fin?40:10);p.y+=fy*(fin?40:10);if(fin)p.stun=Math.max(p.stun,.8);noise(.06,.3,700);if(M&&M.onPunch)M.onPunch(p);break}}
  if(range>24)for(const c of cars){if(c.dead||c===P.car)continue;if(inCar(c,P.x+fx*20,P.y+fy*20)){damageCar(c,6,true);zoneHit(c,-fx,-fy,8);sparks(P.x+fx*20,P.y+fy*20,3);break}}
}
function driveBy(c){
  const ws=[2,1,3,10].filter(w=>P.ammo[w]>0);if(!ws.length&&P.frenzyW<0){note('Sem munição para disparar da janela');c.cool=1;return}
  const w=P.frenzyW>=0&&P.frenzyW<4?P.frenzyW:(ws.includes(P.w)?P.w:ws[0]);
  const aim=playerAim();
  if(c.type==='mota'||c.type==='motaagua'||c.bike){fireWeapon(w,c.x+Math.cos(aim)*10,c.y+Math.sin(aim)*10,aim,true);if(P.frenzyW<0)P.ammo[w]--;c.cool=WEAP[w].rate*1.1;panic(c.x,c.y,300);return}
  const side=angDiff(c.a,aim)>0?1:-1,a=c.a+side*Math.PI/2+clamp(angDiff(c.a+side*Math.PI/2,aim),-.5,.5);
  fireWeapon(w,c.x-Math.sin(c.a)*side*(c.w/2+2),c.y+Math.cos(c.a)*side*(c.w/2+2),a,true);
  if(P.frenzyW<0)P.ammo[w]--;c.cool=WEAP[w].rate*1.2;panic(c.x,c.y,300);
}
function vehicleFire(c){
  if(c.cool>0)return;
  if(c.type==='tanque'){bullets.push({k:'s',x:c.x+Math.cos(c.tur)*36,y:c.y+Math.sin(c.tur)*36,vx:Math.cos(c.tur)*720,vy:Math.sin(c.tur)*720,life:1.4,by:true});c.cool=.9;noise(.5,.8,500);shake=Math.max(shake,.25);return}
  if(c.type==='reboque'){toggleTow(c);c.cool=.6;return}
  if(c.heli){if(c.alt>.3){const a=playerAim();bullets.push({k:'b',x:c.x+Math.cos(a)*20,y:c.y+Math.sin(a)*20,vx:Math.cos(a)*1000+R(-40,40),vy:Math.sin(a)*1000+R(-40,40),life:.7,dmg:22,by:true,own:'p1'});noise(.05,.3,2600);c.cool=.08}return}
  if(c.plane){if(c.alt>.5){bullets.push({k:'bomb',x:c.x,y:c.y,vx:c.vx*.9,vy:c.vy*.9,z:40,life:.9,by:true,own:'p1'});c.cool=1.2;tone(300,.3,.08,'triangle')}else c.cool=.3;return}
  if(c.type==='bombeiros'){const a=playerAim();for(let i=0;i<2;i++){const aa=a+R(-.08,.08),s=R(430,520);bullets.push({k:'w',x:c.x+Math.cos(c.a)*c.l*.3,y:c.y+Math.sin(c.a)*c.l*.3,vx:Math.cos(aa)*s+c.vx,vy:Math.sin(aa)*s+c.vy,life:.5,by:true})}c.cool=.03;return}
  driveBy(c);
}
function nextWeapon(){for(let i=1;i<=NW;i++){const w=(P.w+i)%NW;if(P.ammo[w]>0){P.w=w;note(WEAP[w].n);tone(880,.05,.08);return}}}
function exitSpot(c){
  for(const extra of [11,24,40,60])for(const s of [-1,1]){const nx=-Math.sin(c.a)*s,ny=Math.cos(c.a)*s,ex=c.x+nx*(c.w/2+extra),ey=c.y+ny*(c.w/2+extra);
    const t=tileAt(ex,ey);if(t!==BLD&&t!==WATER)return [ex,ey]}
  for(const extra of [20,40])for(const s of [-1,1]){const ex=c.x+Math.cos(c.a)*s*(c.l/2+extra),ey=c.y+Math.sin(c.a)*s*(c.l/2+extra),t=tileAt(ex,ey);if(t!==BLD&&t!==WATER)return [ex,ey]}
  return null}
function leapTarget(c){
  if(c.boat||c.plane||Math.abs(c.fs)<90)return null;
  for(const o of cars){if(o===c||o.dead||o.boat||o.plane||o.driver==='player')continue;const d=hyp(o.x-c.x,o.y-c.y);if(d>(c.w+o.w)/2+24)continue;
    if(hyp(o.vx-c.vx,o.vy-c.vy)<110&&Math.abs(o.fs)>90)return o}
  return null}
function toggleCar(){
  if(P.dead||P.busted||state!=='play')return;
  if(P.hidden){unhide();return}
  if(interactSite())return;
  if(P.car){const c=P.car;
    if(typeof trainBoard==='function'&&trainBoard())return;
    const lt=leapTarget(c);
    if(lt){c.driver=null;c.thr=0;const wasNpc=!!lt.driver;if(wasNpc)ejectDriver(lt,true);lt.driver='player';lt.ai=null;lt.role=null;P.car=lt;stats.stolen++;msg('SALTO PARA O '+CNAME[lt.type].toUpperCase()+'!',1.6,'#7fd3ff');noise(.3,.4,900);if(wasNpc)crime(lt.x,lt.y,18);return}
    if(c.plane&&c.alt>.05){c.driver=null;c.thr=0;P.car=null;P.x=c.x;P.y=c.y;P.chute=2;P.warned=false;msg('PÁRA-QUEDAS!',1.6,'#7fd3ff');c.byPlayer=true;return}
    if(Math.abs(c.fs)>220&&c.type!=='mota'&&c.type!=='motaagua')return;
    const sp=exitSpot(c);
    if(sp){if(c.tow){}c.driver=null;P.car=null;P.x=sp[0];P.y=sp[1];P.warned=false;if(M&&M.svc)endService('Serviço terminado');if(typeof onExitCar==='function')onExitCar(c);return}
    if(c.boat)note('Encosta o barco a um cais ou à margem para sair','#9cc4ff');
    return}
  let bc=null,bd=46;
  for(const c of cars){if(c.dead||c.burning||c.towedBy||c.driver==='p2')continue;const d=hyp(c.x-P.x,c.y-P.y)-c.l*.25-(c.boat?26:0);if(d<bd){bd=d;bc=c}}
  if(!bc)return;
  if(bc.driver){if(Math.abs(bc.fs)>100)return;
    const cop=bc.role==='police'||bc.role==='swat';
    ejectDriver(bc,true);
    if(cop)addHeat(heat<120?140-heat:60);else crime(bc.x,bc.y,18);}
  bc.driver='player';bc.ai=null;bc.role=null;bc.frozen=false;P.car=bc;stats.stolen++;
  tone(220,.08,.1,'square');
  if(bc.type==='tanque'&&!bc.seen){bc.seen=true;note('Tanque! Clique ou J para disparar o canhão','#cfe08a')}
  if(bc.plane&&!bc.seen){bc.seen=true;note('Avioneta: acelera a fundo na pista para levantar voo. Para aterrar, abranda (S) sobre estrada ou pista.','#cfe08a')}
  if(bc.type==='reboque'&&!bc.seen){bc.seen=true;note('Reboque: encosta a traseira a um carro vazio e dispara (clique/J) para o prender','#cfe08a')}
  if(bc.wreck)note('Este clássico está sem motor. Precisa de ser rebocado até à oficina do Mestre Zeca','#cfe08a');
  if(bc.heli&&!bc.seen){bc.seen=true;note('Helicóptero: W/S para a frente e para trás, A/D para virar, Espaço para descer. Clique dispara.','#cfe08a')}
  if(bc.sig&&!bc.sigSeen){bc.sigSeen=true;msg(bc.sig.name.toUpperCase(),2,bc.sig.col);note('Carro de assinatura dos '+GANGS[bc.sig.g].n+'. Buzina com H.','#ffd66a')}
  if(typeof onEnterCar==='function')onEnterCar(bc);
}
function updatePlayer(dt){
  if(P.dead||P.busted){P.deadT-=dt;if(P.deadT<=0)respawn();return}
  P.hitCd-=dt;P.punch-=dt;
  if(P.chute>0){P.chute-=dt;P.x+=Math.cos(P.a)*40*dt;P.y+=Math.sin(P.a)*40*dt;if(P.chute<=0){const [px,py]=resolveCircle(P.x,P.y,7);P.x+=px;P.y+=py;if(tileAt(P.x,P.y)===WATER){const sp=nearestLand(P.x,P.y);P.x=sp.x;P.y=sp.y;note('Aterraste na água e nadaste até à margem')}}return}
  if(P.stunT>0){P.stunT-=dt;return}
  if(P.onTrain){trainRide(dt);return}
  P.roll=(P.roll||0)-dt;P.rollCd=(P.rollCd||0)-dt;
  if(P.hidden){P.x=P.hidden.x;P.y=P.hidden.y;if(state==='play'&&(keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight||(touch.on&&hyp(touch.sx,touch.sy)>.5)))unhide();return}
  if(P.burn>0){P.burn-=dt;hurtPlayer(10*dt);if(Math.random()<.5)flame(P.x,P.y,R(3,6));if(P.car)P.burn=0}
  if(P.car){const c=P.car;P.x=c.x;P.y=c.y;P.a=c.a;P.vx=c.vx;P.vy=c.vy;
    if(c.burning>0&&!P.warned){msg('SAI DO CARRO!',1.6,'#ff5a3c');P.warned=true}
    if(state==='play'&&(mouse.down||keys.KeyJ||keys.ControlLeft||keys.KeyX||touch.fire))vehicleFire(c);
    return}
  let ix=0,iy=0;
  if(state==='play'){
    if(keys.KeyW||keys.ArrowUp)iy-=1;if(keys.KeyS||keys.ArrowDown)iy+=1;if(keys.KeyA||keys.ArrowLeft)ix-=1;if(keys.KeyD||keys.ArrowRight)ix+=1;
    if(touch.on&&hyp(touch.sx,touch.sy)>.15){ix=touch.sx;iy=touch.sy}
  }
  const m=hyp(ix,iy);if(m>1){ix/=m;iy/=m}
  if(state==='play'&&(keys.ShiftLeft||keys.ShiftRight)&&P.rollCd<=0&&m>.1&&!P.roof){P.roll=.32;P.rollCd=.9;P.rollA=Math.atan2(iy,ix);tone(200,.08,.06,'triangle')}
  const spd=P.roll>0?340:155;if(P.roll>0){ix=Math.cos(P.rollA);iy=Math.sin(P.rollA)}
  P.vx=ix*spd;P.vy=iy*spd;P.x+=P.vx*dt;P.y+=P.vy*dt;
  const [px,py]=P.roof?[0,0]:resolveCircle(P.x,P.y,7);P.x+=px;P.y+=py;if(P.roof)roofStep(dt);
  P.x=clamp(P.x,8,WORLD-8);P.y=clamp(P.y,8,WORLD-8);
  if(m>.1)P.walk+=dt*16*Math.min(1,m);
  const useMouse=!touch.on&&now-mouse.t<4;
  if(useMouse)P.a=playerAim();else if(m>.1)P.a=Math.atan2(iy,ix);
  P.cool-=dt;
  if(state==='play'&&(keys.Space||keys.KeyJ||mouse.down||touch.fire)&&P.cool<=0)shoot();
  for(const k of pickups){if(!k.on)continue;if(hyp(k.x-P.x,k.y-P.y)<20)takePickup(k)}
  for(const k of pkgs){if(!k.got&&hyp(k.x-P.x,k.y-P.y)<20)takePackage(k)}
  for(const f of frenzies){if(!f.done&&!frenzy&&!M&&hyp(f.x-P.x,f.y-P.y)<22)startFrenzy(f)}
}
function takePickup(k){
  k.on=false;k.t=k.temp?0:45;
  const give=(w,n,label)=>{P.ammo[w]+=n;if(P.w===0||WEAP[P.w].melee||P.ammo[P.w]<=0||w>P.w)P.w=w;note(label,'#ffd66a')};
  switch(k.type){
    case 'pistol':give(1,24,'Pistola +24');break;
    case 'smg':give(2,90,'Submetralhadora +90');break;
    case 'shot':give(3,16,'Caçadeira +16');break;
    case 'flame':give(4,250,'Lança-chamas');break;
    case 'gren':give(5,6,'Granadas +6');break;
    case 'molo':give(6,6,'Molotov +6');break;
    case 'rocket':give(7,6,'Lança-mísseis +6');break;
    case 'bat':if(P.ammo[8]<=0)P.ammo[8]=1;P.w=8;note('Bastão','#ffd66a');break;
    case 'taser':give(9,8,'Taser +8');break;
    case 'nails':give(10,80,'Pistola de pregos +80');break;
    case 'mine':give(11,4,'Minas +4');break;
    case 'health':P.hp=Math.min(P.maxhp,P.hp+50);note('Saúde +50','#ff8a8a');break;
    case 'armor':P.armor=Math.min(100,P.armor+60);note('Colete +60','#7fb6ff');break;
    default:{const v=k.amt||RI(2,6)*50;P.money+=v;floatText(k.x,k.y,'+'+fmt(v))}
  }
  tone(990,.07,.1,'triangle');tone(1320,.09,.08,'triangle',.06);
  if(k.temp)k.gone=true;
}
