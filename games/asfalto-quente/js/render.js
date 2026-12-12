// ===== desenho do mundo, luz, chuva e interface =====
const COLS=[['#34363a','#7f7b72','#26262a','#4a6b3a','#3d3f43'],['#3a3c41','#9a978e','#26262a','#4f7d3c','#45474c'],['#3d3f43','#a49f92','#26262a','#5a8a42','#4a4c50']];
let view={x0:0,y0:0,x1:0,y1:0};
function vis(x,y,m){return x>view.x0-m&&x<view.x1+m&&y>view.y0-m&&y<view.y1+m}
function rr(x,y,w,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h)}
function drawGround(){
  const tx0=Math.max(0,Math.floor(view.x0/T)),tx1=Math.min(N-1,Math.floor(view.x1/T)),ty0=Math.max(0,Math.floor(view.y0/T)),ty1=Math.min(N-1,Math.floor(view.y1/T));
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
    const t=grid[ty*N+tx],x=tx*T,y=ty*T,d=districtOfB(clamp(Math.floor(tx/BS),0,NB-1));
    if(t===WATER){ctx.fillStyle='#1d4a72';ctx.fillRect(x,y,T+.6,T+.6);ctx.strokeStyle='rgba(160,210,255,.18)';ctx.lineWidth=2;ctx.beginPath();const ph=now*1.4+tx*.7+ty*1.3;
      for(let k=0;k<2;k++){const yy=y+16+k*30+Math.sin(ph+k)*4;ctx.moveTo(x+6,yy);ctx.quadraticCurveTo(x+20,yy-5,x+34,yy);ctx.quadraticCurveTo(x+48,yy+5,x+60,yy)}ctx.stroke();
      if(tile(tx-1,ty)!==WATER&&tile(tx-1,ty)!==BRIDGE){ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(x,y,3,T)}if(tile(tx+1,ty)!==WATER&&tile(tx+1,ty)!==BRIDGE){ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(x+T-3,y,3,T)}
      if(tile(tx,ty-1)!==WATER&&tile(tx,ty-1)!==BRIDGE&&tile(tx,ty-1)!==BLD){ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(x,y,T,3)}if(tile(tx,ty+1)!==WATER&&tile(tx,ty+1)!==BRIDGE&&tile(tx,ty+1)!==BLD){ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(x,y+T-3,T,3)}continue}
    if(t===BRIDGE){const gap=tx>=CITYN+2&&tx<=CITYN+3&&bridge.open>0;ctx.fillStyle='#1d4a72';ctx.fillRect(x,y,T+.6,T+.6);
      if(gap){const k=1-bridge.open,hw=T*k;ctx.fillStyle='#5a4a3a';if(tx===CITYN+2)ctx.fillRect(x,y,hw,T);else ctx.fillRect(x+T-hw,y,hw,T);
        ctx.fillStyle='rgba(0,0,0,.35)';if(tx===CITYN+2)ctx.fillRect(x+hw-4,y,4,T);else ctx.fillRect(x+T-hw,y,4,T);continue}
      ctx.fillStyle='#6b5a44';ctx.fillRect(x,y,T+.6,T+.6);ctx.fillStyle='rgba(0,0,0,.18)';for(let k=0;k<T;k+=8)ctx.fillRect(x+k,y,2,T);
      ctx.fillStyle='#c9c3b4';if(ty===BRIDGE_ROW)ctx.fillRect(x,y,T,4);else ctx.fillRect(x,y+T-4,T,4);if(ty===BRIDGE_ROW){ctx.fillStyle='#e8c547';ctx.fillRect(x+8,y+T-1.5,20,3);ctx.fillRect(x+38,y+T-1.5,20,3)}
      if(tx===CITYN+2||tx===CITYN+3){ctx.fillStyle='rgba(255,200,40,'+(bridge.want?.6+.4*Math.sin(now*8):.25)+')';ctx.fillRect(tx===CITYN+2?x+T-6:x,y,6,T)}continue}
    if(t===RAIL){ctx.fillStyle='#4a3f36';ctx.fillRect(x,y,T+.6,T+.6);ctx.fillStyle='#6e5c46';for(let k=2;k<T;k+=12)ctx.fillRect(x+k,y+12,6,40);ctx.fillStyle='#b8b8b8';ctx.fillRect(x,y+20,T+.6,3);ctx.fillRect(x,y+41,T+.6,3);continue}
    ctx.fillStyle=COLS[d][t];ctx.fillRect(x,y,T+.6,T+.6);
    if(t===ROAD&&ty===RAIL_ROW){ctx.fillStyle='#8a8a8a';ctx.fillRect(x,y+20,T+.6,3);ctx.fillRect(x,y+41,T+.6,3);ctx.fillStyle='rgba(255,255,255,.5)';for(let k=4;k<T;k+=16){ctx.fillRect(x+k,y+4,8,4);ctx.fillRect(x+k,y+T-8,8,4)}}
    if(t===LOT&&tx>=93&&tx<=95&&ty>=50){ctx.fillStyle='#3a3c41';ctx.fillRect(x,y,T+.6,T+.6);if(tx===94){ctx.fillStyle='#f2f2f2';if(ty%2===0)ctx.fillRect(x+T/2-3,y+8,6,40)}else{ctx.fillStyle='#e8c547';ctx.fillRect(tx===93?x+4:x+T-8,y,4,T)}continue}
    if(t===WALK){
      ctx.fillStyle='rgba(0,0,0,.09)';ctx.fillRect(x,y+T/2,T,1.3);ctx.fillRect(x+T/2,y,1.3,T);
      ctx.fillStyle=d===0?'#9a968b':'#b9b5aa';
      if(tile(tx,ty-1)===ROAD)ctx.fillRect(x,y,T,4);if(tile(tx,ty+1)===ROAD)ctx.fillRect(x,y+T-4,T,4);
      if(tile(tx-1,ty)===ROAD)ctx.fillRect(x,y,4,T);if(tile(tx+1,ty)===ROAD)ctx.fillRect(x+T-4,y,4,T);
    }else if(t===ROAD){
      const hr=isRoadLine(ty),vr=isRoadLine(tx);
      if(((tx*7+ty*13)%23)===0){ctx.fillStyle='#2c2e32';ctx.beginPath();ctx.arc(x+20,y+40,7,0,TAU);ctx.fill()}
      if(hr&&!vr){if(ty%BS===0){ctx.fillStyle='#e8c547';ctx.fillRect(x+6,y+T-1.5,20,3);ctx.fillRect(x+38,y+T-1.5,20,3)}
        const m=tx%BS;if(m===2||m===9){ctx.fillStyle='rgba(236,234,226,.8)';const cx=m===2?x+6:x+T-24;for(let k=0;k<6;k++)ctx.fillRect(cx,y+3+k*10.5,18,6)}}
      else if(vr&&!hr){if(tx%BS===0){ctx.fillStyle='#e8c547';ctx.fillRect(x+T-1.5,y+6,3,20);ctx.fillRect(x+T-1.5,y+38,3,20)}
        const m=ty%BS;if(m===2||m===9){ctx.fillStyle='rgba(236,234,226,.8)';const cy=m===2?y+6:y+T-24;for(let k=0;k<6;k++)ctx.fillRect(x+3+k*10.5,cy,6,18)}}
    }else if(t===LOT){ctx.fillStyle='rgba(255,255,255,.35)';for(let k=0;k<4;k++)ctx.fillRect(x+k*16+2,y+2,1.6,24)}
    else if(t===GRASS){ctx.fillStyle='rgba(0,0,0,.08)';const h=(tx*31+ty*17)%7;ctx.beginPath();ctx.arc(x+10+h*6,y+16+h*3,6,0,TAU);ctx.arc(x+44-h*2,y+48-h*4,5,0,TAU);ctx.fill()}
  }
  if(BASE&&vis(BASE.x+BASE.w/2,BASE.y+BASE.h/2,BASE.w)){ctx.strokeStyle='#9aa07a';ctx.lineWidth=3;ctx.setLineDash([6,5]);ctx.strokeRect(BASE.x+4,BASE.y+4,BASE.w-8,BASE.h-8);ctx.setLineDash([]);
    ctx.fillStyle='rgba(255,215,0,.5)';ctx.font='bold 26px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('ZONA MILITAR',BASE.x+BASE.w/2,BASE.y+BASE.h-40)}
  if(raining){ctx.fillStyle='rgba(20,30,50,'+(.18*rainAmt)+')';ctx.fillRect(view.x0,view.y0,view.x1-view.x0,view.y1-view.y0)}
}
function drawDecals(){
  ctx.fillStyle='rgba(15,15,15,.33)';ctx.beginPath();
  for(let i=0;i<skids.length;i+=4){const x=skids[i],y=skids[i+1];if(!vis(x,y,10))continue;ctx.rect(x-1.5,y-1.5,3,3);ctx.rect(skids[i+2]-1.5,skids[i+3]-1.5,3,3)}
  ctx.fill();
  for(const d of decals){if(!vis(d.x,d.y,50))continue;
    if(d.type==='scorch'){const g=ctx.createRadialGradient(d.x,d.y,2,d.x,d.y,d.r);g.addColorStop(0,'rgba(0,0,0,.75)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(d.x,d.y,d.r,0,TAU);ctx.fill()}
    else if(d.type==='door'){ctx.save();ctx.translate(d.x,d.y);ctx.rotate(d.a);ctx.fillStyle=d.c;ctx.fillRect(-9,-3,18,6);ctx.strokeStyle='rgba(0,0,0,.4)';ctx.lineWidth=1;ctx.strokeRect(-9,-3,18,6);ctx.fillStyle='#1d2730';ctx.fillRect(-4,-2,8,3);ctx.restore()}
    else{ctx.fillStyle='rgba(120,10,10,.75)';ctx.beginPath();ctx.ellipse(d.x+3,d.y+2,d.r,d.r*.75,d.a,0,TAU);ctx.fill();
      ctx.save();ctx.translate(d.x,d.y);ctx.rotate(d.a);ctx.fillStyle=d.c;ctx.beginPath();ctx.ellipse(0,0,5,8.5,0,0,TAU);ctx.fill();
      ctx.fillStyle=d.h;ctx.beginPath();ctx.arc(9,0,4.2,0,TAU);ctx.fill();ctx.fillStyle='#222';ctx.fillRect(-12,-5,7,3);ctx.fillRect(-12,2,7,3);ctx.restore()}}
}
function drawShadows(){
  ctx.fillStyle='rgba(0,0,0,'+(.26*(1-darkness()*.6))+')';
  for(const b of buildings){const s=b.ht*70;if(b.x+b.w+s<view.x0||b.x>view.x1||b.y+b.h+s<view.y0||b.y>view.y1)continue;ctx.fillRect(b.x+s*.6,b.y+s,b.w,b.h)}
  for(const t of trees){if(!vis(t.x,t.y,40))continue;ctx.beginPath();ctx.arc(t.x+7,t.y+9,t.r,0,TAU);ctx.fill()}
}
const SITE_ICON={metro:['#2f7fd9','M'],press:['#c94f7c','✉'],heist:['#2f9f8a','♠'],info:['#9a9a4a','?'],arms:['#8a9099','A'],museum:['#c9a227','♛'],race:['#e8262b','⚑'],fuel:['#3aa35a','F'],dock:['#38c6d9','⚓'],phone:['#ffc21a','☎'],gphone:[null,'☎'],cphone:['#4a8bff','☎'],boss:['#c9a227','$'],home:['#e9a15a','⌂'],garage:['#9aa0a6','G'],paint:['#e04ab0','✎'],tuning:['#e2412f','⚙'],chop:['#c0702a','✂'],bank:['#cdb67a','B'],hosp:['#e33','+'],station:['#4a8bff','★'],evidence:['#4a8bff','!'],prop:['#ffc21a','€']};
function drawSites(){
  const pulse=.5+.5*Math.sin(now*5);
  for(const s of sites){if(!vis(s.x,s.y,40))continue;
    if(s.type==='hide'){ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(s.x-12,s.y-7,28,20);ctx.fillStyle=P.hidden&&P.hidden.x===s.x&&P.hidden.y===s.y?'#3f7a4a':'#2f5a3a';rr(s.x-14,s.y-10,28,20,3);ctx.fill();ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(s.x-14,s.y-1,28,2);ctx.fillStyle='#1b3a24';ctx.fillRect(s.x-12,s.y-9,24,3);continue}
    if(s.type==='tag'){drawTag(s);continue}
    if(s.type==='fuel'&&!settings.fuel)continue;
    let [col,ch]=SITE_ICON[s.type]||['#fff','?'];
    if(s.type==='gphone'){col=GANGS[s.g].c;if(GANGS[s.g].dead)col='#555'}
    if(s.type==='evidence'&&!P.confiscated)continue;
    if(s.type==='prop'&&s.owned)col='#7ee36a';
    const act=(s.type==='phone'&&!M)||s.type==='gphone'||s.type==='cphone'||(s.type==='evidence')||(s.type==='station'&&lobsDeal&&!ending)||s.type==='press'||s.type==='race';
    if(act){ctx.strokeStyle=col;ctx.globalAlpha=.35+.4*pulse;ctx.lineWidth=3;ctx.beginPath();ctx.arc(s.x,s.y,16+pulse*7,0,TAU);ctx.stroke();ctx.globalAlpha=1}
    if(s.type==='paint'||s.type==='tuning'||s.type==='garage'||s.type==='chop'||s.type==='museum'||(s.type==='fuel'&&settings.fuel)){ctx.strokeStyle=col;ctx.lineWidth=3;ctx.setLineDash([8,6]);ctx.strokeRect(s.x-28,s.y-28,56,56);ctx.setLineDash([])}
    ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(s.x-8,s.y-6,20,20);
    ctx.fillStyle=s.type==='phone'&&M?'#8a7a45':col;rr(s.x-11,s.y-11,22,22,4);ctx.fill();
    ctx.fillStyle='#161616';ctx.font='bold 14px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(ch,s.x,s.y+1);
  }
  // rampas
  for(const r of ramps){if(!vis(r.x,r.y,80))continue;ctx.save();ctx.translate(r.x,r.y);ctx.rotate(Math.atan2(DY[r.dir],DX[r.dir]));
    const g=ctx.createLinearGradient(-22,0,22,0);g.addColorStop(0,'#5d5f63');g.addColorStop(1,'#c9c4b6');ctx.fillStyle=g;ctx.fillRect(-22,-T+6,44,2*T-12);
    ctx.fillStyle='#e8c547';for(let k=-T+10;k<T-14;k+=16)ctx.fillRect(14,k,6,8);
    ctx.fillStyle=stuntDone.has(r.id)?'rgba(126,227,106,.9)':'rgba(255,255,255,.9)';ctx.beginPath();ctx.moveTo(-6,-10);ctx.lineTo(8,0);ctx.lineTo(-6,10);ctx.fill();ctx.restore()}
  // obras, barreira da ponte, câmaras, minas
  for(const o of obstacles){if(o.off||o.nodraw||!vis(o.x,o.y,80))continue;ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(o.x-o.hw+3,o.y-o.hh+3,o.hw*2,o.hh*2);
    const hz=o.hw>o.hh,L=hz?o.hw*2:o.hh*2;ctx.save();ctx.translate(o.x,o.y);if(!hz)ctx.rotate(Math.PI/2);ctx.fillStyle='#f2f2f2';ctx.fillRect(-L/2,-6,L,12);ctx.fillStyle=o.bridge?'#2c4a86':'#e2412f';for(let k=-L/2;k<L/2;k+=16)ctx.fillRect(k,-6,8,12);
    ctx.fillStyle='#ffb02e';ctx.beginPath();ctx.arc(-L/2+4,0,3+(Math.sin(now*6)>0?1.5:0),0,TAU);ctx.arc(L/2-4,0,3+(Math.sin(now*6)>0?0:1.5),0,TAU);ctx.fill();ctx.restore();
    if(o.obra){for(const k of [-1,1]){const cx=o.x+(hz?k*o.hw*.6:-22),cy=o.y+(hz?-22:k*o.hh*.6);ctx.fillStyle='#ff7a1a';ctx.beginPath();ctx.moveTo(cx,cy-7);ctx.lineTo(cx+6,cy+6);ctx.lineTo(cx-6,cy+6);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(cx-3,cy,6,2)}}
    if(o.bridge){ctx.fillStyle='#fff';ctx.font='bold 12px Inter,sans-serif';ctx.textAlign='center';ctx.fillText('PONTE FECHADA',o.x-40,o.y-o.hh-8)}}
  for(const c of cams){if(!vis(c.x,c.y,300))continue;if(!c.dead&&blackout<=0){ctx.fillStyle='rgba(255,60,60,.06)';ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.arc(c.x,c.y,280,c.a-1,c.a+1);ctx.closePath();ctx.fill()}
    ctx.fillStyle='#2b2b2b';ctx.fillRect(c.x-3,c.y-3,6,6);ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.a);ctx.fillStyle=c.dead?'#555':'#d9d9d9';ctx.fillRect(0,-4,12,8);ctx.fillStyle=c.dead||blackout>0?'#333':(Math.floor(now*2)%2?'#ff2a2a':'#661111');ctx.beginPath();ctx.arc(4,0,1.8,0,TAU);ctx.fill();ctx.restore()}
  for(const m of mines){if(!vis(m.x,m.y,20))continue;ctx.fillStyle='#3d4a2a';ctx.beginPath();ctx.arc(m.x,m.y,6,0,TAU);ctx.fill();ctx.fillStyle=m.arm>0||Math.floor(now*4)%2?'#ff3b3b':'#661111';ctx.beginPath();ctx.arc(m.x,m.y,2,0,TAU);ctx.fill()}
  // passagens de nível
  if(train)for(let c=0;c<=MAXI;c+=BS){const x=(c+1)*T,near=Math.abs(train.x-x)<900||Math.abs(train.x-train.dir*700-x)<900;if(!near||!vis(x,TRAIN_Y,200))continue;const on=Math.floor(now*4)%2;
    for(const sy of [-1,1]){ctx.fillStyle=on?'#ff2a2a':'#661111';ctx.beginPath();ctx.arc(x+sy*(T+8),TRAIN_Y+sy*44,5,0,TAU);ctx.fill();ctx.fillStyle='#f2f2f2';ctx.fillRect(x-T*sy-(sy>0?0:0),TRAIN_Y+sy*40-2,T*.9*sy,4)}}
  // cones de visão dos guardas (missão furtiva)
  for(const p of peds){if(!p.patrol||p.hostile||p.dead||!vis(p.x,p.y,200)||!(M&&M.guards))continue;const r=(isNight()?120:170)*(weather==='nevoeiro'?.6:1);ctx.fillStyle='rgba(255,230,120,.13)';ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.arc(p.x,p.y,r,p.a-.62,p.a+.62);ctx.closePath();ctx.fill()}
  // pregos
  for(const s of spikes){if(!vis(s.x,s.y,80))continue;ctx.fillStyle='#222';if(s.hz)ctx.fillRect(s.x-4,s.y-T,8,2*T);else ctx.fillRect(s.x-T,s.y-4,2*T,8);
    ctx.fillStyle='#bbb';for(let k=-T;k<T;k+=8){if(s.hz)ctx.fillRect(s.x-2,s.y+k,4,3);else ctx.fillRect(s.x+k,s.y-2,3,4)}}
  // itens
  for(const k of pickups){if(!k.on||!vis(k.x,k.y,30))continue;drawPickup(k)}
  for(const k of pkgs){if(k.got||!vis(k.x,k.y,30))continue;const y=k.y+Math.sin(now*3+k.id)*2;ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(k.x+2,k.y+6,8,4,0,0,TAU);ctx.fill();
    ctx.fillStyle='#b98a4a';rr(k.x-8,y-8,16,14,2);ctx.fill();ctx.fillStyle='#7fd3ff';ctx.fillRect(k.x-1.5,y-8,3,14);ctx.fillRect(k.x-8,y-2.5,16,3)}
  for(const f of frenzies){if(f.done||frenzy||!vis(f.x,f.y,30))continue;const y=f.y+Math.sin(now*4)*2;ctx.fillStyle='#f2efe6';ctx.beginPath();ctx.arc(f.x,y-2,9,0,TAU);ctx.fill();ctx.fillRect(f.x-5,y+4,10,5);
    ctx.fillStyle='#1b1b1b';ctx.beginPath();ctx.arc(f.x-3.5,y-2,2.4,0,TAU);ctx.arc(f.x+3.5,y-2,2.4,0,TAU);ctx.fill();ctx.fillRect(f.x-1,y+2,2,3)}
  // fogo
  for(const f of fires){if(!vis(f.x,f.y,60))continue;const g=ctx.createRadialGradient(f.x,f.y,4,f.x,f.y,f.r);g.addColorStop(0,'rgba(255,140,30,.45)');g.addColorStop(1,'rgba(255,80,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,TAU);ctx.fill()}
  // marcadores
  if(M&&state!=='menu'){for(const tg of missionPts()){if(!vis(tg.x,tg.y,60))continue;ctx.strokeStyle='rgba(255,214,60,'+(.5+.4*pulse)+')';ctx.lineWidth=4;ctx.beginPath();ctx.arc(tg.x,tg.y,28+pulse*6,0,TAU);ctx.stroke()}}
  for(const p of peds)if(p.witness&&vis(p.x,p.y,20)){ctx.fillStyle='#ff4b3a';ctx.font='bold 16px Inter,sans-serif';ctx.textAlign='center';ctx.fillText('!',p.x,p.y-16)}
  for(const it of intel){const e=it.e;if(!vis(e.x,e.y,60))continue;ctx.strokeStyle='rgba(127,182,255,'+(.4+.4*pulse)+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.x,e.y,26+pulse*4,0,TAU);ctx.stroke()}
  for(const e of eventPts){if(!vis(e.e.x,e.e.y,60))continue;ctx.strokeStyle=e.col;ctx.globalAlpha=.4+.4*pulse;ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.e.x,e.e.y,22+pulse*5,0,TAU);ctx.stroke();ctx.globalAlpha=1}
  if(sprayS){ctx.fillStyle='#fff';ctx.fillRect(sprayS.x-16,sprayS.y-24,32,4);ctx.fillStyle='#ff4bd0';ctx.fillRect(sprayS.x-16,sprayS.y-24,32*(1-sprayT/1.6),4)}
}
function drawTag(s){const [dx,dy]=[[1,0],[0,1],[-1,0],[0,-1]][s.wa];const x=s.x+dx*T*.42,y=s.y+dy*T*.42;
  if(!s.done){ctx.strokeStyle='rgba(255,255,255,.35)';ctx.setLineDash([4,4]);ctx.lineWidth=2;ctx.strokeRect(x-14,y-10,28,20);ctx.setLineDash([]);ctx.fillStyle='rgba(255,255,255,.5)';ctx.font='bold 11px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('✸',x,y);return}
  ctx.save();ctx.translate(x,y);ctx.rotate(-.15);ctx.font='bold 16px Anton,Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=4;ctx.strokeStyle='#1b1b1b';ctx.strokeText('AQ',0,0);
  const g=ctx.createLinearGradient(-12,0,12,0);g.addColorStop(0,'#ff4bd0');g.addColorStop(1,'#7fd3ff');ctx.fillStyle=g;ctx.fillText('AQ',0,0);ctx.restore()}
function drawPickup(k){
  const bob=Math.sin(now*4+k.x)*2;ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(k.x+2,k.y+5,10,5,0,0,TAU);ctx.fill();
  const y=k.y-4+bob;
  if(k.type==='health'){ctx.fillStyle='#f4f4f0';rr(k.x-9,y-9,18,18,3);ctx.fill();ctx.fillStyle='#d62828';ctx.fillRect(k.x-2.5,y-6,5,12);ctx.fillRect(k.x-6,y-2.5,12,5);return}
  if(k.type==='armor'){ctx.fillStyle='#2f5fa8';rr(k.x-9,y-9,18,18,5);ctx.fill();ctx.fillStyle='#bcd3f2';ctx.fillRect(k.x-5,y-5,10,10);return}
  if(k.type==='cash'){ctx.fillStyle='#3e8a3a';rr(k.x-11,y-7,22,14,2);ctx.fill();ctx.fillStyle='#bfe8a8';ctx.font='bold 11px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('$',k.x,y+.5);return}
  ctx.fillStyle='#2e2f33';rr(k.x-11,y-9,22,18,3);ctx.fill();ctx.strokeStyle='#ffc21a';ctx.lineWidth=2;ctx.stroke();
  const lab={pistol:'P',smg:'SM',shot:'C',flame:'LC',gren:'G',molo:'M',rocket:'LM'}[k.type]||'?';
  ctx.fillStyle='#ffc21a';ctx.font='bold 10px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(lab,k.x,y+.5);
}
function drawDog(p){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(2,2,10,5,0,0,TAU);ctx.fill();
  const s=Math.sin(p.walk)*3;ctx.fillStyle='#2a1d12';ctx.fillRect(4+s,-5,3,2);ctx.fillRect(4-s,3,3,2);ctx.fillRect(-6-s,-5,3,2);ctx.fillRect(-6+s,3,3,2);
  ctx.fillStyle='#6b4a2a';ctx.beginPath();ctx.ellipse(0,0,9,4.5,0,0,TAU);ctx.fill();ctx.beginPath();ctx.ellipse(9,0,4,3.4,0,0,TAU);ctx.fill();ctx.fillStyle='#1b120a';ctx.fillRect(12,-1,2,2);ctx.fillRect(7,-4,3,2);ctx.fillRect(7,2,3,2);
  ctx.strokeStyle='#6b4a2a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(-13,Math.sin(now*12)*3);ctx.stroke();ctx.fillStyle='#2f6fd9';ctx.fillRect(5,-3.5,1.5,7);ctx.restore()}
function drawPed(p,isPlayer){
  if(p.role==='dog'){drawDog(p);return}
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);
  if(p.inj){ctx.fillStyle='rgba(160,20,20,.5)';ctx.beginPath();ctx.ellipse(0,0,13,10,0,0,TAU);ctx.fill()}
  ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(2.5,2.5,6.5,9,0,0,TAU);ctx.fill();
  const s=Math.sin(p.walk)*5;
  ctx.fillStyle='#222';ctx.beginPath();ctx.ellipse(s,-3.6,3.4,2.3,0,0,TAU);ctx.ellipse(-s,3.6,3.4,2.3,0,0,TAU);ctx.fill();
  const armed=isPlayer?P.w>0||P.frenzyW>0:!!p.weapon;
  if(armed){ctx.fillStyle='#111';ctx.fillRect(3,1,isPlayer&&(P.w===3||P.w===7||P.w===4)?14:10,2.8);ctx.fillStyle=p.skin;ctx.beginPath();ctx.arc(5,2.4,2.3,0,TAU);ctx.fill()}
  else{const pu=isPlayer&&P.punch>0?6:0;ctx.fillStyle=p.skin;ctx.beginPath();ctx.arc(1-s*.4+pu,-8,2.2,0,TAU);ctx.arc(1+s*.4,8,2.2,0,TAU);ctx.fill()}
  ctx.fillStyle=p.color;ctx.beginPath();ctx.ellipse(0,0,5,8.6,0,0,TAU);ctx.fill();
  if((isPlayer&&P.armor>0)||p.arm>0){ctx.fillStyle='rgba(60,110,190,.75)';ctx.fillRect(-3,-6,5,12)}
  if(p.shield){ctx.fillStyle='#2a2f38';ctx.fillRect(7,-9,3,18);ctx.fillStyle='rgba(180,210,255,.5)';ctx.fillRect(7.5,-4,2,8)}
  ctx.fillStyle=p.hair;ctx.beginPath();ctx.arc(.6,0,4.4,0,TAU);ctx.fill();
  if(p.role==='cop'){ctx.fillStyle='#e8c547';ctx.fillRect(-1,-1,2.4,2)}
  if(p.role==='buddy'){ctx.strokeStyle='#7fe08a';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,11,0,TAU);ctx.stroke()}
  if(p.role==='boss'){ctx.strokeStyle='#e8c547';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,11,0,TAU);ctx.stroke()}
  ctx.restore();
  if(p.stun>0||(isPlayer&&P.stunT>0)){ctx.strokeStyle='rgba(140,200,255,.9)';ctx.lineWidth=1.5;ctx.beginPath();for(let k=0;k<3;k++){const a=now*9+k*2.1;ctx.moveTo(p.x+Math.cos(a)*6,p.y+Math.sin(a)*6);ctx.lineTo(p.x+Math.cos(a+.6)*12,p.y+Math.sin(a+.6)*12)}ctx.stroke()}
}
function drawCar(c){
  if(c.plane){drawPlane(c);return}
  if(c.boat){drawBoat(c);return}
  const sc=c.air>0?1+.45*Math.sin(Math.PI*(1-c.air/c.airMax)):1;
  if(c.trailer){const t=c.trailer;ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.a);ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(-t.l/2+3,-t.w/2+4,t.l,t.w);
    ctx.fillStyle=c.dead?'#2b2724':'#d9d5c8';ctx.fillRect(-t.l/2,-t.w/2,t.l,t.w);ctx.strokeStyle='rgba(0,0,0,.25)';ctx.lineWidth=1;for(let k=-t.l/2+8;k<t.l/2;k+=8){ctx.beginPath();ctx.moveTo(k,-t.w/2);ctx.lineTo(k,t.w/2);ctx.stroke()}ctx.restore()}
  ctx.save();ctx.translate(c.x,c.y);
  if(sc>1){ctx.fillStyle='rgba(0,0,0,.25)';ctx.save();ctx.rotate(c.a);rr(-c.l/2+(sc-1)*40,-c.w/2+(sc-1)*50,c.l,c.w,5);ctx.fill();ctx.restore();ctx.scale(sc,sc)}
  ctx.rotate(c.a);
  const l=c.l,w=c.w,hl=l/2,hw=w/2,body=c.dead?'#2b2724':c.color;
  if(sc===1){ctx.fillStyle='rgba(0,0,0,.35)';rr(-hl+3,-hw+4,l,w,5);ctx.fill()}
  if(c.type==='mota'){
    ctx.fillStyle='#151515';ctx.fillRect(-hl,-2,l,4);ctx.fillStyle=body;rr(-hl*.5,-hw,l*.7,w,4);ctx.fill();
    ctx.fillStyle='#333';ctx.fillRect(hl*.3,-hw-2,3,w+4);
    if(c.driver){ctx.fillStyle=c.driver==='player'?'#e9e4d6':'#6a6a6a';ctx.beginPath();ctx.ellipse(-2,0,5,7,0,0,TAU);ctx.fill();ctx.fillStyle=c.driver==='player'?'#2a1b10':'#222';ctx.beginPath();ctx.arc(-1,0,4,0,TAU);ctx.fill()}
    ctx.restore();return}
  if(c.type==='tanque'){
    ctx.fillStyle='#2a2f1c';ctx.fillRect(-hl,-hw,l,8);ctx.fillRect(-hl,hw-8,l,8);
    ctx.fillStyle='rgba(0,0,0,.4)';for(let k=-hl;k<hl;k+=6){ctx.fillRect(k+((now*c.fs/20)%6),-hw,2,8);ctx.fillRect(k+((now*c.fs/20)%6),hw-8,2,8)}
    ctx.fillStyle=c.dead?'#2b2724':body;ctx.fillRect(-hl+4,-hw+7,l-8,w-14);
    ctx.rotate(c.tur-c.a);ctx.fillStyle=shade('#4d5a32',-.15);ctx.fillRect(0,-3,40,6);ctx.beginPath();ctx.arc(0,0,12,0,TAU);ctx.fillStyle=shade('#4d5a32',.1);ctx.fill();ctx.restore();return}
  ctx.fillStyle='#151515';ctx.fillRect(hl*.5,-hw-1.5,7,w+3);ctx.fillRect(-hl*.72,-hw-1.5,7,w+3);
  if(c.type==='autocarro')ctx.fillRect(-hl*.2,-hw-1.5,7,w+3);
  ctx.fillStyle=body;rr(-hl,-hw,l,w,(c.type==='van'||c.type==='autocarro'||c.type==='ambulancia'||c.type==='bombeiros'||c.type==='swat')?3:6);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=1;ctx.stroke();
  if(c.dead){ctx.restore();return}
  const glass='#1d2730';
  if(c.type==='policia'){ctx.fillStyle='#16181d';ctx.fillRect(-hl+2,-hw,l*.3,w);ctx.fillRect(hl-l*.24,-hw,l*.24-1,w)}
  if(c.type==='esportivo'){ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(-hl,-2.5,l,1.6);ctx.fillRect(-hl,1,l,1.6)}
  if(c.gang>=0){ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(-hl+4,-hw,4,w)}
  const boxy=c.type==='van'||c.type==='ambulancia'||c.type==='bombeiros'||c.type==='swat'||c.type==='autocarro'||c.type==='camiao';
  ctx.fillStyle=glass;
  if(c.type==='autocarro'){ctx.fillRect(hl-8,-hw+3,5,w-6);ctx.fillStyle='rgba(30,40,50,.6)';for(let k=-hl+6;k<hl-14;k+=11){ctx.fillRect(k,-hw+1,8,3);ctx.fillRect(k,hw-4,8,3)}ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(-hl+4,-hw+6,l-16,w-12)}
  else if(c.type==='camiao'){ctx.fillRect(hl*.4,-hw+3,hl*.35,w-6)}
  else if(c.type==='pickup'){ctx.beginPath();ctx.moveTo(hl*.2,-hw+2.5);ctx.lineTo(hl*.55,-hw+4);ctx.lineTo(hl*.55,hw-4);ctx.lineTo(hl*.2,hw-2.5);ctx.fill();ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(-hl+3,-hw+3,l*.45,w-6)}
  else if(boxy){ctx.fillRect(hl*.48,-hw+2.5,hl*.3,w-5)}
  else{ctx.beginPath();ctx.moveTo(hl*.15,-hw+2.5);ctx.lineTo(hl*.55,-hw+4);ctx.lineTo(hl*.55,hw-4);ctx.lineTo(hl*.15,hw-2.5);ctx.closePath();ctx.fill();ctx.fillRect(-hl*.72,-hw+3.5,hl*.22,w-7)}
  ctx.fillStyle=shade(c.type==='policia'?'#f4f4f4':c.color.startsWith('#')?c.color:'#888888',c.type==='policia'?-.05:.12);
  if(c.type==='autocarro'){}
  else if(boxy)ctx.fillRect(-hl+3,-hw+3,l*.68,w-6);
  else if(c.type!=='pickup')ctx.fillRect(-hl*.5,-hw+3,hl*.65,w-6);
  if(c.type==='taxi'){ctx.fillStyle='#1b1b1b';ctx.fillRect(-4,-5,7,10);ctx.fillStyle='#fff6c0';ctx.fillRect(-3,-4,5,8)}
  if(c.type==='ambulancia'){ctx.fillStyle='#d62828';ctx.fillRect(-8,-2.5,16,5);ctx.fillRect(-2.5,-8,5,16)}
  if(c.type==='bombeiros'){ctx.fillStyle='#cfcfcf';ctx.fillRect(-hl+6,-3,l*.6,6);ctx.fillStyle='rgba(0,0,0,.4)';for(let k=-hl+8;k<l*.1;k+=6)ctx.fillRect(k,-3,1.5,6)}
  if(c.type==='reboque'){ctx.fillStyle='#3a3c41';ctx.fillRect(-hl+2,-hw+4,l*.5,w-8);ctx.strokeStyle='#888';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-hl+6,0);ctx.lineTo(-hl-6,0);ctx.stroke();ctx.fillStyle='#ffb02e';ctx.fillRect(hl*.3,-hw+2,4,w-4)}
  if(c.type==='prisional'){ctx.fillStyle='rgba(0,0,0,.45)';for(let k=-hl+6;k<hl*.3;k+=5)ctx.fillRect(k,-hw+3,1.5,w-6);ctx.fillStyle='#1d2b4a';ctx.fillRect(-hl+3,-2,l*.6,4)}
  if(c.type==='militar'){ctx.fillStyle='#3d4a2a';ctx.fillRect(-hl+3,-hw+2,l*.62,w-4);ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=1;for(let k=-hl+8;k<hl*.2;k+=8){ctx.beginPath();ctx.moveTo(k,-hw+2);ctx.lineTo(k,hw-2);ctx.stroke()}ctx.fillStyle='#e8e8e8';ctx.font='bold 8px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('★',-hl*.3,0)}
  if(c.type==='swat'){ctx.fillStyle='#d9d9d9';ctx.font='bold 7px Inter,sans-serif';ctx.save();ctx.rotate(Math.PI/2);ctx.textAlign='center';ctx.fillText('SWAT',0,4);ctx.restore()}
  const lightbar=c.type==='policia'||c.type==='swat'||c.type==='ambulancia'||c.type==='bombeiros';
  if(lightbar){const on=(c.role==='police'||c.role==='swat')&&stars()>0||c.rb||(c.driver==='player'&&M&&M.svc)||c.fireSvc,blink=Math.floor((c.siren+now)*8)%2;
    const x=c.type==='policia'?-3:hl*.3;ctx.fillStyle=on&&blink?'#ff2a2a':'#7a1515';ctx.fillRect(x,-hw+2,5,hw-2);ctx.fillStyle=on&&!blink?'#3a7bff':'#152a6a';ctx.fillRect(x,0,5,hw-2);
    if(on){ctx.fillStyle=blink?'rgba(255,40,40,.16)':'rgba(60,120,255,.16)';ctx.beginPath();ctx.arc(0,0,34,0,TAU);ctx.fill()}}
  ctx.fillStyle='#fff6c0';ctx.fillRect(hl-3,-hw+2,3,4);ctx.fillRect(hl-3,hw-6,3,4);
  ctx.fillStyle=c.thr<0||c.hand?'#ff3b3b':'#a3121f';ctx.fillRect(-hl,-hw+2,2.5,4);ctx.fillRect(-hl,hw-6,2.5,4);
  if(c.dmg){const D=c.dmg,mx=c.maxhp||100;ctx.fillStyle='rgba(20,20,20,.45)';
    if(D[0]>mx*.25){ctx.beginPath();ctx.moveTo(hl,-hw);ctx.lineTo(hl-6-D[0]/mx*10,-hw*.2);ctx.lineTo(hl,hw*.4);ctx.fill()}
    if(D[1]>mx*.25){ctx.fillRect(-hl,-hw,4+D[1]/mx*8,w)}
    if(D[2]>mx*.25){ctx.fillRect(-hl*.4,-hw,l*.5,2+D[2]/mx*4)}
    if(D[3]>mx*.25){ctx.fillRect(-hl*.4,hw-2-D[3]/mx*4,l*.5,2+D[3]/mx*4)}
    if(c.lost){ctx.fillStyle='#1d2730';if(c.lost[0])ctx.fillRect(hl*.55,-hw+2,hl*.42,w-4);if(c.lost[2])ctx.fillRect(-hl*.3,-hw,l*.3,3);if(c.lost[3])ctx.fillRect(-hl*.3,hw-3,l*.3,3)}}
  if(c.flat){ctx.fillStyle='#ff9a3a';ctx.fillRect(-hl*.72,-hw-2,7,2);ctx.fillRect(hl*.5,hw,7,2)}
  if(c.mission&&M&&missionPts().includes(c)){ctx.strokeStyle='rgba(255,214,60,.9)';ctx.lineWidth=2;rr(-hl-3,-hw-3,l+6,w+6,7);ctx.stroke()}
  ctx.restore();
  carLabel(c);
}
function carLabel(c){if(c.dead||!(c.label||c.sig!=null&&c.sig>=0&&c.driver!=='player'))return;const t=c.label||'';if(!t)return;ctx.font='bold 11px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.8)';ctx.strokeText(t,c.x,c.y-c.l/2-4);ctx.fillStyle=c.sig>=0?'#ffd66a':'#fff';ctx.fillText(t,c.x,c.y-c.l/2-4)}
function drawBoat(c){const l=c.l,w=c.w,hl=l/2,hw=w/2;
  if(!c.dead&&c.fs>60){ctx.strokeStyle='rgba(255,255,255,'+Math.min(.5,c.fs/900)+')';ctx.lineWidth=3;ctx.beginPath();const bx=c.x-Math.cos(c.a)*hl,by=c.y-Math.sin(c.a)*hl,L=Math.min(90,c.fs*.15);
    ctx.moveTo(bx,by);ctx.lineTo(bx-Math.cos(c.a-.35)*L,by-Math.sin(c.a-.35)*L);ctx.moveTo(bx,by);ctx.lineTo(bx-Math.cos(c.a+.35)*L,by-Math.sin(c.a+.35)*L);ctx.stroke()}
  ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.a);const body=c.dead?'#2b2724':c.color;
  ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(3,4,hl,hw,0,0,TAU);ctx.fill();
  ctx.fillStyle=body;ctx.beginPath();ctx.moveTo(hl+4,0);ctx.quadraticCurveTo(hl*.4,-hw-2,-hl,-hw);ctx.lineTo(-hl,hw);ctx.quadraticCurveTo(hl*.4,hw+2,hl+4,0);ctx.fill();ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=1;ctx.stroke();
  if(c.type==='motaagua'){ctx.fillStyle='#151515';ctx.fillRect(-4,-3,10,6);if(c.driver){ctx.fillStyle=c.driver==='player'?'#e9e4d6':'#555';ctx.beginPath();ctx.arc(-3,0,4.5,0,TAU);ctx.fill()}}
  else{ctx.fillStyle='#e8e8e8';ctx.fillRect(-hl+4,-hw+3,l*.5,w-6);ctx.fillStyle='#1d2730';ctx.fillRect(hl*.05,-hw+4,5,w-8);
    if(c.type==='lancha'){ctx.fillStyle='#e2412f';ctx.fillRect(-hl+6,-hw+1,l*.6,2);ctx.fillRect(-hl+6,hw-3,l*.6,2);const b=Math.floor(now*8)%2;ctx.fillStyle=b?'#ff2a2a':'#3a7bff';ctx.fillRect(-4,-2,4,4)}
    ctx.fillStyle='#333';ctx.fillRect(-hl-3,-3,4,6)}
  ctx.restore();carLabel(c)}
