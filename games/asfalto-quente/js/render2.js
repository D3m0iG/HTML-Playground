// ===== lote 3: desenho =====
Object.assign(SITE_ICON,{escada:['#e0a81e','⇡'],bueiro:['#6a6f78','◎'],carrossel:['#ff7ac8','✿'],tiro:['#e2412f','◉'],choque:['#38c6d9','◍'],cambista:['#d62828','₿'],funi:['#e8c547','⇕'],advogado:['#6a5a8a','§'],roupa:['#c94f7c','👕'],
  pizza:['#e2412f','◔'],clube:['#7a2a2a','✊'],vagabundo:['#8a8a5a','✗'],comicio:['#c9a227','★'],oficina2:['#a8562a','⚙'],deposito:['#3f8a4f','♻'],cafe:['#4a7a9a','☕'],mae:['#d98aa8','♥'],escola:['#2a6aa8','🚗'],estacao:['#c2412a','🚉'],agulha:['#e8c547','⑂'],celeiro:['#a8322a','⌂'],casino:['#1a3a5a','♣']});
const SAND_COL='#d9c58f';
const _drawGround=drawGround;drawGround=function(){_drawGround();
  // bancos de areia
  const low=tideLvl();if(low<.45){const a=clamp((.45-low)/.15,0,1);ctx.globalAlpha=a;for(const [x0,x1,y0,y1] of SANDS){if(!vis((x0+1)*T,(y0+y1)/2*T,(y1-y0)*T))continue;ctx.fillStyle=SAND_COL;rr(x0*T+6,y0*T+6,(x1-x0+1)*T-12,(y1-y0+1)*T-12,40);ctx.fill();ctx.fillStyle='rgba(120,90,40,.25)';for(let y=y0;y<=y1;y++)ctx.fillRect(x0*T+20,y*T+30,(x1-x0+1)*T-40,3)}ctx.globalAlpha=1}
  // Bairro Alto (inclinação)
  if(vis(65*T,10*T,20*T)){const g=ctx.createLinearGradient(0,0,0,20*T);g.addColorStop(0,'rgba(255,230,180,.10)');g.addColorStop(1,'rgba(0,0,0,.10)');ctx.fillStyle=g;ctx.fillRect(50*T,0,30*T,20*T)}
  // funicular
  if(vis(FUNI.x,(FUNI.y0+FUNI.y1)/2,FUNI.y1)){ctx.fillStyle='#4a3f36';ctx.fillRect(FUNI.x-14,FUNI.y0-30,28,FUNI.y1-FUNI.y0+60);ctx.fillStyle='#b8b8b8';ctx.fillRect(FUNI.x-9,FUNI.y0-30,3,FUNI.y1-FUNI.y0+60);ctx.fillRect(FUNI.x+6,FUNI.y0-30,3,FUNI.y1-FUNI.y0+60);ctx.strokeStyle='#2a2a2a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(FUNI.x,FUNI.y0-30);ctx.lineTo(FUNI.x,FUNI.y1+30);ctx.stroke()}
  // feira popular
  if(vis(fair.arena.x+T*3,fair.arena.y+T*3,T*5)){const a=fair.arena;ctx.fillStyle='#3a3c48';rr(a.x,a.y,a.w,a.h,18);ctx.fill();ctx.strokeStyle='#ff4bd0';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.08)';ctx.lineWidth=1;for(let k=0;k<a.w;k+=24){ctx.beginPath();ctx.moveTo(a.x+k,a.y);ctx.lineTo(a.x+k,a.y+a.h);ctx.stroke()}
    const c=fair.car;ctx.save();ctx.translate(c.x,c.y);ctx.fillStyle='#ffe0f0';ctx.beginPath();ctx.arc(0,0,44,0,TAU);ctx.fill();ctx.rotate(now*.8);for(let i=0;i<8;i++){ctx.rotate(TAU/8);ctx.fillStyle=i%2?'#ff4bd0':'#38c6d9';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,44,0,TAU/8);ctx.fill();ctx.fillStyle='#ffc21a';ctx.beginPath();ctx.arc(32,6,5,0,TAU);ctx.fill()}ctx.restore();
    const w=fair.wheel;ctx.save();ctx.translate(w.x,w.y);ctx.strokeStyle='#d9d9d9';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,40,0,TAU);ctx.stroke();ctx.rotate(now*.3);for(let i=0;i<8;i++){ctx.rotate(TAU/8);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(40,0);ctx.stroke();ctx.fillStyle=['#e2412f','#f2c230','#3aa35a','#2f7fd9'][i%4];ctx.fillRect(36,-5,10,10)}ctx.restore();
    const t=fair.sites[1];ctx.fillStyle='#7a2a1a';ctx.fillRect(t.x-40,t.y-34,80,20);ctx.fillStyle='#f2f2f2';for(let k=-40;k<40;k+=16)ctx.fillRect(t.x+k,t.y-34,8,20)}
  // estádio: relvado visível nas bancadas laterais
  // linhas de comboio: desvio e cais das estações
  if(vis(2*T,(RAIL_ROW-1)*T,4*T)){ctx.strokeStyle=agulha==='desvio'?'#ffd23a':'#8a8a8a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(4*T,TRAIN_Y);ctx.quadraticCurveTo(2*T,TRAIN_Y,0,(RAIL_ROW-.4)*T);ctx.stroke()}
  for(const s of STATIONS3){if(!vis(s.x,s.y,80))continue;ctx.fillStyle='rgba(200,190,170,.85)';ctx.fillRect(s.x-T*.9,(RAIL_ROW+1)*T,T*1.8,10);ctx.fillStyle='#c2412a';ctx.fillRect(s.x-T*.9,(RAIL_ROW+1)*T+10,T*1.8,3)}
  // casino flutuante
  if(vis(ship.x,ship.y,ship.h)){ctx.fillStyle='rgba(0,0,0,.3)';rr(ship.x-ship.w/2+8,ship.y-ship.h/2+10,ship.w,ship.h,40);ctx.fill();ctx.fillStyle='#f2efe6';ctx.beginPath();ctx.moveTo(ship.x,ship.y-ship.h/2-20);ctx.quadraticCurveTo(ship.x+ship.w/2+6,ship.y-ship.h/3,ship.x+ship.w/2,ship.y+ship.h/2);ctx.lineTo(ship.x-ship.w/2,ship.y+ship.h/2);ctx.quadraticCurveTo(ship.x-ship.w/2-6,ship.y-ship.h/3,ship.x,ship.y-ship.h/2-20);ctx.fill();
    ctx.fillStyle='#1a3a5a';rr(ship.x-ship.w/2+18,ship.y-ship.h/2+30,ship.w-36,ship.h-60,10);ctx.fill();ctx.fillStyle=casinoDone?'#555':(Math.floor(now*3)%2?'#ffd23a':'#ff4bd0');ctx.font='bold 22px Anton,Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('♣ MARÉ ALTA',ship.x,ship.y);
    if(isNight()&&!casinoDone)for(let k=0;k<10;k++){ctx.fillStyle=['#ff4bd0','#ffd23a','#38c6d9'][k%3];ctx.beginPath();ctx.arc(ship.x-ship.w/2+12+k*(ship.w-24)/9,ship.y+ship.h/2-10,3,0,TAU);ctx.fill()}}
  // celeiros
  for(const b of barns){if(!vis(b.x,b.y,80))continue;ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(b.x-30,b.y-36,64,46);ctx.fillStyle='#a8322a';ctx.fillRect(b.x-34,b.y-40,64,46);ctx.fillStyle='#6a1f1a';ctx.fillRect(b.x-34,b.y-40,64,8);ctx.strokeStyle='#f2e6d0';ctx.lineWidth=2;ctx.strokeRect(b.x-14,b.y-26,24,32);ctx.beginPath();ctx.moveTo(b.x-14,b.y-26);ctx.lineTo(b.x+10,b.y+6);ctx.moveTo(b.x+10,b.y-26);ctx.lineTo(b.x-14,b.y+6);ctx.stroke()}
};
const _drawSites=drawSites;drawSites=function(){_drawSites();
  // mercado
  if(marketOpen())for(const s of stalls){if(!vis(s.x,s.y,40))continue;if(s.broken){ctx.fillStyle='#5a4a3a';ctx.fillRect(s.x-14,s.y-6,10,4);ctx.fillRect(s.x+2,s.y+2,12,4);ctx.fillStyle=['#e2412f','#f2c230','#3aa35a'][s.fruit];for(let k=0;k<6;k++)ctx.fillRect(s.x+((k*13)%30)-15,s.y+((k*7)%14)-7,3,3);continue}
    ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(s.x-15,s.y-8,32,20);ctx.fillStyle='#8a6a3a';ctx.fillRect(s.x-17,s.y-10,34,20);ctx.fillStyle=['#e2412f','#f2c230','#3aa35a'][s.fruit];for(let k=0;k<8;k++){ctx.beginPath();ctx.arc(s.x-12+(k%4)*8,s.y-4+Math.floor(k/4)*8,3.2,0,TAU);ctx.fill()}ctx.fillStyle=s.fruit===0?'#f2f2f2':'#2f7fd9';ctx.fillRect(s.x-17,s.y-16,34,5)}
  // armadilhas
  for(const o of oils){if(!vis(o.x,o.y,40))continue;ctx.fillStyle='rgba(10,10,20,'+Math.min(.7,o.t/5)+')';ctx.beginPath();ctx.ellipse(o.x,o.y,28,18,o.x,0,TAU);ctx.fill();ctx.fillStyle='rgba(120,90,200,.18)';ctx.beginPath();ctx.ellipse(o.x-6,o.y-4,10,6,0,0,TAU);ctx.fill()}
  for(const k of cones){if(!vis(k.x,k.y,20))continue;ctx.fillStyle='#ff7a1a';ctx.beginPath();ctx.moveTo(k.x,k.y-8);ctx.lineTo(k.x+6,k.y+6);ctx.lineTo(k.x-6,k.y+6);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(k.x-3,k.y,6,2)}
  // gato Pneu
  if(vis(cat.x,cat.y,20)){const sl=Math.sin(now*2)>.6;ctx.save();ctx.translate(cat.x,cat.y);ctx.fillStyle='#2a2a2a';ctx.beginPath();ctx.ellipse(0,0,8,5,0,0,TAU);ctx.fill();ctx.beginPath();ctx.arc(8,-2,4,0,TAU);ctx.fill();ctx.beginPath();ctx.moveTo(6,-5);ctx.lineTo(7,-9);ctx.lineTo(9,-5);ctx.moveTo(9,-5);ctx.lineTo(11,-9);ctx.lineTo(11,-4);ctx.fill();ctx.strokeStyle='#2a2a2a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-8,0);ctx.quadraticCurveTo(-14,sl?-8:4,-12,-10);ctx.stroke();ctx.fillStyle='#e8d23a';ctx.fillRect(9,-3,1.5,1.5);ctx.restore()}
  // missão
  if(M&&M.draw)try{M.draw()}catch(e){}
  if(M&&M.roofClimb&&!P.roof){const s=M.roofClimb;ctx.fillStyle='#e0a81e';ctx.fillRect(s.x+s.dx*20-6,s.y+s.dy*20-6,12,12)}
  if(wild&&vis(wild.x,wild.y,300)){ctx.fillStyle='rgba(60,40,20,.25)';for(const k of wild.tiles){const [tx,ty]=k.split(',').map(Number);ctx.fillRect(tx*T,ty*T,T,T)}}
};
function drawBike(c){const l=c.l,hl=l/2;ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.a);ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(-hl+2,-2,l,5);
  if(c.type==='skate'){ctx.fillStyle=c.dead?'#333':c.color;rr(-hl,-4,l,8,4);ctx.fill();ctx.fillStyle='#ddd';for(const x of [-hl+3,hl-5])for(const y of [-5,3])ctx.fillRect(x,y,3,2)}
  else{ctx.strokeStyle='#151515';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-hl,0);ctx.lineTo(-hl+6,0);ctx.moveTo(hl-6,0);ctx.lineTo(hl,0);ctx.stroke();ctx.strokeStyle=c.dead?'#333':c.color;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-hl+4,0);ctx.lineTo(hl-4,0);ctx.stroke();ctx.strokeStyle='#888';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(hl*.5,-5);ctx.lineTo(hl*.5,5);ctx.stroke()}
  if(c.driver){const pl=c.driver==='player';ctx.fillStyle=pl?(P.outfit||'#e9e4d6'):c.role==='police'?'#21407f':'#6a6a6a';ctx.beginPath();ctx.ellipse(-1,0,5,7,0,0,TAU);ctx.fill();ctx.fillStyle=pl?'#2a1b10':'#222';ctx.beginPath();ctx.arc(0,0,4,0,TAU);ctx.fill()}
  ctx.restore();carLabel(c)}