function drawPlane(c){const a=c.alt||0,sc=1+a*.8,l=c.l,w=c.w,hl=l/2;
  ctx.fillStyle='rgba(0,0,0,'+(.3-a*.15)+')';ctx.save();ctx.translate(c.x+a*70,c.y+a*90);ctx.rotate(c.a);ctx.fillRect(-hl,-3,l,6);ctx.fillRect(-4,-hl*1.1,12,hl*2.2);ctx.fillRect(-hl,-10,6,20);ctx.restore();
  ctx.save();ctx.translate(c.x,c.y);ctx.scale(sc,sc);ctx.rotate(c.a);const body=c.dead?'#2b2724':c.color;
  ctx.fillStyle=body;ctx.beginPath();ctx.ellipse(0,0,hl,5,0,0,TAU);ctx.fill();ctx.fillStyle=shade(body.startsWith('#')?body:'#888888',-.08);ctx.fillRect(-5,-hl*1.1,13,hl*2.2);ctx.fillRect(-hl,-11,7,22);
  ctx.fillStyle='#d62828';ctx.fillRect(-4,-hl*1.1,13,3);ctx.fillRect(-4,hl*1.1-3,13,3);ctx.fillStyle='#1d2730';ctx.fillRect(hl*.25,-3,8,6);
  ctx.rotate(0);ctx.strokeStyle='rgba(40,40,40,.7)';ctx.lineWidth=2;ctx.beginPath();const pr=now*(c.fs>10?40:0);ctx.moveTo(hl+1,Math.cos(pr)*9);ctx.lineTo(hl+1,-Math.cos(pr)*9);ctx.stroke();ctx.restore();carLabel(c)}