function drawHelic(c){const a=c.alt||0,sc=1+a*.7;ctx.fillStyle='rgba(0,0,0,'+(.3-a*.12)+')';ctx.beginPath();ctx.ellipse(c.x+a*60,c.y+a*80,22,10,c.a,0,TAU);ctx.fill();
  ctx.save();ctx.translate(c.x,c.y);ctx.scale(sc,sc);ctx.rotate(c.a);ctx.fillStyle='#e8e8e8';ctx.fillRect(-34,-2,26,4);ctx.fillStyle=c.dead?'#2b2724':c.color;ctx.beginPath();ctx.ellipse(0,0,18,11,0,0,TAU);ctx.fill();ctx.fillStyle='#9fc3e6';ctx.beginPath();ctx.ellipse(9,0,7,7,0,0,TAU);ctx.fill();ctx.fillStyle='#d62828';ctx.fillRect(-36,-6,4,12);
  ctx.rotate(c.rot||0);ctx.strokeStyle='rgba(30,30,30,.7)';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-36,0);ctx.lineTo(36,0);ctx.moveTo(0,-36);ctx.lineTo(0,36);ctx.stroke();ctx.restore();carLabel(c)}
function drawFuni(c){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.a);const hl=c.l/2,hw=c.w/2;ctx.fillStyle='rgba(0,0,0,.35)';rr(-hl+3,-hw+4,c.l,c.w,6);ctx.fill();ctx.fillStyle=c.color;rr(-hl,-hw,c.l,c.w,6);ctx.fill();ctx.fillStyle='#f2f2f2';ctx.fillRect(-hl,-2,c.l,4);ctx.fillStyle='#1d2730';for(let k=-hl+5;k<hl-8;k+=12){ctx.fillRect(k,-hw+3,8,5);ctx.fillRect(k,hw-8,8,5)}ctx.fillStyle='#3a3c41';ctx.fillRect(hl-4,-hw+2,4,c.w-4);ctx.fillRect(-hl,-hw+2,4,c.w-4);ctx.restore()}
function drawCarrinho(c){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.a);ctx.fillStyle='#151515';rr(-c.l/2-2,-c.w/2-2,c.l+4,c.w+4,9);ctx.fill();ctx.fillStyle=c.color;rr(-c.l/2,-c.w/2,c.l,c.w,8);ctx.fill();ctx.fillStyle='#e8e8e8';ctx.fillRect(-4,-1,4,2);ctx.strokeStyle='#888';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(-6,-22);ctx.stroke();ctx.fillStyle=Math.floor(now*6)%2?'#ffd23a':'#ff4bd0';ctx.beginPath();ctx.arc(-6,-22,2,0,TAU);ctx.fill();
  if(c.driver){ctx.fillStyle=c.driver==='player'?(P.outfit||'#e9e4d6'):'#6a6a6a';ctx.beginPath();ctx.arc(-2,0,5,0,TAU);ctx.fill()}ctx.restore()}