function drawBuildings(cx,cy){
  const dk=darkness();
  for(const b of buildings){
    const k=1+b.ht,rx=cx+(b.x-cx)*k,ry=cy+(b.y-cy)*k,rw=b.w*k,rh=b.h*k;
    if(Math.max(b.x+b.w,rx+rw)<view.x0||Math.min(b.x,rx)>view.x1||Math.max(b.y+b.h,ry+rh)<view.y0||Math.min(b.y,ry)>view.y1)continue;
    const x2=b.x+b.w,y2=b.y+b.h,rx2=rx+rw,ry2=ry+rh,fl=b.style==='glass'?7:b.style==='cont'?1:3;
    const wall=(ax,ay,bx,by,cx2,cy2,dx,dy,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.lineTo(cx2,cy2);ctx.lineTo(dx,dy);ctx.closePath();ctx.fill();
      ctx.strokeStyle=b.style==='glass'?'rgba(180,220,255,.16)':'rgba(0,0,0,.18)';ctx.lineWidth=1.2;ctx.beginPath();
      for(let f=1;f<=fl;f++){const t=f/(fl+1);ctx.moveTo(lerp(ax,dx,t),lerp(ay,dy,t));ctx.lineTo(lerp(bx,cx2,t),lerp(by,cy2,t))}ctx.stroke();
      if(dk>.3&&b.style!=='cont'&&blackout<=0){ctx.fillStyle='rgba(255,214,120,'+(.55*dk)+')';for(let f=1;f<=fl;f++){const t=(f-.5)/(fl+1);for(let q=1;q<5;q++){if(((f*7+q*13+(b.win*100|0))%5)>1)continue;const u=q/5;
        const px=lerp(lerp(ax,bx,u),lerp(dx,cx2,u),t),py=lerp(lerp(ay,by,u),lerp(dy,cy2,u),t);ctx.fillRect(px-2,py-2,4,4)}}}};
    if(cy<b.y)wall(b.x,b.y,x2,b.y,rx2,ry,rx,ry,b.top);
    if(cy>y2)wall(b.x,y2,x2,y2,rx2,ry2,rx,ry2,b.top);
    if(cx<b.x)wall(b.x,b.y,b.x,y2,rx,ry2,rx,ry,b.side);
    if(cx>x2)wall(x2,b.y,x2,y2,rx2,ry2,rx2,ry,b.side);
    if(b.style==='cont'){const n=Math.max(1,Math.round(rh/(26*k)));for(let i=0;i<n;i++){ctx.fillStyle=CONT[(i+(b.win*10|0))%CONT.length];const y=ry+i*rh/n;ctx.fillRect(rx,y+1,rw,rh/n-2);
        ctx.fillStyle='rgba(0,0,0,.18)';for(let q=rx+4;q<rx2-2;q+=5*k)ctx.fillRect(q,y+2,1.5,rh/n-4)}continue}
    if(b.style==='gable'){const hz=rw>=rh;ctx.fillStyle=b.c;ctx.fillRect(rx,ry,rw,rh);ctx.fillStyle=b.dark;if(hz)ctx.fillRect(rx,ry+rh/2,rw,rh/2);else ctx.fillRect(rx+rw/2,ry,rw/2,rh);
      ctx.strokeStyle=shade(b.c,-.35);ctx.lineWidth=2*k;ctx.beginPath();if(hz){ctx.moveTo(rx+4,ry+rh/2);ctx.lineTo(rx2-4,ry+rh/2)}else{ctx.moveTo(rx+rw/2,ry+4);ctx.lineTo(rx+rw/2,ry2-4)}ctx.stroke();
      ctx.strokeStyle='rgba(0,0,0,.25)';ctx.lineWidth=1;ctx.strokeRect(rx,ry,rw,rh);
      if(b.special==='home'){ctx.fillStyle='#e9a15a';ctx.font='bold '+(16*k)+'px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('⌂',rx+rw/2,ry+rh/2)}continue}
    ctx.fillStyle=b.c;ctx.fillRect(rx,ry,rw,rh);
    const e=5*k;ctx.strokeStyle=b.edge;ctx.lineWidth=e;ctx.strokeRect(rx+e/2,ry+e/2,rw-e,rh-e);
    if(b.style==='glass'){ctx.fillStyle='rgba(255,255,255,.08)';ctx.fillRect(rx+e,ry+e,rw/2-e,rh-2*e)}
    if(b.special){const cxr=rx+rw/2,cyr=ry+rh/2,s=Math.min(rw,rh)*.3;
      if(b.special==='hosp'){ctx.fillStyle='#d62828';ctx.fillRect(cxr-s*.3,cyr-s,s*.6,2*s);ctx.fillRect(cxr-s,cyr-s*.3,2*s,s*.6)}
      else if(b.special==='police'){ctx.fillStyle='#e8c547';ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r2=i%2?s*.45:s;ctx.lineTo(cxr+Math.cos(a)*r2,cyr+Math.sin(a)*r2)}ctx.fill()}
      else if(b.special==='mansion'){ctx.fillStyle='#4a8a5a';ctx.fillRect(cxr-s*.8,cyr-s*1.6,s*1.6,s*.9);ctx.fillStyle='#7fd3ff';ctx.fillRect(cxr-s*.6,cyr-s*1.45,s*1.2,s*.6);ctx.fillStyle='#c9a227';ctx.font='bold '+(s*.9)+'px Anton,Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('♛',cxr,cyr+s*.5)}
      else if(b.special==='hangar'){ctx.strokeStyle='rgba(0,0,0,.25)';ctx.lineWidth=2*k;for(let q=rx+8*k;q<rx2-4;q+=10*k){ctx.beginPath();ctx.moveTo(q,ry+e);ctx.lineTo(q,ry2-e);ctx.stroke()}ctx.fillStyle='#e8e8e8';ctx.font='bold '+(s*.6)+'px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('✈',cxr,cyr)}
      else if(b.special==='tunnel'){ctx.fillStyle='#111';ctx.fillRect(rx,ry+rh*.36,rw*.5,rh*.28);ctx.fillStyle='#e8c547';for(let q=0;q<4;q++)ctx.fillRect(rx+rw*.5,ry+rh*.3+q*rh*.11,4*k,rh*.06)}
      else{ctx.fillStyle=b.special==='boss'?'#c9a227':'#3a2e22';ctx.font='bold '+(s*1.4)+'px Anton,Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(b.special==='bank'?'BANCO':'$',cxr,cyr)}}
    else if(b.heli){ctx.strokeStyle='#e8e8e8';ctx.lineWidth=3*k;const s=Math.min(rw,rh)*.28;ctx.beginPath();ctx.arc(rx+rw/2,ry+rh/2,s,0,TAU);ctx.stroke();ctx.fillStyle='#e8e8e8';ctx.font='bold '+(s)+'px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('H',rx+rw/2,ry+rh/2)}
    for(const d of b.det){const s=d.s*k,x=rx+d.u*rw,y=ry+d.v*rh;ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(x+3,y+3,s,s);ctx.fillStyle=b.light;ctx.fillRect(x,y,s,s);ctx.fillStyle='rgba(0,0,0,.2)';ctx.fillRect(x+s*.25,y+s*.25,s*.5,s*.5)}
  }
  for(const t of trees){const k=1.1,x=cx+(t.x-cx)*k,y=cy+(t.y-cy)*k;if(!vis(x,y,40))continue;
    ctx.fillStyle=t.c;ctx.beginPath();ctx.arc(x,y,t.r,0,TAU);ctx.fill();ctx.fillStyle='rgba(255,255,255,.1)';ctx.beginPath();ctx.arc(x-t.r*.3,y-t.r*.3,t.r*.55,0,TAU);ctx.fill()}
  for(const c of cranes){const k=1.9,x=cx+(c.x-cx)*k,y=cy+(c.y-cy)*k;if(!vis(x,y,c.len*2))continue;
    c.a+=c.sp*.016;const ex=x+Math.cos(c.a)*c.len,ey=y+Math.sin(c.a)*c.len,bx=x-Math.cos(c.a)*c.len*.3,by=y-Math.sin(c.a)*c.len*.3;
    ctx.strokeStyle='#e0a81e';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(ex,ey);ctx.stroke();
    ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=1.5;ctx.beginPath();const n=Math.floor(c.len*1.3/14);for(let i=0;i<n;i++){const t=i/n,px=lerp(bx,ex,t),py=lerp(by,ey,t);ctx.moveTo(px-Math.sin(c.a)*5,py+Math.cos(c.a)*5);ctx.lineTo(px+Math.cos(c.a)*14+Math.sin(c.a)*5,py+Math.sin(c.a)*14-Math.cos(c.a)*5)}ctx.stroke();
    ctx.fillStyle='#3a3c41';ctx.fillRect(bx-9,by-9,18,18);ctx.fillStyle='#e0a81e';ctx.fillRect(x-7,y-7,14,14)}
}
function drawHeli(){
  if(!heli)return;const h=heli;
  ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(h.x+60,h.y+80,22,10,h.a,0,TAU);ctx.fill();
  if(!h.down){const g=ctx.createRadialGradient(h.light.x,h.light.y,4,h.light.x,h.light.y,70);g.addColorStop(0,'rgba(255,255,220,.35)');g.addColorStop(1,'rgba(255,255,220,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(h.light.x,h.light.y,70,0,TAU);ctx.fill()}
  ctx.save();ctx.translate(h.x,h.y);ctx.rotate(h.a);
  ctx.fillStyle='#e8e8e8';ctx.fillRect(-34,-2,26,4);ctx.fillStyle='#1f2f5a';ctx.beginPath();ctx.ellipse(0,0,18,11,0,0,TAU);ctx.fill();ctx.fillStyle='#9fc3e6';ctx.beginPath();ctx.ellipse(9,0,7,7,0,0,TAU);ctx.fill();
  ctx.rotate(h.rot);ctx.strokeStyle='rgba(30,30,30,.7)';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-36,0);ctx.lineTo(36,0);ctx.moveTo(0,-36);ctx.lineTo(0,36);ctx.stroke();ctx.restore();
}
function drawParts(){
  for(const p of parts){if(!vis(p.x,p.y,30))continue;const a=p.life/p.max;
    ctx.globalAlpha=p.type==='smoke'?a*.5:Math.min(1,a*1.5);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.s*(p.type==='fire'?(.5+a*.5):1),0,TAU);ctx.fill()}
  ctx.globalAlpha=1;
  ctx.strokeStyle='#ffe9a0';ctx.lineWidth=2;ctx.beginPath();
  for(const b of bullets)if(b.k==='b'){ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.vx*.018,b.y-b.vy*.018)}ctx.stroke();
  for(const b of bullets){
    if(b.k==='w'){ctx.fillStyle='rgba(140,200,255,.75)';ctx.beginPath();ctx.arc(b.x,b.y,4,0,TAU);ctx.fill()}
    else if(b.k==='r'||b.k==='s'){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx));ctx.fillStyle='#3a3a3a';ctx.fillRect(-8,-2.5,14,5);ctx.fillStyle='#ffb02e';ctx.fillRect(-11,-1.5,3,3);ctx.restore()}
    else if(b.k==='g'||b.k==='m'){const s=1+b.z/40;ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.arc(b.x,b.y,3,0,TAU);ctx.fill();ctx.fillStyle=b.k==='g'?'#3d4a2a':'#7a5a2a';ctx.beginPath();ctx.arc(b.x,b.y-b.z*.5,3.5*s,0,TAU);ctx.fill();if(b.k==='m')flame(b.x,b.y-b.z*.5,2)}
  }
}
// luz nocturna
const lc=document.createElement('canvas'),lx=lc.getContext('2d');
function drawLighting(sx,sy){
  const dk=Math.max(darkness(),blackout>0?.75:0);if(dk<.02)return;
  const s=.5,w=Math.ceil(W*s),h=Math.ceil(H*s);if(lc.width!==w||lc.height!==h){lc.width=w;lc.height=h}
  lx.globalCompositeOperation='source-over';lx.clearRect(0,0,w,h);lx.fillStyle='rgba(6,10,28,'+(.66*dk)+')';lx.fillRect(0,0,w,h);
  lx.globalCompositeOperation='destination-out';
  const toS=(x,y)=>[((x-sx)*zoom+W/2)*s,((y-sy)*zoom+H/2)*s],z=zoom*s;
  const glow=(x,y,r,a)=>{const [px,py]=toS(x,y);const rr2=r*z;if(px<-rr2||py<-rr2||px>w+rr2||py>h+rr2)return;const g=lx.createRadialGradient(px,py,0,px,py,rr2);g.addColorStop(0,'rgba(0,0,0,'+a+')');g.addColorStop(1,'rgba(0,0,0,0)');lx.fillStyle=g;lx.beginPath();lx.arc(px,py,rr2,0,TAU);lx.fill()};
  if(blackout<=0)for(const l of lamps)if(vis(l.x,l.y,120))glow(l.x,l.y,120,.85);
  for(const c of cars){if(c.dead||!vis(c.x,c.y,200))continue;const [px,py]=toS(c.x+Math.cos(c.a)*c.l/2,c.y+Math.sin(c.a)*c.l/2);const L=170*z;
    const g=lx.createRadialGradient(px,py,0,px,py,L);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(1,'rgba(0,0,0,0)');lx.fillStyle=g;lx.beginPath();lx.moveTo(px,py);lx.arc(px,py,L,c.a-.38,c.a+.38);lx.closePath();lx.fill();
    if(c.burning>0)glow(c.x,c.y,90,.9)}
  for(const p of parts)if(p.type==='fire'&&Math.random()<.3&&vis(p.x,p.y,40))glow(p.x,p.y,40,.5);
  for(const f of fires)glow(f.x,f.y,110,.9);
  for(const s of sites)if(s.type!=='hide'&&s.type!=='tag'&&vis(s.x,s.y,60)&&(blackout<=0||s.type==='hosp'||s.type==='station'))glow(s.x,s.y,50,.6);
  if(train)for(const w of trainWagons())if(w.i===0)glow(w.x+train.dir*w.hw,w.y,130,.8);
  if(heli&&!heli.down)glow(heli.light.x,heli.light.y,90,1);
  glow(me().x,me().y,70,.5);
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.drawImage(lc,0,0,W,H);
}
function drawTrain(){if(!train)return;for(const w of trainWagons()){if(!vis(w.x,w.y,w.hw+20))continue;ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(w.x-w.hw+4,w.y-w.hh+5,w.hw*2,w.hh*2);
  const loco=w.i===0,cash=w.i===3;ctx.fillStyle=loco?'#c2412a':cash?(train.robbed?'#4a4a4a':'#2f5a3a'):'#7c8a96';rr(w.x-w.hw,w.y-w.hh,w.hw*2,w.hh*2,4);ctx.fill();ctx.strokeStyle='rgba(0,0,0,.4)';ctx.lineWidth=1;ctx.stroke();
  if(loco){ctx.fillStyle='#1d2730';ctx.fillRect(w.x+train.dir*(w.hw-14)-4,w.y-w.hh+3,8,w.hh*2-6);ctx.fillStyle='#fff6c0';ctx.fillRect(w.x+train.dir*w.hw-(train.dir>0?3:0),w.y-6,3,12)}
  else{ctx.fillStyle='rgba(255,255,255,.18)';for(let k=-w.hw+6;k<w.hw-8;k+=14)ctx.fillRect(w.x+k,w.y-w.hh+3,9,w.hh*2-6)}
  if(cash&&!train.robbed){ctx.fillStyle='#ffc21a';ctx.font='bold 14px Anton,Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('$',w.x,w.y)}}}
const flakes=Array.from({length:110},()=>({x:Math.random(),y:Math.random(),s:R(.5,1.4),p:Math.random()*TAU}));
function drawSnow(){if(snowAmt<.02)return;ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='rgba(255,255,255,'+(.8*snowAmt)+')';
  for(const f of flakes){f.y+=.003*f.s;f.p+=.03;if(f.y>1){f.y-=1;f.x=Math.random()}const x=(f.x+Math.sin(f.p)*.01)*W,y=f.y*H;ctx.fillRect(x,y,2*f.s,2*f.s)}
  ctx.fillStyle='rgba(235,242,255,'+(.12*snowAmt)+')';ctx.fillRect(0,0,W,H)}
function drawFog(){if(fogAmt<.02)return;ctx.setTransform(DPR,0,0,DPR,0,0);const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.12,W/2,H/2,Math.max(W,H)*.6);g.addColorStop(0,'rgba(200,205,210,'+(.15*fogAmt)+')');g.addColorStop(1,'rgba(200,205,210,'+(.85*fogAmt)+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
function replayHud(){ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(0,0,W,46);ctx.fillRect(0,H-46,W,46);
  txt('● REPETIÇÃO',16,10,24,Math.floor(now*2)%2?'#ff3b3b':'#fff');const n=replay.buf.length||1;ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(W*.3,20,W*.4,6);ctx.fillStyle='#ffc21a';ctx.fillRect(W*.3,20,W*.4*(replay.i/n),6);
  txt((touch.on?'Toca para sair':'V ou Esc para sair'),W/2,H-36,16,'rgba(255,255,255,.85)','center')}
const drops=Array.from({length:140},()=>({x:Math.random(),y:Math.random(),s:R(.6,1.2)}));
function drawRain(){if(rainAmt<.02)return;ctx.setTransform(DPR,0,0,DPR,0,0);ctx.strokeStyle='rgba(180,200,230,'+(.45*rainAmt)+')';ctx.lineWidth=1.2;ctx.beginPath();
  for(const d of drops){d.y+=.025*d.s;d.x+=.006*d.s;if(d.y>1){d.y-=1;d.x=Math.random()}if(d.x>1)d.x-=1;const x=d.x*W,y=d.y*H;ctx.moveTo(x,y);ctx.lineTo(x-4*d.s,y-16*d.s)}ctx.stroke()}

// ---------- interface ----------
function star(x,y,r,fill){ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r2=i%2?r*.45:r;ctx.lineTo(x+Math.cos(a)*r2,y+Math.sin(a)*r2)}ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.stroke()}
function txt(s,x,y,size,col,align){ctx.font=size+'px Anton,Impact,sans-serif';ctx.textAlign=align||'left';ctx.textBaseline='top';ctx.lineJoin='round';ctx.lineWidth=Math.max(3,size/7);ctx.strokeStyle='rgba(0,0,0,.85)';ctx.strokeText(s,x,y);ctx.fillStyle=col;ctx.fillText(s,x,y)}
function ctxt(s,y,size,col,maxW){maxW=maxW||W-24;ctx.font=size+'px Anton,Impact,sans-serif';if(ctx.measureText(s).width<=maxW){txt(s,W/2,y,size,col,'center');return 1}
  const words=s.split(' '),lines=[];let cur='';for(const w of words){const t=cur?cur+' '+w:w;if(ctx.measureText(t).width>maxW&&cur){lines.push(cur);cur=w}else cur=t}if(cur)lines.push(cur);
  lines.forEach((l,i)=>txt(l,W/2,y+i*(size+4),size,col,'center'));return lines.length}
function bar(x,y,w,v,col){ctx.fillStyle='rgba(0,0,0,.55)';rr(x,y,w+8,14,4);ctx.fill();ctx.fillStyle=col;rr(x+4,y+4,w*clamp(v,0,1),6,2);ctx.fill()}
function hud(){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  if(hurtFlash>0){ctx.fillStyle='rgba(200,0,0,'+hurtFlash*.6+')';ctx.fillRect(0,0,W,H)}
  if(state==='menu')return;
  const pad=12,small=W<560,o=me();
  // direita
  txt(fmt(P.money),W-pad,pad,small?28:36,'#ffc21a','right');
  let ry=pad+(small?34:42);
  if(P.debt>0&&ending!=='A'){txt('Dívida '+fmt(P.debt),W-pad,ry,small?13:15,'#ff9a7a','right');ry+=small?18:20}
  const st=stars(),sr=small?10:12;
  const NS=st>=6?6:5;for(let i=0;i<NS;i++){const on=i<st,blink=on&&now-lastSeen<1&&Math.floor(now*4)%2;star(W-pad-sr-(NS-1-i)*(sr*2+4),ry+sr,sr,on?(blink?'#fff':(i===5?'#ff5a3a':'#ffc21a')):'rgba(255,255,255,.18)')}
  ry+=sr*2+8;
  txt(clockStr()+'  · '+SEASONS[season()]+(weather!=='sol'?' · '+weather:''),W-pad,ry,small?13:15,'rgba(255,255,255,.85)','right');ry+=small?18:20;
  const tags=[];if(recorded>0)tags.push(['● REC',Math.floor(now*2)%2?'#ff3b3b':'#a31a1a']);if(blackout>0)tags.push(['APAGÃO','#ffb02e']);if(P.hidden)tags.push(['ESCONDIDO','#7fe08a']);if(typeof hudTags==='function')hudTags(tags);
  for(const [t,c] of tags){txt(t,W-pad,ry,small?13:15,c,'right');ry+=small?17:19}
  if(!mp.on&&!survival){txt('Nv '+prog.lvl+(prog.pts?' (+'+prog.pts+')':''),W-pad-(small?64:84),ry+1,small?12:14,'#c9a6ff','right');bar(W-pad-(small?60:80),ry,small?52:72,prog.xp/nextXP(),'#a47aff');ry+=small?18:20}
  if(survival){txt('SOBREVIVÊNCIA '+fmtTime(survival.t),W-pad,ry,small?16:20,'#ff7a5a','right');ry+=small?20:24}
  if(mp.on&&mp.vs){txt('LADRÃO: '+fmtTime(Math.max(0,mp.t)),W-pad,ry,small?16:20,'#9cc4ff','right');ry+=small?20:24}
  if(mult()>1){txt('x'+mult(),W-pad,ry,small?22:28,'#7fd3ff','right');ry+=small?26:32}
  if(radio.textT>0&&radio.text)txt('♪ '+radio.text,W-pad,ry,small?12:14,'rgba(200,230,255,'+Math.min(1,radio.textT)+')','right');
  // esquerda
  const bw=small?110:150;bar(pad,pad,bw,P.hp/(P.maxhp||100),P.hp>35?'#e2412f':(Math.floor(now*4)%2?'#ff7a5a':'#a32a1a'));
  let ly=pad+16;if(P.armor>0){bar(pad,ly,bw,P.armor/100,'#4a8bff');ly+=16}
  let wl;if(P.car){const c=P.car;wl=CNAME[c.type]+(c.hp<c.maxhp*.35?' · avariado':'')+(c.flat?' · pneus furados':'');if(c.upg.nitro)wl+=' · nitro '+(c.nitro>=1?'pronto':Math.round(c.nitro*100)+'%')}
  else{const w=P.frenzyW>=0?P.frenzyW:P.w,a=P.ammo[w];wl=WEAP[w].n+(P.frenzyW>=0?' ∞':(a===Infinity?'':'  '+a))}
  txt(wl,pad,ly+2,small?14:17,'#fff');ly+=small?22:26;
  if(P.car&&settings.fuel&&P.car.fuel!=null){bar(pad,ly-4,bw*.6,P.car.fuel,P.car.fuel<.2?(Math.floor(now*4)%2?'#ff7a5a':'#a32a1a'):'#3aa35a');txt('⛽',pad+bw*.6+12,ly-6,13,'#fff');ly+=14}
  if(P.car&&P.car.plane)txt('Altitude '+Math.round((P.car.alt||0)*100)+'%  ·  '+Math.round(P.car.fs/6)+' nós',pad,ly-2,small?12:14,'#7fd3ff'),ly+=18;
  if(mp.on){const p2w=P2.car?CNAME[P2.car.type]:'A pé';bar(pad,ly,bw*.8,P2.alive?P2.hp/100:0,mp.vs?'#4a8bff':'#d9534f');txt('J2 · '+p2w,pad+bw*.8+14,ly-1,small?12:14,mp.vs?'#9cc4ff':'#ff9a9a');ly+=20}
  // minimapa
  const S=small?92:128,mx=pad,my=ly,span=34;
  ctx.save();ctx.beginPath();ctx.rect(mx,my,S,S);ctx.fillStyle='#111';ctx.fill();ctx.clip();
  const sc=S/span,ox=mx+S/2-o.x/T*sc,oy=my+S/2-o.y/T*sc;
  ctx.imageSmoothingEnabled=false;ctx.drawImage(mm,ox,oy,N*sc,N*sc);
  const dot=(x,y,c,r)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(ox+x/T*sc,oy+y/T*sc,r,0,TAU);ctx.fill()};
  for(const s of sites){if(s.type==='hide'||s.type==='tag'||(s.type==='fuel'&&!settings.fuel))continue;if(s.type==='phone'&&M)continue;if(s.type==='evidence'&&!P.confiscated)continue;const col=s.type==='gphone'?GANGS[s.g].c:(SITE_ICON[s.type]||['#fff'])[0];dot(s.x,s.y,col,s.type==='phone'||s.type==='gphone'?3:2.2)}
  for(const c of cars)if((c.role==='police'||c.role==='swat')&&st>0)dot(c.x,c.y,Math.floor(now*6)%2?'#ff3a3a':'#4a8bff',2.6);
  if(heli)dot(heli.x,heli.y,'#9fc3e6',3.5);
  for(const tg of missionPts())dot(tg.x,tg.y,'#fff176',4);
  for(const it of intel)dot(it.e.x,it.e.y,'#7fb6ff',3.2);for(const e of eventPts)dot(e.e.x,e.e.y,e.col,3);
  if(train)dot(train.x,TRAIN_Y,'#c2412a',3);if(mp.on&&P2.alive){const q=P2.car||P2;dot(q.x,q.y,mp.vs?'#4a8bff':'#ff6a6a',3.5)}
  ctx.restore();
  ctx.save();ctx.translate(mx+S/2,my+S/2);ctx.rotate(P.car?P.car.a:P.a);ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-4,-4);ctx.lineTo(-4,4);ctx.closePath();ctx.fill();ctx.restore();
  ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;ctx.strokeRect(mx,my,S,S);
  {const zn=zoneName(o.x,o.y),d=district(o.x,o.y),isD=zn===DNAME[d];txt(zn,mx+3,my+S+3,small?12:14,isD?(GANGS[d].dead?'#aaa':GANGS[d].c):'#7fd3ff')}
  // centro
  const cy0=small?my+S+24:pad+2;
  if(M){const tl=M.time!=null?'  '+Math.max(0,Math.ceil(M.time))+'s':'';
    const nl=ctxt(M.text+tl,cy0,small?15:19,M.time!=null&&M.time<10?'#ff7a5a':'#fff176');
    const sub=M.sub?M.sub():'';if(sub)ctxt(sub,cy0+nl*(small?19:23)+2,small?13:16,'#fff');
    const pts=missionPts();for(let i=0;i<Math.min(3,pts.length);i++)arrow(pts[i].x,pts[i].y,i?'rgba(255,241,118,.6)':'#fff176');
  }else if(state==='play'&&!P.dead&&!P.busted){
    if(P.car&&SVC[P.car.type])txt((touch.on?'Botão Acção':'T')+': iniciar serviço de '+{taxi:'táxi',ambulancia:'ambulância',bombeiros:'bombeiros',policia:'vigilante'}[P.car.type],W/2,cy0,small?13:16,'rgba(255,255,255,.8)','center');
    else if(cdMission<=0&&!frenzy&&!survival&&!mp.on){let nd=1e9,np=null;for(const ph of phones){const d=hyp(ph.x-o.x,ph.y-o.y);if(d<nd){nd=d;np=ph}}
      if(np){ctxt('Pisa numa cabine amarela para trabalhos rápidos · cabines coloridas: gangues',cy0,small?12:15,'rgba(255,255,255,.7)');arrow(np.x,np.y,'#ffc21a')}}}
  if(!M&&state==='play'){for(const it of intel.slice(0,2))arrow(it.e.x,it.e.y,'#7fb6ff');for(const e of eventPts.slice(0,1))arrow(e.e.x,e.e.y,e.col)}
  if(mp.on&&mp.vs&&mp.arrest>.05)txt('POLÍCIA A ALGEMAR '+Math.round(mp.arrest*100)+'%',W/2,H*.55,22,'#9cc4ff','center');
  if(frenzy)txt('FRENESI  '+frenzy.kills+'/'+frenzy.need+'  ·  '+Math.ceil(frenzy.t)+'s',W/2,cy0+(M?50:24),small?18:24,'#ff4b3a','center');
  if(P.arrest>.05&&!P.dead&&!P.busted)txt('A SER ALGEMADO...',W/2,H*.62,22,'#9cc4ff','center');
  const pr=sitePrompt();if(pr)ctxt(pr,H-(touch.on?250:110),small?15:18,'#7fd3ff');
  if(toast)ctxt(toast.text,H-(touch.on?(W<560?215:200):72),small?14:19,toast.col);
  if(big){const a=Math.min(1,big.t*2,(big.max-big.t)*6+.2);ctx.globalAlpha=a;txt(big.text,W/2,H*.32,small?30:50,big.col,'center');ctx.globalAlpha=1}
  for(const f of floats){const sx=(f.x-cam.x)*zoom+W/2,sy=(f.y-cam.y)*zoom+H/2;ctx.globalAlpha=Math.min(1,f.t*2);txt(f.text,sx,sy-20,small?14:16,f.col,'center');ctx.globalAlpha=1}
}
function arrow(x,y,col){
  const sx=(x-cam.x)*zoom+W/2,sy=(y-cam.y)*zoom+H/2;
  const m=40,top=W<560?200:150;if(sx>m&&sx<W-m&&sy>top&&sy<H-m)return;
  const a=Math.atan2(sy-H/2,sx-W/2),ex=clamp(W/2+Math.cos(a)*W,m,W-m),ey=clamp(H/2+Math.sin(a)*H,top,H-m);
  ctx.save();ctx.translate(ex,ey);ctx.rotate(a);ctx.fillStyle=col||'#fff176';ctx.strokeStyle='#000';ctx.lineWidth=2.5;
  ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(-10,-11);ctx.lineTo(-4,0);ctx.lineTo(-10,11);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore();
  const d=Math.round(hyp(x-me().x,y-me().y)/8);txt(d+' m',ex,ey+14,13,'#fff','center');
}
function render(){
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#1c1d20';ctx.fillRect(0,0,W,H);
  const z=zoom,sx=cam.x+(shake?R(-1,1)*shake*12:0),sy=cam.y+(shake?R(-1,1)*shake*12:0);
  ctx.setTransform(DPR*z,0,0,DPR*z,DPR*(W/2-sx*z),DPR*(H/2-sy*z));
  const hw=W/2/z,hh=H/2/z;view={x0:sx-hw,y0:sy-hh,x1:sx+hw,y1:sy+hh};
  drawGround();drawDecals();drawShadows();drawSites();
  drawTrain();
  for(const p of peds)if(!p.dead&&!p.boarded&&!p.inCar&&vis(p.x,p.y,20))drawPed(p);
  for(const c of cars)if(c.tow&&!c.dead&&!c.tow.dead){ctx.strokeStyle='#222';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(c.x-Math.cos(c.a)*c.l/2,c.y-Math.sin(c.a)*c.l/2);ctx.lineTo(c.tow.x+Math.cos(c.tow.a)*c.tow.l/2,c.tow.y+Math.sin(c.tow.a)*c.tow.l/2);ctx.stroke()}
  for(const c of cars)if(c.air<=0&&!(c.plane&&c.alt>0)&&vis(c.x,c.y,c.l))drawCar(c);
  if(!P.car&&!P.dead&&!P.busted&&!P.hidden&&state!=='menu'&&!(P.chute>0))drawPed({x:P.x,y:P.y,a:P.a,walk:P.walk,color:'#e9e4d6',hair:'#2a1b10',skin:'#d9a27a'},true);
  if(mp.on&&P2.alive&&!P2.car)drawPed({x:P2.x,y:P2.y,a:P2.a,walk:P2.walk,color:mp.vs?'#2f4f8f':'#d9534f',hair:'#111',skin:'#a8714a',stun:P2.stun},false);
  if(P.busted&&!P.car)drawPed({x:P.x,y:P.y,a:P.a,walk:0,color:'#e9e4d6',hair:'#2a1b10',skin:'#d9a27a'});
  drawParts();
  drawBuildings(sx,sy);
  for(const c of cars)if((c.air>0||(c.plane&&c.alt>0))&&vis(c.x,c.y,c.l*3))drawCar(c);
  if(P.chute>0){const k=P.chute/2;ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.arc(P.x+k*30,P.y+k*40,7,0,TAU);ctx.fill();ctx.fillStyle='#e2412f';ctx.beginPath();ctx.arc(P.x,P.y-6,22+k*8,Math.PI,0);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(P.x-3,P.y-6,6,22+k*8);
    ctx.strokeStyle='#333';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(P.x-20,P.y-6);ctx.lineTo(P.x,P.y+6);ctx.lineTo(P.x+20,P.y-6);ctx.stroke();drawPed({x:P.x,y:P.y+6,a:P.a,walk:0,color:'#e9e4d6',hair:'#2a1b10',skin:'#d9a27a'},true)}
  drawHeli();
  drawLighting(sx,sy);
  drawRain();drawSnow();drawFog();
  if(M&&M.flash){ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='rgba(112,66,20,.28)';ctx.fillRect(0,0,W,H);const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.7);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(40,20,0,.55)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
  if(hudMode==='replay'){replayHud();return}
  if(state==='photo'){ctx.setTransform(DPR,0,0,DPR,0,0);return}
  hud();
}