const _drawCar=drawCar;drawCar=function(c){
  if(c.heli){drawHelic(c);return}
  if(c.bike&&c.type!=='mota'){drawBike(c);return}
  if(c.type==='funicular'){drawFuni(c);return}
  if(c.type==='carrinho'){drawCarrinho(c);return}
  if(c.amph&&c.inWater){ctx.fillStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.ellipse(c.x,c.y,c.l/2+6,c.w/2+5,c.a,0,TAU);ctx.fill()}
  _drawCar(c);if(c.dead||!vis(c.x,c.y,c.l))return;
  const sc=c.air>0?1+.45*Math.sin(Math.PI*(1-c.air/c.airMax)):1,hl=c.l/2,hw=c.w/2;
  if(c.type==='lixo'||c.type==='projecto'||c.type==='classico'||c.type==='anfibio'||c.copBike||c.wreck){ctx.save();ctx.translate(c.x,c.y);if(sc>1)ctx.scale(sc,sc);ctx.rotate(c.a);
    if(c.type==='lixo'){ctx.fillStyle='#2f6a3f';ctx.fillRect(-hl+2,-hw+2,c.l*.62,c.w-4);ctx.fillStyle='#e8c547';for(let k=-hl+6;k<hl*.2;k+=10)ctx.fillRect(k,-hw+2,4,2);ctx.fillStyle='#ddd';ctx.font='bold 9px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('♻',-hl*.4,0)}
    if(c.type==='projecto'){ctx.fillStyle='#f2f2f2';ctx.fillRect(-hl,-3,c.l,2);ctx.fillRect(-hl,1,c.l,2);ctx.fillStyle='#151515';ctx.fillRect(-hl,-hw+1,5,c.w-2)}
    if(c.type==='classico'){ctx.fillStyle='#d9d9d9';ctx.fillRect(hl-3,-hw,3,c.w);ctx.fillRect(-hl,-hw,2,c.w);ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(-hl*.5,-hw+1,c.l*.5,2)}
    if(c.wreck){ctx.fillStyle='rgba(120,70,30,.55)';ctx.fillRect(-hl+4,-hw+2,c.l*.5,c.w*.4);ctx.fillRect(hl*.1,hw*.1,c.l*.3,hw*.7);ctx.fillStyle='rgba(60,90,40,.6)';ctx.beginPath();ctx.arc(-hl*.3,0,5,0,TAU);ctx.fill()}
    if(c.type==='anfibio'){ctx.fillStyle='#d9a33a';ctx.fillRect(-hl,-hw,c.l,2);ctx.fillRect(-hl,hw-2,c.l,2);ctx.fillStyle='#333';ctx.fillRect(-hl-4,-2,4,4)}
    if(c.copBike){ctx.fillStyle='#e8e8e8';ctx.fillRect(-hl*.4,-hw,4,c.w)}
    ctx.restore()}};
const _drawPed=drawPed;let roofDraw=false;
drawPed=function(p,isPlayer){if(isPlayer&&P.roof&&!roofDraw)return;
  if(isPlayer&&P.outfit)p.color=P.outfit;
  if(isPlayer&&P.roll>0){ctx.save();ctx.translate(p.x,p.y);ctx.scale(.85,.85);ctx.translate(-p.x,-p.y);_drawPed(p,isPlayer);ctx.restore();return}
  _drawPed(p,isPlayer);
  if(p.role==='zombie'&&!p.dead){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.fillStyle=p.skin;ctx.fillRect(4,-6,8,2.5);ctx.fillRect(4,3.5,8,2.5);ctx.fillStyle='#b11';ctx.fillRect(-2,-1,2,2);ctx.restore()}
  if(p.vendor||p.collector||p.brawler){ctx.fillStyle=p.ko?'#888':'#ff5a3a';ctx.font='bold 11px Inter,sans-serif';ctx.textAlign='center';ctx.fillText(p.ko?'K.O.':'!',p.x,p.y-14)}
  if(p.pap&&Math.floor(now*3+p.x)%7===0){ctx.fillStyle='rgba(255,255,255,.7)';ctx.beginPath();ctx.arc(p.x,p.y,10,0,TAU);ctx.fill()}};
const _drawBuildings=drawBuildings;drawBuildings=function(cx,cy){const sp=STAD.b.special;STAD.b.special=null;_drawBuildings(cx,cy);STAD.b.special=sp;
  {const b=STAD.b,k=1+b.ht,rx=cx+(b.x-cx)*k,ry=cy+(b.y-cy)*k,rw=b.w*k,rh=b.h*k;if(vis(rx+rw/2,ry+rh/2,rw)){ctx.fillStyle='#8a8f96';rr(rx,ry,rw,rh,rw*.25);ctx.fill();ctx.fillStyle=matchDay()?'#c9c4b6':'#a8a49a';rr(rx+rw*.06,ry+rh*.06,rw*.88,rh*.88,rw*.2);ctx.fill();
    if(matchDay()){for(let i=0;i<120;i++){const a=i/120*TAU,r=.4+((i*7)%3)*.025;ctx.fillStyle=i%2?'#d62828':'#2f7fd9';ctx.fillRect(rx+rw/2+Math.cos(a)*rw*r-1.5,ry+rh/2+Math.sin(a)*rh*r-1.5,3,3)}}
    ctx.fillStyle='#3f8a3f';ctx.fillRect(rx+rw*.22,ry+rh*.18,rw*.56,rh*.64);ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=2;ctx.strokeRect(rx+rw*.25,ry+rh*.21,rw*.5,rh*.58);ctx.beginPath();ctx.moveTo(rx+rw*.25,ry+rh/2);ctx.lineTo(rx+rw*.75,ry+rh/2);ctx.stroke();ctx.beginPath();ctx.arc(rx+rw/2,ry+rh/2,rw*.07,0,TAU);ctx.stroke();
    if(matchDay()){const t=now*.7;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(rx+rw/2+Math.sin(t)*rw*.18,ry+rh/2+Math.cos(t*1.3)*rh*.2,3,0,TAU);ctx.fill();if(isNight())for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){const g=ctx.createRadialGradient(rx+u*rw,ry+v*rh,2,rx+u*rw,ry+v*rh,rw*.3);g.addColorStop(0,'rgba(255,255,230,.5)');g.addColorStop(1,'rgba(255,255,230,0)');ctx.fillStyle=g;ctx.fillRect(rx+u*rw-rw*.3,ry+v*rh-rw*.3,rw*.6,rw*.6)}}}}
  for(const b of constr.blds){const k=1+b.ht,rx=cx+(b.x-cx)*k,ry=cy+(b.y-cy)*k,rw=b.w*k,rh=b.h*k;if(!vis(rx+rw/2,ry+rh/2,rw))continue;ctx.strokeStyle='#e0a81e';ctx.lineWidth=2.5;ctx.strokeRect(rx-4,ry-4,rw+8,rh+8);ctx.strokeStyle='rgba(224,168,30,.6)';ctx.lineWidth=1.5;ctx.beginPath();for(let q=rx;q<rx+rw;q+=18*k){ctx.moveTo(q,ry-4);ctx.lineTo(q+9*k,ry+6)}ctx.stroke();
    ctx.fillStyle='rgba(90,90,90,.5)';ctx.fillRect(rx+rw*.15,ry+rh*.15,rw*.2,rh*.12);ctx.fillStyle='#c9c3b4';ctx.fillRect(rx+rw*.6,ry+rh*.6,rw*.18,rh*.1)}
  for(const l of roofLoot){if(l.got)continue;const p=roofPt(l.b,l.x,l.y);if(!vis(p.x,p.y,20))continue;const s=1+l.b.ht;ctx.fillStyle='#b98a4a';rr(p.x-7*s,p.y-6*s,14*s,12*s,2);ctx.fill();ctx.fillStyle='#7ee36a';ctx.fillRect(p.x-1.5*s,p.y-6*s,3*s,12*s)}
  for(const l of ladders){const p=roofPt(l.b,l.x+l.dx*T*.55,l.y+l.dy*T*.55);if(!vis(p.x,p.y,20))continue;ctx.strokeStyle='#e0a81e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(l.x-5,l.y);ctx.lineTo(p.x-5,p.y);ctx.moveTo(l.x+5,l.y);ctx.lineTo(p.x+5,p.y);for(let t=.15;t<1;t+=.17){ctx.moveTo(lerp(l.x,p.x,t)-5,lerp(l.y,p.y,t));ctx.lineTo(lerp(l.x,p.x,t)+5,lerp(l.y,p.y,t))}ctx.stroke()}
  if(P.roof&&!P.dead){const b=P.roof,p=roofPt(b,P.x,P.y),s=(1+b.ht)*(P.jumpT>0?1+Math.sin(P.jumpT/.35*Math.PI)*.35:1);ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);ctx.translate(-P.x,-P.y);roofDraw=true;drawPed({x:P.x,y:P.y,a:P.a,walk:P.walk,color:P.outfit||'#e9e4d6',hair:'#2a1b10',skin:'#d9a27a'},true);roofDraw=false;ctx.restore()}};
function hudTags(tags){if(bounty>0&&!zarc)tags.push(['PRÉMIO '+fmt(bounty),'#ffb02e']);if(P.roof)tags.push(['TELHADO','#e0a81e']);if(inSmoke())tags.push(['FUMO','#cfcfcf']);if(P.onTrain&&train)tags.push(['COMBOIO '+Math.round(train.sp/3.3)+' km/h','#ff9a5a']);
  if(zarc){tags.push(zarc.kind==='zombie'?['ZOMBIES '+zarc.kills+' · '+fmtTime(zarc.t),'#9adf5a']:['ARCADA '+fmtTime(zarc.t)+' · '+fmt(zarcScore()),'#ffd66a'])}
  if(halloween()&&!zarc)tags.push(['NOITE DAS BRUXAS','#9adf5a']);if(matchDay()&&hyp(P.x-STAD.x,P.y-STAD.y)<1600)tags.push(['DIA DE JOGO','#ff6a6a']);
  if(Math.abs(me().x-CITYW-200)<1400&&tideLvl()<.3)tags.push(['MARÉ VAZIA','#e8d9a8']);if(P.car&&P.car.amph)tags.push([P.car.inWater?'MODO BARCO':'MODO CARRO','#7fd3ff'])}
const _hud=hud;hud=function(){_hud();if(state!=='play')return;if(!M&&wild&&!P.dead)arrow(wild.x,wild.y,'#ff7a3a');
  const tr=traps.oil+traps.smoke+traps.cones;if(tr&&!touch.on){ctx.setTransform(DPR,0,0,DPR,0,0);txt('G: '+(P.car?(traps.oil?'óleo ×'+traps.oil:traps.cones?'cones ×'+traps.cones:'—'):(traps.smoke?'fumo ×'+traps.smoke:traps.cones?'cones ×'+traps.cones:'—')),12,H-24,13,'rgba(255,255,255,.6)','left')}};
