// ===== história, contactos, diálogos, missões e serviços =====
let storyProg=[0,0,0],copFavors=0,ending=null;
const choices={};
const CONTACTS={
  boss:{name:'Vasco Agulha, o agiota',bg:'#4a3a28',body:'#1b1b1b',skin:'#d9a27a',hair:'#141414',style:'slick',acc:'chain'},
  g0:{name:'Zé Ferrugem',bg:'#d2691e',body:'#5a3b22',skin:'#c98c64',hair:'#3b2516',style:'short',acc:'scarf'},
  g1:{name:'Lara Vidro',bg:'#38c6d9',body:'#1f2f3a',skin:'#f1c9a5',hair:'#111',style:'long',acc:'glasses'},
  g2:{name:'Avó Raiz',bg:'#4f9a3a',body:'#3d5a2a',skin:'#a86f4c',hair:'#d9d9d9',style:'bun',acc:'none'},
  cop:{name:'Inspector Rocha',bg:'#21407f',body:'#15254a',skin:'#e0b08a',hair:'#3a3a3a',style:'short',acc:'cap'},
  rival:{name:'O Sombra',bg:'#2a2a2e',body:'#111',skin:'#8a6a50',hair:'#111',style:'short',acc:'hood'},
  anon:{name:'Voz ao telefone',bg:'#555a62',body:'#222',skin:'#333',hair:'#222',style:'none',acc:'unknown'},
  home:{name:'Esconderijo',bg:'#9a5a3a',body:'#e9e4d6',skin:'#d9a27a',hair:'#2a1b10',style:'short',acc:'none'},
  shop:{name:'Negócio',bg:'#ffc21a',body:'#444',skin:'#f1c9a5',hair:'#5a3a22',style:'short',acc:'apron'},
  garage:{name:'Garagem',bg:'#3a3c41',body:'#555',skin:'#d9a27a',hair:'#2a1b10',style:'short',acc:'wrench'},
  tuning:{name:'Oficina do Toino',bg:'#e2412f',body:'#2b4a7a',skin:'#c98c64',hair:'#1a1a1a',style:'short',acc:'wrench'},
  press:{name:'Rita Prelo, jornalista',bg:'#c94f7c',body:'#2a2a3a',skin:'#f1c9a5',hair:'#7a3b1a',style:'long',acc:'glasses'},
  bro:{name:'Duarte, o teu irmão',bg:'#6a8f3a',body:'#3a4a6a',skin:'#d9a27a',hair:'#2a1b10',style:'short',acc:'none'},
  det:{name:'Detective Lobo',bg:'#5a4a3a',body:'#3a3026',skin:'#e0b08a',hair:'#8a8a8a',style:'short',acc:'hat'},
  info:{name:'O Bufo',bg:'#7a7a3a',body:'#4a4a2a',skin:'#c98c64',hair:'#3b2516',style:'short',acc:'hood'},
  buddy:{name:'Tó Martelo',bg:'#7a3fd6',body:'#2a1a3a',skin:'#a86f4c',hair:'#1a1a1a',style:'short',acc:'scarf'},
  heist:{name:'Mestre Gil, o planeador',bg:'#2f6f6a',body:'#1f2f2a',skin:'#e0b08a',hair:'#d9d9d9',style:'slick',acc:'glasses'},
  racer:{name:'Faísca, rainha do asfalto',bg:'#e8262b',body:'#1b1b1b',skin:'#f1c9a5',hair:'#ffc21a',style:'long',acc:'none'},
  arms:{name:'Armeiro Baltazar',bg:'#5a5f66',body:'#2b2b2b',skin:'#c98c64',hair:'#141414',style:'short',acc:'apron'},
  museum:{name:'Museu do Asfalto',bg:'#c9a227',body:'#444',skin:'#d9a27a',hair:'#2a1b10',style:'short',acc:'none'},
  flash:{name:'Memória',bg:'#8a6a3a',body:'#5a4a2a',skin:'#d9a27a',hair:'#2a1b10',style:'short',acc:'none'},
};
function drawPortrait(cnv,who){
  const c=CONTACTS[who]||CONTACTS.anon,s=96,d=Math.min(2,window.devicePixelRatio||1);cnv.width=s*d;cnv.height=s*d;const g=cnv.getContext('2d');g.setTransform(d,0,0,d,0,0);
  g.fillStyle=c.bg;g.fillRect(0,0,s,s);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,s*.62,s,s*.38);
  g.fillStyle=c.body;g.beginPath();g.ellipse(48,104,40,34,0,0,TAU);g.fill();
  if(c.acc==='unknown'){g.fillStyle='#222';g.beginPath();g.arc(48,44,22,0,TAU);g.fill();g.fillStyle='#ffc21a';g.font='bold 30px Inter,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('?',48,46);return}
  if(c.acc==='hood'){g.fillStyle='#1a1a1c';g.beginPath();g.ellipse(48,46,29,33,0,0,TAU);g.fill()}
  g.fillStyle=c.skin;g.fillRect(41,58,14,14);g.beginPath();g.ellipse(48,45,20,24,0,0,TAU);g.fill();
  g.fillStyle=c.hair;
  if(c.style==='slick'){g.beginPath();g.ellipse(48,28,21,10,0,Math.PI,TAU);g.fill();g.fillRect(27,27,6,12);g.fillRect(63,27,6,12)}
  else if(c.style==='short'&&c.acc!=='hood'){g.beginPath();g.ellipse(48,30,21,12,0,Math.PI,TAU);g.fill()}
  else if(c.style==='long'){g.beginPath();g.ellipse(48,32,24,15,0,Math.PI,TAU);g.fill();g.fillRect(24,30,9,40);g.fillRect(63,30,9,40)}
  else if(c.style==='bun'){g.beginPath();g.ellipse(48,30,21,11,0,Math.PI,TAU);g.fill();g.beginPath();g.arc(48,16,9,0,TAU);g.fill()}
  g.fillStyle='#1b1b1b';g.fillRect(38,43,5,4);g.fillRect(53,43,5,4);
  g.fillStyle='rgba(0,0,0,.55)';g.fillRect(36,38,9,2);g.fillRect(51,38,9,2);
  g.fillStyle='#7a3a2a';g.fillRect(42,58,12,2.5);
  if(c.acc==='glasses'){g.strokeStyle='#111';g.lineWidth=2.5;g.strokeRect(33,40,13,9);g.strokeRect(50,40,13,9);g.beginPath();g.moveTo(46,44);g.lineTo(50,44);g.stroke()}
  if(c.acc==='cap'){g.fillStyle='#0f1f44';g.beginPath();g.ellipse(48,27,23,10,0,Math.PI,TAU);g.fill();g.fillRect(25,26,46,5);g.fillStyle='#e8c547';g.fillRect(45,20,6,5)}
  if(c.acc==='chain'){g.strokeStyle='#e8c547';g.lineWidth=3;g.beginPath();g.arc(48,70,14,.2,Math.PI-.2);g.stroke()}
  if(c.acc==='scarf'){g.fillStyle='#b5452f';g.fillRect(34,66,28,9)}
  if(c.acc==='apron'){g.fillStyle='#f2f2f2';g.fillRect(36,76,24,20)}
  if(c.acc==='wrench'){g.fillStyle='#cfcfcf';g.save();g.translate(76,78);g.rotate(-.6);g.fillRect(-3,-16,6,26);g.beginPath();g.arc(0,-18,7,0,TAU);g.fill();g.restore()}
  if(c.acc==='hood'){g.fillStyle='rgba(0,0,0,.45)';g.fillRect(28,38,40,9)}
  if(c.acc==='hat'){g.fillStyle='#2a221a';g.fillRect(22,26,52,5);g.fillRect(32,10,32,18)}
  if(who==='flash'){g.fillStyle='rgba(140,100,40,.45)';g.fillRect(0,0,s,s)}
}

// ---------- diálogos ----------
const dlgEl=document.getElementById('dlg'),dlgName=document.getElementById('dlgName'),dlgText=document.getElementById('dlgText'),dlgBtns=document.getElementById('dlgBtns'),dlgPort=document.getElementById('dlgPort');
let dlgCur=null,dlgResume='play';
function releaseInput(){for(const k in keys)keys[k]=false;mouse.down=false;touch.fire=false;touch.brake=false;touch.nitro=false}
const dlgQ=[];
function dialog(who,lines,choices,done,title){
  if(typeof lines==='string')lines=[lines];
  if(state==='dialog'&&dlgCur){dlgQ.push([who,lines,choices,done,title]);return}
  if(state==='pause'){pauseEl.hidden=true;bPause.textContent='Pausa'}
  if(state!=='dialog')dlgResume=(state==='menu'||state==='pause')?'play':state;
  state='dialog';releaseInput();dlgCur={who,lines,i:0,choices,done,title};showLine();
}
function showLine(){
  const d=dlgCur,c=CONTACTS[d.who]||CONTACTS.anon;
  dlgName.textContent=d.title||c.name;drawPortrait(dlgPort,d.who);dlgText.textContent=d.lines[d.i];dlgBtns.textContent='';
  const last=d.i>=d.lines.length-1;
  const add=(t,fn,dis)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.disabled=!!dis;b.addEventListener('click',fn);dlgBtns.appendChild(b);return b};
  if(!last||!d.choices)add(last?'Continuar':'Seguinte',()=>{if(!last){d.i++;showLine()}else closeDialog(d.done)});
  else for(const ch of d.choices)add(ch.t,()=>closeDialog(ch.fn),ch.dis);
  dlgEl.hidden=false;const f=dlgBtns.querySelector('button:not([disabled])');if(f)f.focus();
}
function closeDialog(fn){dlgEl.hidden=true;dlgCur=null;state=dlgResume;releaseInput();if(fn)fn();if(!dlgCur&&dlgQ.length&&state!=='dialog')dialog(...dlgQ.shift())}

// ---------- utilidades de missão ----------
const near=(pt,r)=>hyp(me().x-pt.x,me().y-pt.y)<(r||(P.car?50:30));
function startM(m){M=m;m.ents=m.ents||[];msg(m.title||'NOVO TRABALHO',1.8);note(m.text);tone(660,.1,.1,'triangle');tone(880,.12,.1,'triangle',.1)}
function track(e){e.mission=true;if(M)M.ents.push(e);return e}
function nearCar(type,color,minD,maxD){
  let s=laneSpawn(minD||120,maxD||380,false);if(!s)s=laneSpawn(200,700,false);if(!s)return null;
  const c=makeCar(type,s.x,s.y,Math.atan2(DY[s.dir],DX[s.dir]),color);cars.push(c);return c}
function cleanupM(m){for(const e of m.ents||[]){e.mission=false;if(e.role==='racer'||e.role==='nav'){e.role='traffic';e.tgt=null;if(e.ai)e.ai.plan=false}if(e.frozen)e.frozen=false;if(e.role==='pass')e.dead=true;if(e.inj)e.dead=true}}
function winMission(){
  const m=M;const v=Math.max(0,Math.round(((m.reward||0)+(m.bonus||0))/10)*10);P.money+=v;
  if(m.giver!=null&&m.giver>=0){resp[m.giver]=Math.min(100,resp[m.giver]+15)}
  if(m.enemy!=null&&m.enemy>=0)resp[m.enemy]=Math.max(-100,resp[m.enemy]-(m.betray?100:15));
  if(m.story!=null){storyProg[m.story]++;stats.story++}else if(m.cop)copFavors++;else if(!m.svc)stats.jobs++;
  cleanupM(m);M=null;cdMission=3;gainXP(Math.round(v/15)+40);
  msg(m.flash?'MEMÓRIA CONCLUÍDA':(m.svc?'SERVIÇO':'TRABALHO')+' FEITO  +'+fmt(v),2.6,'#7ee36a');jingle();
  if(m.after)m.after();if(m.news)logEvent(m.news);
  autoSave();
}
function failMission(why){
  if(!M)return;const m=M;cleanupM(m);M=null;cdMission=4;
  if(why){msg(m.svc?'SERVIÇO TERMINADO':'TRABALHO FALHADO',2.2,m.svc?'#ffc21a':'#ff6a4a');note(why,m.svc?'#fff':'#ffb0a0');if(!m.svc)sadTone()}
}
function endService(why){if(M&&M.svc){const b=M.bonusEnd?M.bonusEnd():0;if(b>0){P.money+=b;why+=' Bónus +'+fmt(b)}failMission(why)}}
function runMission(dt){
  cdMission-=dt;
  if(!M){
    if(cdMission<=0&&!P.car&&!P.dead&&!P.busted&&state==='play')for(const ph of phones)if(hyp(ph.x-P.x,ph.y-P.y)<22){phoneCall();break}
    return}
  if(M.time!=null){M.time-=dt;if(M.time<=0){M.time=0;const r=M.timeout?M.timeout():'fail:O tempo acabou';if(r==='win')return winMission();if(r)return M.svc?endService(r.slice(5)):failMission(r.slice(5))}}
  const r=M.update(dt);
  if(r==='win')winMission();else if(r&&r.startsWith('fail:'))failMission(r.slice(5));
}
function missionPts(){if(!M)return [];return M.pts?M.pts().filter(Boolean):(M.tgt?[M.tgt]:[])}

// ---------- o Sombra ----------
function spawnRival(m,pt){
  const s=laneSpawn(500,900,true);if(!s)return;const c=spawnCar(s,'esportivo','nav','#141416');c.tgt=pt;c.fast=true;c.ai.cruise=260;c.hp=c.maxhp=150;track(c);m.rival=c;
  dialog('rival',['Esse trabalho é meu. Vemo-nos lá.'],null,null);
}
function rivalCheck(m,pt){const c=m.rival;if(!c)return null;
  if(c.dead||c.burning){if(!m.rivalPaid){m.rivalPaid=true;m.bonus=(m.bonus||0)+500;note('Despachaste o Sombra! +$500','#7ee36a')}return null}
  if(hyp(c.x-pt.x,c.y-pt.y)<70)return 'fail:O Sombra chegou primeiro';return null}

// ---------- modelos de missão ----------
function tEntrega(o){const a=randWalk(700,1500);return {title:o.title,text:'Apanha o pacote no ponto marcado',reward:o.reward||RI(10,22)*100,stage:0,tgt:a,time:null,
  update(){if(this.stage===0&&near(this.tgt)){const b=randWalk(1400,2600),d=hyp(b.x-this.tgt.x,b.y-this.tgt.y);this.stage=1;this.tgt=b;this.time=Math.round(d/230+14);this.text='Entrega o pacote antes que o tempo acabe';note('Tens o pacote!','#ffd66a');if(o.rival)spawnRival(this,b)}
    else if(this.stage===1){const r=rivalCheck(this,this.tgt);if(r)return r;if(near(this.tgt)){this.bonus=(this.bonus||0)+Math.max(0,this.time)*20;return 'win'}}}}}
function tCarro(o){const s=laneSpawn(900,1700,true)||laneSpawn(500,1800,false);const c=makeCar('esportivo',s.x,s.y,Math.atan2(DY[s.dir],DX[s.dir]),'#d4af37');c.maxhp=c.hp=130;cars.push(c);
  const m={title:o.title,text:'Rouba o desportivo dourado',reward:o.reward||RI(20,32)*100,stage:0,car:c,time:170,news:'Desportivo dourado roubado em plena rua',
  pts(){return [this.stage===0?this.car:this.tgt]},
  update(){const c=this.car;if(c.dead||c.burning>0)return 'fail:O carro foi destruído';
    if(this.stage===0){if(this.rival&&!this.rival.dead&&hyp(this.rival.x-c.x,this.rival.y-c.y)<50)return 'fail:O Sombra levou o carro';
      if(P.car===c){if(!this.tgt)this.tgt=randWalk(1300,2400);this.stage=1;this.text='Leva o desportivo até à garagem';crime(c.x,c.y,25)}}
    else if(P.car!==c){this.stage=0;this.text='Volta para o desportivo dourado'}
    else if(near(this.tgt)&&Math.abs(c.fs)<120){const q=c.hp/c.maxhp;c.driver=null;P.car=null;P.x=c.x+30;P.y=c.y;const [px,py]=resolveCircle(P.x,P.y,7);P.x+=px;P.y+=py;c.gone=true;this.bonus=-(1-q)*this.reward*.5;return 'win'}}};
  setTimeout(()=>{if(M===m){track(c);if(o.rival){const r=laneSpawn(500,900,true);if(r){const rc=spawnCar(r,'esportivo','nav','#141416');rc.tgt=c;rc.fast=true;rc.ai.cruise=240;track(rc);m.rival=rc;dialog('rival',['Bonito carro. Pena que vá ser meu.'])}}}},0);
  return m}
function guardsAt(x,y,n,role,g,hostile){const out=[];for(let i=0;i<n;i++){const p=makePed(x+R(-34,34),y+R(-34,34),role,g);const [px,py]=resolveCircle(p.x,p.y,7);p.x+=px;p.y+=py;p.home={x:p.x,y:p.y};if(hostile)p.hostile=true;peds.push(p);out.push(track(p))}return out}
function tAlvo(o){const p=randWalk(900,1800);const t=makePed(p.x,p.y,'target');peds.push(t);if(o.spare)t.calm=true;
  const m={title:o.title,text:o.text||'Elimina o alvo de casaco vermelho',reward:o.reward||RI(25,40)*100,target:t,time:150,news:o.news,
    pts(){return [this.target]},update(){if(this.spared)return 'win';if(this.target.dead)return 'win';if(this.target.gone)return 'fail:O alvo fugiu';
      if(o.spare&&!this.asked&&!P.car&&hyp(P.x-t.x,P.y-t.y)<70){this.asked=true;t.stun=999;
        dialog('anon',o.plea||['Espera! Não dispares!','Deixa-me ir e um dia retribuo o favor. Juro.'],[
          {t:'Poupar',fn:()=>{choices[o.spare]=true;this.spared=true;this.reward=Math.round(this.reward*.6);t.stun=0;t.role='civ';t.state='flee';t.flee={x:P.x,y:P.y};t.timer=8;if(o.onSpare)o.onSpare(this);note('Deixaste-o ir. Isto vai ter consequências.','#cfe08a')}},
          {t:'Acabar com isto',fn:()=>{choices[o.spare]=false;t.stun=0;killPed(t,true)}}],null,o.pleaName||'O alvo')}}};
  setTimeout(()=>{if(M!==m)return;track(t);if(!o.noGuards)guardsAt(t.x,t.y,2,o.enemy!=null?'gang':'guard',o.enemy)},0);return m}
function tFragil(o){const c=nearCar('van',o.giver!=null?GANGS[o.giver].c:'#6d7b86');
  const m={title:o.title,text:'Entra na carrinha. A carga é frágil!',reward:o.reward||RI(16,26)*100,car:c,stage:0,time:null,
    pts(){return [this.stage===0?this.car:this.tgt]},
    sub(){return 'Carga: '+Math.max(0,Math.round((this.car.hp/this.car.maxhp-.55)/.45*100))+'%'},
    update(){const c=this.car;if(c.dead||c.burning||c.hp<c.maxhp*.55)return 'fail:A carga partiu-se';
      if(this.stage===0&&P.car===c){this.stage=1;this.tgt=randWalk(1400,2400);this.time=Math.round(hyp(this.tgt.x-c.x,this.tgt.y-c.y)/180+25);this.text='Entrega a carga sem bater'}
      else if(this.stage===1&&P.car!==c){this.text='Volta para a carrinha'}
      else if(this.stage===1&&near(this.tgt)&&Math.abs(c.fs)<100){c.driver=null;P.car=null;P.x=c.x+30;P.y=c.y;const [px,py]=resolveCircle(P.x,P.y,7);P.x+=px;P.y+=py;c.gone=true;return 'win'}}};
  setTimeout(()=>{if(M===m&&c)track(c)},0);return m}
function tTransporte(o){const c=nearCar('camiao');
  const m={title:o.title,text:'Entra no camião com reboque',reward:o.reward||RI(18,28)*100,car:c,stage:0,time:null,
    pts(){return [this.stage===0?this.car:this.tgt]},
    update(){const c=this.car;if(c.dead||c.burning)return 'fail:O camião foi destruído';
      if(this.stage===0&&P.car===c){this.stage=1;this.tgt=randWalk(1500,2600);this.time=Math.round(hyp(this.tgt.x-c.x,this.tgt.y-c.y)/170+25);this.text='Leva a mercadoria ao destino'}
      else if(this.stage===1&&near(this.tgt,70)&&P.car===c){this.bonus=Math.max(0,this.time)*15;return 'win'}}};
  setTimeout(()=>{if(M===m&&c)track(c)},0);return m}
function tCobranca(o){const shops=props.filter(p=>!p.owned).sort(()=>Math.random()-.5).slice(0,4);if(shops.length<2)shops.push(...props.slice(0,2));
  const st=shops.map(s=>({s,done:false,fight:null}));
  return {title:o.title,text:'Recolhe o dinheiro em '+st.length+' lojas',reward:o.reward||3000,time:260,
    pts(){return st.filter(x=>!x.done).map(x=>x.s)},
    sub(){return 'Lojas: '+st.filter(x=>x.done).length+'/'+st.length},
    update(){for(const x of st){if(x.done)continue;
      if(x.fight){if(x.fight.every(p=>p.dead)&&near(x.s,40)){x.done=true;P.money+=300;note('Pagaram, à força. +$300','#ffd66a')}continue}
      if(!P.car&&near(x.s,30)){if(Math.random()<.4){x.fight=guardsAt(x.s.x,x.s.y,2,'guard',-1,true);note(x.s.name+' recusa-se a pagar!','#ff9a7a')}else{x.done=true;P.money+=300;note(x.s.name+' pagou. +$300','#ffd66a')}}}
      if(st.every(x=>x.done))return 'win'}}}
function tDesmanche(o){const pool=['sedan','compacto','van','taxi','esportivo','pickup','policia','mota'];const need=pool.sort(()=>Math.random()-.5).slice(0,3);
  return {title:o.title,text:'Traz ao desmanche: '+need.map(t=>CNAME[t]).join(', '),reward:o.reward||RI(30,45)*100,time:420,tgt:chopSite,need,
    sub(){return 'Falta: '+this.need.map(t=>CNAME[t]).join(', ')},
    update(){const c=P.car;if(c&&this.need.includes(c.type)&&near(chopSite,56)&&Math.abs(c.fs)<120){this.need.splice(this.need.indexOf(c.type),1);c.driver=null;P.car=null;P.x=chopSite.x;P.y=chopSite.y+30;const [px,py]=resolveCircle(P.x,P.y,7);P.x+=px;P.y+=py;c.gone=true;note(CNAME[c.type]+' entregue!','#ffd66a');tone(500,.2,.1,'sawtooth')}
      if(!this.need.length)return 'win'}}}
function tSeguir(o){const s=laneSpawn(380,620,true)||laneSpawn(300,800,false);const c=spawnCar(s,'sedan','traffic','#2d3a2d');c.ai.cruise=185;
  const m={title:o.title,text:'Segue o carro verde-escuro sem te aproximares demasiado',reward:o.reward||RI(25,35)*100,car:c,time:70,close:0,lost:0,
    pts(){return [this.car]},sub(){const d=hyp(me().x-this.car.x,me().y-this.car.y);return d<100?'Demasiado perto!':d>420?'Estás a perdê-lo!':'Distância boa'},
    timeout(){return 'win'},
    update(dt){const c=this.car;if(c.dead||c.burning)return 'fail:O alvo foi destruído';c.gone=false;if(c.role!=='traffic'){c.role='traffic';c.driver='npc'}
      const d=hyp(me().x-c.x,me().y-c.y);this.close=d<100?this.close+dt:Math.max(0,this.close-dt);this.lost=d>460?this.lost+dt:Math.max(0,this.lost-dt);
      if(this.close>1.6){c.role='crook';c.ai.plan=false;c.mission=false;return 'fail:Ele desconfiou de ti!'}if(this.lost>5)return 'fail:Perdeste-o de vista'}};
  setTimeout(()=>{if(M===m)track(c)},0);return m}
function tEscolta(o){const g=o.giver!=null?o.giver:0,e=o.enemy!=null?o.enemy:(g+2)%3;
  const s=laneSpawn(150,320,false)||laneSpawn(150,700,false);const v=spawnCar(s,'van','nav',GANGS[g].c);v.hp=v.maxhp=300;v.ai.cruise=180;v.gang=g;const dest=randWalk(1800,2600);v.tgt=dest;
  const m={title:o.title,text:'Protege a carrinha até ao destino',reward:o.reward||4500,van:v,tgt:dest,time:null,el:0,far:0,waves:[8,32],
    pts(){return [this.van]},sub(){return 'Carrinha: '+Math.max(0,Math.round(this.van.hp/this.van.maxhp*100))+'%'},
    update(dt){const v=this.van;this.el+=dt;if(v.dead||v.burning)return 'fail:A carrinha foi destruída';
      if(v.driver!=='npc')return 'fail:Ficaste com a carrinha? Não era isso!';
      if(this.waves.length&&this.el>this.waves[0]){this.waves.shift();for(let i=0;i<2;i++){const s=laneSpawn(500,800,true,v);if(!s)continue;const h=spawnCar(s,GANGS[e].car,'hunter',GANGS[e].c);h.tgt=v;h.gang=e;h.crew=2;h.ai.cruise=260;track(h)}note('Os '+GANGS[e].n+' vêm atrás da carrinha!','#ff9a7a')}
      const d=hyp(me().x-v.x,me().y-v.y);this.far=d>650?this.far+dt:0;if(this.far>6)return 'fail:Abandonaste a carrinha';
      if(hyp(v.x-dest.x,v.y-dest.y)<90)return 'win'}};
  setTimeout(()=>{if(M===m)track(v)},0);return m}
function intersectionNear(x,y){return {c:clamp(Math.round((x/T-1)/BS)*BS,0,MAXI),r:clamp(Math.round((y/T-1)/BS)*BS,0,MAXI)}}
function tCorrida(o){
  const s=laneSpawn(250,520,false)||laneSpawn(200,900,false);const start={x:s.x,y:s.y,dir:s.dir,road:s.road};
  let it=intersectionNear(s.x+DX[s.dir]*T*6,s.y+DY[s.dir]*T*6),last=null;const cps=[];
  for(let i=0;i<7;i++){let opts=[];for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]])for(const k of [1,2]){const c=it.c+dc*BS*k,r=it.r+dr*BS*k;if(c<0||r<0||c>MAXI||r>MAXI)continue;if(last&&last.c===c&&last.r===r)continue;opts.push({c,r})}
    const n=pick(opts);last=it;it=n;cps.push({x:(n.c+1)*T,y:(n.r+1)*T})}
  return {title:o.title,text:'Vai à linha de partida (precisas de um carro)',reward:o.reward||3000,time:240,stage:0,tgt:start,cps,racers:[],cp:0,cd:0,
    pts(){return this.stage===0?[this.tgt]:[this.cps[this.cp],this.cps[this.cp+1]]},
    sub(){if(this.stage===1)return 'Partida em '+Math.ceil(this.cd);if(this.stage===2)return 'Posição '+this.pos()+'/4  ·  Ponto '+this.cp+'/'+this.cps.length;return ''},
    pos(){const myD=hyp(me().x-this.cps[Math.min(this.cp,this.cps.length-1)].x,me().y-this.cps[Math.min(this.cp,this.cps.length-1)].y);let p=1;for(const r of this.racers){if(r.cp>this.cp||(r.cp===this.cp&&r.tgt&&hyp(r.x-r.tgt.x,r.y-r.tgt.y)<myD))p++}return p},
    update(dt){
      if(this.stage===0){if(P.car&&near(this.tgt,70)&&Math.abs(P.car.fs)<150){this.stage=1;this.cd=3;this.text='Corrida! Passa por todos os pontos';
        for(let i=0;i<3;i++){const back=(i+1)*60,dir=this.tgt.dir,x=this.tgt.x-DX[dir]*back+(dir%2===0?0:0),y=this.tgt.y-DY[dir]*back;
          const c=makeCar('esportivo',x,y,Math.atan2(DY[dir],DX[dir]),pick(['#e8262b','#1b8f6a','#7a3fd6','#f2f2f2']));c.driver='npc';c.role='racer';c.ai={dir,road:this.tgt.road,plan:false,cruise:R(290,320),wait:0};c.frozen=true;c.cp=0;c.tgt=this.cps[0];c.keep=true;cars.push(c);track(c);this.racers.push(c)}}
        return}
      if(this.stage===1){this.cd-=dt;if(P.car){P.car.thr=Math.min(P.car.thr,0)}if(this.cd<=0){this.stage=2;for(const r of this.racers)r.frozen=false;msg('JÁ!',1,'#7ee36a');tone(880,.3,.12)}else if(Math.ceil(this.cd)!==Math.ceil(this.cd+dt))tone(440,.15,.1);return}
      for(const r of this.racers){if(r.dead||r.cp>=this.cps.length)continue;if(hyp(r.x-r.tgt.x,r.y-r.tgt.y)<90){r.cp++;r.tgt=this.cps[Math.min(r.cp,this.cps.length-1)];if(r.cp>=this.cps.length){r.frozen=true;this.finished=(this.finished||0)+1}}}
      if(!P.car)this.text='Volta para um carro!';else this.text='Corrida! Passa por todos os pontos';
      if(P.car&&near(this.cps[this.cp],90)){this.cp++;tone(1000,.08,.1,'triangle');if(this.cp>=this.cps.length){const place=1+(this.finished||0);if(place===1)return 'win';return 'fail:Ficaste em '+place+'º lugar'}}}}}
function tCarroBomba(o){const e=o.enemy!=null?o.enemy:1;const s=laneSpawn(900,1600,true)||laneSpawn(600,1800,false);
  const tg=makeCar(GANGS[e].car,s.x,s.y,Math.atan2(DY[s.dir],DX[s.dir]),GANGS[e].c);tg.gang=e;cars.push(tg);
  const bomb=nearCar('sedan','#161616');
  const m={title:o.title,text:'Entra no carro armadilhado',reward:o.reward||5000,target:tg,bomb,stage:0,fuse:0,time:null,hitCar:tg,news:'Carro-bomba destrói viatura de gangue',
    pts(){return [this.stage===0?this.bomb:this.target]},sub(){return this.stage>0?'Bomba: '+Math.ceil(this.fuse)+'s':''},
    update(dt){const b=this.bomb,t=this.target;
      if(t.dead||t.burning>0){if(b.burning>0||b.dead||this.stage>0){if(!b.dead){b.byPlayer=true;explodeCar(b)}return 'win'}}
      if(this.stage===0){if(b.dead||b.burning)return 'fail:O carro armadilhado foi destruído';if(P.car===b){this.stage=1;this.fuse=60;this.text='Estaciona junto ao alvo e afasta-te';tone(300,.4,.12,'square')}return}
      this.fuse-=dt;if(Math.random()<dt*2)tone(1200,.04,.06,'square');
      const dB=hyp(b.x-t.x,b.y-t.y),away=P.car!==b&&hyp(P.x-b.x,P.y-b.y)>140;
      if((dB<110&&away)||this.fuse<=0||b.dead||b.burning>0){const tgNear=hyp(b.x-t.x,b.y-t.y)<130;if(!b.dead){b.byPlayer=true;explodeCar(b)}if(tgNear&&!t.dead){t.byPlayer=true;explodeCar(t)}return tgNear||t.dead?'win':'fail:A bomba rebentou longe do alvo'}}};
  setTimeout(()=>{if(M!==m)return;track(tg);if(bomb)track(bomb);guardsAt(tg.x+30,tg.y+30,2,'gang',e)},0);return m}
function tBanco(o){return {title:o.title,text:'Vai de carro até à porta do banco',reward:o.reward||6000,tgt:bankSite,stage:0,time:null,board:0,news:'Assalto ao banco: assaltantes fogem num carro',
  update(dt){
    if(this.stage===0){if(P.car&&near(bankSite,60)&&Math.abs(P.car.fs)<60){this.stage=1;this.board=2.5;this.car=P.car;this.text='Os assaltantes estão a entrar...';for(let i=0;i<3;i++)part(bankSite.x+R(-20,20),bankSite.y+R(-20,20),0,0,.6,8,'#2b2b2b','smoke')}return}
    if(this.stage===1){this.board-=dt;if(P.car!==this.car)return 'fail:Os assaltantes ficaram para trás';if(this.board<=0){this.stage=2;this.tgt=randWalk(1700,2600);addHeat(Math.max(0,320-heat));this.text='Leva os assaltantes para o esconderijo deles';noise(1,.3,3000)}return}
    if(this.car.dead||this.car.burning)return 'fail:Os assaltantes morreram';
    if(P.car!==this.car){this.text='Volta para o carro dos assaltantes';return}
    this.text='Leva os assaltantes para o esconderijo deles';
    if(near(this.tgt,60))return 'win'}}}
function tGuerra(o){const e=o.enemy;const ctr={x:(e===0?1.5:e===1?4.5:6.5)*BS*T,y:4*BS*T};
  return {title:o.title,text:'Elimina 10 membros dos '+GANGS[e].n+' no '+DNAME[e],reward:o.reward||3500,time:180,kills:0,spawnT:0,
    pts(){return district(me().x,me().y)===e?[]:[ctr]},sub(){return 'Abatidos: '+this.kills+'/10'},
    onKill(p,by){if(by&&p.role==='gang'&&p.g===e)this.kills++},
    update(dt){if(GANGS[e].dead)return 'win';this.spawnT-=dt;if(district(P.x,P.y)===e&&this.spawnT<=0){this.spawnT=2;const n=peds.filter(p=>p.role==='gang'&&p.g===e&&p.hostile).length;if(n<6){const q=spawnPedNear('gang',e);if(q){q.hostile=true;track(q)}}}
      if(this.kills>=10)return 'win'}}}
function tEvidencia(o){const s=laneSpawn(900,1600,true)||laneSpawn(500,1800,false);const c=makeCar('van',s.x,s.y,Math.atan2(DY[s.dir],DX[s.dir]),'#7a7f86');c.hp=c.maxhp=200;cars.push(c);
  const m={title:'FAVOR AO INSPECTOR',text:'Destrói a carrinha das provas',reward:2500,car:c,time:160,hitCar:c,cop:true,pts(){return [this.car]},update(){if(this.car.dead||this.car.burning>0)return 'win'}};
  setTimeout(()=>{if(M!==m)return;track(c);const gs=guardsAt(c.x+30,c.y,2,'guard');for(const g of gs){g.color='#21407f';g.hair='#0d1a3a'}},0);return m}
function tCrook(o){const s=laneSpawn(550,900,true)||laneSpawn(400,1200,false);const c=spawnCar(s,o.type||'esportivo','crook','#5a1a1a');c.ai.cruise=290;c.hp=c.maxhp=160;
  const m={title:o.title||'FAVOR AO INSPECTOR',text:o.text||'Destrói o carro do fugitivo',reward:o.reward||3000,car:c,time:o.time||150,hitCar:c,cop:!!o.cop,pts(){return [this.car]},update(){if(this.car.dead||this.car.burning>0)return 'win'}};
  setTimeout(()=>{if(M===m)track(c)},0);return m}
function tLider(o){const e=o.enemy,hq=gangPhones[e];if(GANGS[e].dead)return tGuerra(o);
  const m={title:o.title,text:'Elimina '+GANGS[e].boss+' no '+DNAME[e],reward:o.reward||8000,betray:true,time:null,news:GANGS[e].boss+' assassinado. Os '+GANGS[e].n+' desfazem-se',
    pts(){return [this.boss||hq]},update(){if(this.boss&&this.boss.dead){GANGS[e].dead=true;return 'win'}}};
  setTimeout(()=>{if(M!==m)return;resp[e]=-100;const b=makePed(hq.x,hq.y+60,'boss',e);const [px,py]=resolveCircle(b.x,b.y,7);b.x+=px;b.y+=py;b.home={x:b.x,y:b.y};peds.push(b);m.boss=track(b);
    const helped=e===1&&choices.vendedor===true;guardsAt(b.x,b.y,helped?2:5,'gang',e);for(const q of m.ents)if(q.role==='gang'){q.home={x:q.x,y:q.y}}
    if(helped)dialog('anon',['Lembras-te de mim? O vendedor que poupaste.','Mandei metade dos guardas da Lara para o outro lado da cidade. Estamos quites.'],null,null,'O vendedor dos Vidraça');
    note('Os '+GANGS[e].n+' vão querer vingança.','#ff9a7a')},0);return m}
function tTrono(){const s=bossSite;const m={title:'O TRONO',text:'Elimina o Vasco Agulha na fortaleza dele',reward:20000,time:null,news:'Vasco Agulha morto. A cidade tem um novo dono',
  pts(){return [this.boss||s]},update(){if(this.boss&&this.boss.dead)return 'win'},after(){ending='B';showEnding('B')}};
  setTimeout(()=>{const b=makePed(s.x,s.y+90,'boss',-1);b.color='#c9a227';b.hair='#141414';b.hp=320;const [px,py]=resolveCircle(b.x,b.y,7);b.x+=px;b.y+=py;b.home={x:b.x,y:b.y};peds.push(b);m.boss=track(b);
    const gs=guardsAt(b.x,b.y,8,'guard');for(const g of gs)g.weapon='smg'},0);return m}

// ---------- história ----------
const STORY=[
 [
  {l:['Então és tu o desgraçado que deve dinheiro ao Agulha.','Tenho caixas de "peixe" para levar. A carrinha está aí perto. Se amolgares a carga, não te pago.'],m:o=>tFragil(o),r:3000},
  {l:['Preciso de peças. Três carros, um de cada tipo, entregues no desmanche do porto.'],m:o=>tDesmanche(o),r:4000},
  {l:['A nossa carrinha tem de atravessar a cidade.','Os Raiz andam com ganas de a apanhar. Não a percas de vista.'],m:o=>tEscolta(Object.assign(o,{enemy:2})),r:4500,enemy:2},
  {l:['Os Vidraça estacionaram um carro no nosso cais. Devolve-lho... com juros.','Há um carro armadilhado à tua espera.'],m:o=>tCarroBomba(Object.assign(o,{enemy:1})),r:5000,enemy:1},
  {l:['A Avó Raiz está a ficar ousada demais.','Acaba com ela e o subúrbio fica nosso. Os Raiz nunca te vão perdoar.'],m:o=>tLider(Object.assign(o,{enemy:2})),r:8000,enemy:2,betray:true},
 ],
 [
  {l:['Dizem que conduzes bem. Vamos ver.','Há uma corrida a começar. Ganha e falamos.'],m:o=>tCorrida(o),r:3000},
  {l:['Um contabilista anda a falar com quem não deve.','Segue-o, mas que não te veja.'],m:o=>tSeguir(o),r:3500},
  {l:['Os meus rapazes vão assaltar o banco do Centro.','Espera-os à porta com um carro e leva-os para um sítio seguro.'],m:o=>tBanco(o),r:6000},
  {l:['Há lojas que se esqueceram de pagar a protecção.','Recolhe o que nos devem. Se alguém resistir, convence-o.'],m:o=>tCobranca(o),r:4000},
  {l:['O Zé Ferrugem tem de desaparecer.','Faz isso e o porto passa a ser nosso. Os Ferrugem vão odiar-te.'],m:o=>tLider(Object.assign(o,{enemy:0})),r:8000,enemy:0,betray:true},
 ],
 [
  {l:['Os Ferrugem entram no meu bairro como se fosse deles.','Mostra-lhes o caminho de volta, meu querido.'],m:o=>tGuerra(Object.assign(o,{enemy:0})),r:3500,enemy:0},
  {l:['Há um desportivo dourado a passear-se por aí.','Quero-o na minha garagem. A avó também gosta de coisas bonitas.'],m:o=>tCarro(o),r:4000},
  {l:['Um camião de mercadoria tem de chegar ao destino a horas.','Conduz com cuidado: o reboque não perdoa.'],m:o=>tTransporte(o),r:4500},
  {l:['Um vendedor dos Vidraça anda a vender no nosso bairro.','Trata dele.'],m:o=>tAlvo(Object.assign(o,{enemy:1,spare:'vendedor',pleaName:'O vendedor dos Vidraça',plea:['Calma! Eu só vendo o que a Lara me dá.','Se me deixares ir, abro-te a porta quando fores atrás dela.']})),r:5000,enemy:1},
  {l:['A Lara Vidro acha que manda nesta cidade.','Vai lá mostrar-lhe que não. Os Vidraça vão jurar vingança.'],m:o=>tLider(Object.assign(o,{enemy:1})),r:8000,enemy:1,betray:true},
 ]];
function respTxt(g){const r=resp[g];return 'Respeito dos '+GANGS[g].n+': '+(r>0?'+':'')+r}
function openGang(g){
  const who='g'+g;
  if(GANGS[g].dead)return dialog('anon',['Ninguém atende. Este número já não serve a ninguém.']);
  if(resp[g]<=-25)return dialog(who,['Tens lata de ligar para aqui depois do que fizeste.',respTxt(g)]);
  if(M)return dialog(who,['Acaba primeiro o que tens em mãos.']);
  if(storyProg[g]>=5)return dialog(who,['Fizeste tudo o que precisávamos. Esta cidade não esquece.',respTxt(g)]);
  const st=STORY[g][storyProg[g]];
  dialog(who,st.l.concat(['Capítulo '+(storyProg[g]+1)+' de 5  ·  Paga '+fmt(st.r)+'  ·  '+respTxt(g)]),[
    {t:'Aceitar',fn:()=>{const m=st.m({giver:g,reward:st.r,title:GANGS[g].n.toUpperCase()+' · '+(storyProg[g]+1)+'/5'});m.giver=g;m.story=g;if(st.enemy!=null)m.enemy=st.enemy;if(st.betray)m.betray=true;startM(m)}},
    {t:'Agora não'}]);
}

// ---------- telefones e contactos ----------
const JOB_INTROS={entrega:'Há um pacote que precisa de mudar de mãos. Depressa.',carro:'Um cliente quer um desportivo dourado. Arranja-lho.',alvo:'Alguém falou demais. Cala-o.',fragil:'Carga delicada numa carrinha. Nem um arranhão.',transporte:'Um camião precisa de condutor. Paga bem.',desmanche:'O desmanche do porto precisa de três carros.',seguir:'Quero saber para onde vai aquele carro.',corrida:'Corrida ilegal a começar. Apostei em ti.',cobranca:'Há dívidas para cobrar. Sê convincente.',bomba:'Um carro tem de ir pelos ares. O nosso já está armadilhado.'};
const JOB_MAKE={entrega:o=>tEntrega(o),carro:o=>tCarro(o),alvo:o=>tAlvo(o),fragil:o=>tFragil(o),transporte:o=>tTransporte(o),desmanche:o=>tDesmanche(o),seguir:o=>tSeguir(o),corrida:o=>tCorrida(o),cobranca:o=>tCobranca(o),bomba:o=>tCarroBomba(Object.assign(o,{enemy:RI(0,2)}))};
function phoneCall(){
  if(Math.random()<.15){cdMission=8;
    dialog('anon',['Achaste mesmo que era trabalho?','Lembranças do Sombra.'],null,()=>{const ph=siteAt(40)||P;const gs=guardsAt(ph.x,ph.y,4,'guard',-1,true);for(const g of gs){g.x=ph.x+R(-160,160);g.y=ph.y+R(-160,160);const [px,py]=resolveCircle(g.x,g.y,7);g.x+=px;g.y+=py;g.mission=false}msg('EMBOSCADA!',1.8,'#ff4b3a')});return}
  const k=pick(Object.keys(JOB_MAKE));const rival=(k==='entrega'||k==='carro')&&Math.random()<.35;
  cdMission=2;
  dialog('anon',[JOB_INTROS[k]],[{t:'Aceitar',fn:()=>{const m=JOB_MAKE[k]({title:'TRABALHO',rival});m.giver=-1;startM(m)}},{t:'Desligar',fn:()=>{cdMission=6}}]);
}
let copAngry=false,copAngryTold=false;
function openCop(){
  const st=stars();
  if(copAngry&&choices.testemunha&&!copAngryTold){copAngryTold=true;return dialog('cop',['A testemunha apareceu num jornal. Achas que sou parvo?','Os meus favores acabaram. Os subornos agora custam o dobro.'])}
  if(st>0){const cost=Math.round((copFavors>=3?400:800)*st*(copAngry?2:1)*talentPrice());
    return dialog('cop',['Estás metido num sarilho bonito.','Posso fazer com que os meus colegas olhem para o lado. Custa '+fmt(cost)+'.'],
      [{t:'Pagar '+fmt(cost),dis:P.money<cost,fn:()=>{P.money-=cost;heat=0;lastSeen=-99;note('O Inspector tratou do assunto.','#9cc4ff')}},{t:'Desligar'}])}
  if(M)return dialog('cop',['Liga-me quando estiveres livre.']);
  const favors=[
    ['Há uma carrinha cheia de provas contra mim.','Faz com que arda antes de chegar ao tribunal.',()=>tEvidencia({})],
    ['Uma testemunha viu-me a receber um envelope.','Ela não pode chegar a depor.',()=>{const m=tAlvo({title:'FAVOR AO INSPECTOR',text:'Encontra a testemunha de casaco vermelho',noGuards:true,reward:2500,spare:'testemunha',pleaName:'A testemunha',
      plea:['Por favor... eu só vi o que vi.','Se me deixares viver, conto tudo a uma jornalista e o Rocha nunca saberá que foste tu.'],onSpare:mm=>{mm.cop=false;copAngry=true}});m.cop=true;return m}],
    ['Um fugitivo sabe demasiado sobre a esquadra.','Encontra o carro dele e acaba com aquilo.',()=>tCrook({cop:true})]];
  if(copAngry)return dialog('cop',['Não tenho nada para ti. Desaparece.']);
  if(copFavors<3){const f=favors[copFavors];
    return dialog('cop',[f[0],f[1],'Favor '+(copFavors+1)+' de 3. Depois disso, os meus subornos ficam a metade do preço.'],[{t:'Aceitar',fn:()=>{const m=f[2]();m.cop=true;m.giver=-1;startM(m)}},{t:'Agora não'}])}
  dialog('cop',['Nada por agora. Liga-me quando tiveres a polícia à perna, faço-te preço de amigo.']);
}
function openBoss(){
  if(ending==='B')return dialog('anon',['O escritório está vazio. Agora é teu.']);
  if(ending==='A'||P.debt<=0){
    if(ending==='A')return dialog('boss',['Já não me deves nada. Pensei que tinhas saído da cidade.']);
    return endingChoice()}
  if(M&&M.title==='O TRONO')return;
  const all=Math.min(P.money,P.debt);
  dialog('boss',['Deves-me '+fmt(P.debt)+'.','Os juros não esperam por ninguém.'],[
    {t:'Pagar $1 000',dis:P.money<1000||P.debt<1000,fn:()=>payDebt(1000)},
    {t:'Pagar $5 000',dis:P.money<5000||P.debt<5000,fn:()=>payDebt(5000)},
    {t:'Pagar '+fmt(all),dis:all<=0,fn:()=>payDebt(all)},
    {t:'Sair'}]);
}
function payDebt(v){v=Math.min(v,P.money,P.debt);P.money-=v;P.debt-=v;tone(600,.1,.1,'triangle');note('Pagaste '+fmt(v)+'. Falta '+fmt(P.debt),'#ffd66a');autoSave();if(P.debt<=0){logEvent('Devedor paga dívida ao agiota Vasco Agulha');setTimeout(endingChoice,300)}}
function endingChoice(){
  dialog('boss',['Pagaste tudo. Confesso que não esperava.','Podes ir embora. Ou podes ficar... mas esta cidade só tem lugar para um de nós.'],[
    {t:'Sair da cidade',fn:()=>{ending='A';autoSave();showEnding('A')}},
    {t:'Ficar e tomar o lugar dele',fn:()=>{if(M)failMission('');startM(tTrono())}}]);
}
function showEnding(k){
  const el=document.getElementById('end');document.getElementById('endT').textContent=k==='A'?'Estrada aberta':k==='C'?'Protecção de testemunhas':'O novo dono da cidade';
  document.getElementById('endP').textContent=k==='A'?'Pagaste até ao último cêntimo e saíste ao amanhecer, com o rádio alto e o retrovisor vazio. A cidade continua lá, à espera, se um dia quiseres voltar.':k==='C'?'Entregaste os três chefes e o Vasco Agulha ao Detective Lobo. Tens um nome novo, uma casa numa vila sem semáforos e um irmão que finalmente dorme descansado. Ninguém na cidade sabe onde estás.':'O Vasco Agulha caiu. As gangues que sobraram vêm agora pedir-te autorização. Os orelhões tocam para ti.';
  document.getElementById('endS').textContent='Dinheiro '+fmt(P.money)+' · Missões de história '+stats.story+'/14 · Pacotes '+pkgCount()+'/50 · Saltos únicos '+stuntDone.size+'/10';
  state='dialog';dlgResume='play';el.hidden=false;document.getElementById('bEnd').focus();
}

// ---------- esconderijo, garagem, oficina, propriedades ----------
let armoryDay=-1;
function openHome(){
  const n=pkgCount(),day=Math.floor(clock/1440);
  const ch=[{t:noSave()?'Dormir':'Dormir e gravar',fn:()=>{P.hp=P.maxhp;clock+=8*60;lastIncomeH=Math.floor(clock/60)%24;heat=0;saveGame();msg('JOGO GRAVADO',1.8,'#7ee36a');note('Dormiste 8 horas. Saúde recuperada.')}}];
  homeExtras(ch);
  if(n>=10)ch.push({t:'Arsenal ('+n+'/50 pacotes)',dis:armoryDay===day,fn:()=>{armoryDay=day;
    if(n>=10){P.ammo[1]=Math.max(P.ammo[1],48);P.armor=Math.max(P.armor,50)}if(n>=20)P.ammo[2]=Math.max(P.ammo[2],120);if(n>=30){P.ammo[3]=Math.max(P.ammo[3],24);P.armor=100}
    if(n>=40){P.ammo[4]=Math.max(P.ammo[4],300);P.ammo[5]=Math.max(P.ammo[5],10)}if(n>=50){P.ammo[7]=Math.max(P.ammo[7],10);P.ammo[6]=Math.max(P.ammo[6],10);
      if(!cars.some(c=>c.type==='tanque'&&hyp(c.x-garageSite.x,c.y-garageSite.y)<300)){const t=makeCar('tanque',garageSite.x,garageSite.y-T*.9,-Math.PI/2);cars.push(t)}}
    note('Arsenal reabastecido. Volta amanhã.','#ffd66a');tone(500,.2,.1,'triangle')}});
  ch.push({t:'Garagem',fn:()=>openGarage(false)},{t:'Sair'});
  dialog('home',['Casa. Pequena, mas ninguém te procura aqui.','Pacotes escondidos: '+n+'/50'+(n<50?'. O próximo prémio chega aos '+(Math.floor(n/10)+1)*10+'.':'.')],ch);
}
function slotTxt(s,i){return 'Lugar '+(i+1)+': '+(s?CNAME[s.type]+(Object.keys(s.upg||{}).length?' (melhorado)':''):'vazio')}
function openGarage(store_){
  if(store_){const c=P.car;if(!c)return;if(c.mission)return dialog('garage',['Este carro está ocupado com um trabalho.']);
    return dialog('garage',['Onde queres guardar o '+CNAME[c.type].toLowerCase()+'?'],garage.map((s,i)=>({t:slotTxt(s,i),fn:()=>{garage[i]={type:c.type,color:c.color,upg:Object.assign({},c.upg)};c.driver=null;P.car=null;P.x=garageSite.x;P.y=garageSite.y+40;c.gone=true;saveGame();note('Carro guardado. Jogo gravado.','#7ee36a')}})).concat([{t:'Cancelar'}]))}
  dialog('garage',['Os teus carros ficam aqui guardados mesmo quando sais do jogo.'],garage.map((s,i)=>({t:s?'Tirar: '+slotTxt(s,i):slotTxt(s,i),dis:!s,fn:()=>{
    const c=makeCar(s.type,garageSite.x,garageSite.y-T*.6,-Math.PI/2,s.color);c.upg=Object.assign({},s.upg);if(c.upg.blind){c.maxhp*=1.6;c.hp=c.maxhp}if(c.upg.nitro)c.nitro=1;cars.push(c);garage[i]=null;saveGame();note(CNAME[s.type]+' está à porta da garagem.','#7ee36a')}})).concat([{t:'Sair'}]));
}
const UPG=[['motor','Motor afinado',3000],['blind','Blindagem',4000],['pneus','Pneus à prova de furos',1500],['nitro','Nitro (Shift ou N)',2500]];
function openTuning(){
  const c=P.car;if(!c)return;
  dialog('tuning',['O que vai ser para o '+CNAME[c.type].toLowerCase()+'?','Tens '+fmt(P.money)+'.'],UPG.map(([k,n,p])=>({t:(c.upg[k]?'✓ ':'')+n+(c.upg[k]?'':' · '+fmt(p)),dis:!!c.upg[k]||P.money<p,fn:()=>{
    P.money-=p;c.upg[k]=true;if(k==='blind'){c.maxhp=Math.round(c.maxhp*1.6);c.hp=c.maxhp}if(k==='pneus')c.flat=false;if(k==='nitro')c.nitro=1;tone(300,.3,.1,'sawtooth');note(n+' instalado','#7ee36a');setTimeout(openTuning,50)}})).concat([{t:'Sair'}]));
}
function openProp(s){
  if(s.owned)return dialog('shop',['Este negócio é teu.','Rende '+fmt(s.income)+' por cada hora do jogo.'],null,null,s.name);
  dialog('shop',['Este negócio está à venda por '+fmt(s.price)+'.','Rende '+fmt(s.income)+' por cada hora do jogo.'],[{t:'Comprar',dis:P.money<s.price,fn:()=>{P.money-=s.price;s.owned=true;msg('COMPRASTE '+s.name.toUpperCase(),2,'#ffc21a');logEvent('Novo dono para '+s.name);autoSave()}},{t:'Sair'}],null,s.name);
}

// ---------- serviços (táxi, ambulância, bombeiros, vigilante) ----------
const SVC={taxi:'taxi',ambulancia:'amb',bombeiros:'fire',policia:'vig'};
function startService(){
  const c=P.car;if(!c||M)return;const k=SVC[c.type];if(!k)return;
  if(k==='taxi')startM(svcTaxi());else if(k==='amb')startM(svcAmb());else if(k==='fire')startM(svcFire());else startM(svcVig());
}
function svcTaxi(){const m={svc:'taxi',title:'TÁXI',text:'Apanha o passageiro',reward:0,time:45,fares:0,riding:false,pass:null,
  pts(){return [this.riding?this.tgt:this.pass]},sub(){return 'Corridas: '+this.fares},
  bonusEnd(){return this.fares*60},
  timeout(){return 'fail:Acabou o turno. '+this.fares+' corridas.'},
  spawn(){const p=randWalk(250,700);const q=makePed(p.x,p.y,'pass');peds.push(q);this.pass=track(q)},
  update(){const c=P.car;if(!c||c.type!=='taxi')return 'fail:Saíste do táxi';if(!this.pass&&!this.riding)this.spawn();
    if(!this.riding){if(this.pass.dead&&!this.pass.boarded){this.spawn();return}
      if(hyp(c.x-this.pass.x,c.y-this.pass.y)<50&&Math.abs(c.fs)<70){this.pass.dead=true;this.pass.boarded=true;this.riding=true;const d=randWalk(700,1800);this.tgt=d;this.fare=Math.round(80+hyp(d.x-c.x,d.y-c.y)/8);this.time+=Math.round(hyp(d.x-c.x,d.y-c.y)/230+6);this.text='Leva o passageiro ao destino';tone(700,.08,.1,'triangle')}}
    else if(near(this.tgt,55)&&Math.abs(c.fs)<70){const v=Math.round(this.fare*(1+this.fares*.1));P.money+=v;floatText(c.x,c.y,'Corrida +'+fmt(v));this.fares++;stats.fares++;this.riding=false;this.pass=null;this.text='Apanha o próximo passageiro';tone(900,.1,.1,'triangle')}}};return m}
function svcAmb(){const m={svc:'amb',title:'AMBULÂNCIA',text:'Recolhe os feridos e leva-os ao hospital',reward:0,time:70,lvl:1,inj:[],carry:0,saved:0,
  pts(){const a=this.inj.filter(p=>!p.dead);if(this.carry>0)a.unshift(hospSite);return a.slice(0,4)},sub(){return 'Nível '+this.lvl+' · A bordo '+this.carry+'/3 · Salvos '+this.saved},
  bonusEnd(){return this.saved*50},timeout(){return 'fail:Acabou o turno. Salvaste '+this.saved+' pessoas.'},
  batch(){for(let i=0;i<this.lvl+2;i++){const p=randWalk(300,1300);const q=makePed(p.x,p.y,'civ');q.inj=true;q.a=R(0,TAU);peds.push(q);this.inj.push(track(q))}},
  update(){const c=P.car;if(!c||c.type!=='ambulancia')return 'fail:Saíste da ambulância';if(!this.inj.length&&!this.carry)this.batch();
    for(const p of this.inj){if(p.dead)continue;if(this.carry<3&&hyp(c.x-p.x,c.y-p.y)<50&&Math.abs(c.fs)<70){p.dead=true;p.boarded=true;this.carry++;tone(700,.08,.1,'triangle')}}
    const lost=this.inj.filter(p=>p.dead&&!p.boarded).length;if(lost){note('Perdeste um paciente','#ff9a7a')}
    this.inj=this.inj.filter(p=>!p.dead);
    if(this.carry>0&&near(hospSite,70)&&Math.abs(c.fs)<80){const v=300*this.lvl*this.carry;P.money+=v;floatText(c.x,c.y,'Salvos +'+fmt(v));this.saved+=this.carry;this.time+=20*this.carry;this.carry=0;tone(900,.1,.1,'triangle');
      if(!this.inj.length){this.lvl++;this.time+=20;note('Nível '+this.lvl+'!','#7ee36a')}}}};return m}
function svcFire(){const m={svc:'fire',title:'BOMBEIROS',text:'Apaga os carros em chamas (dispara com clique ou J)',reward:0,time:90,lvl:1,list:[],done:0,
  pts(){return this.list.filter(c=>c.burning>0)},sub(){return 'Nível '+this.lvl+' · Apagados '+this.done},
  bonusEnd(){return this.done*80},timeout(){return 'fail:Acabou o turno. Apagaste '+this.done+' fogos.'},
  batch(){for(let i=0;i<this.lvl+1;i++){let c=null;const cand=cars.filter(o=>o.driver==='npc'&&o.role==='traffic'&&!o.mission&&hyp(o.x-P.x,o.y-P.y)>300&&hyp(o.x-P.x,o.y-P.y)<1200);
      if(cand.length)c=pick(cand);else{const s=laneSpawn(400,1100,false);if(s){c=makeCar('sedan',s.x,s.y,Math.atan2(DY[s.dir],DX[s.dir]));cars.push(c)}}
      if(!c)continue;c.fireSvc=true;c.hp=1;damageCar(c,5,false);c.ext=0;this.list.push(track(c))}},
  update(){const c=P.car;if(!c||c.type!=='bombeiros')return 'fail:Saíste do camião';if(!this.list.length)this.batch();
    for(const o of this.list){if(o.extinguished&&!o.paid){o.paid=true;this.done++;const v=400*this.lvl;P.money+=v;floatText(o.x,o.y,'Apagado +'+fmt(v));this.time+=10}}
    if(this.list.some(o=>o.dead&&!o.missed)){for(const o of this.list)if(o.dead)o.missed=true;note('Um carro explodiu!','#ff9a7a')}
    if(this.list.every(o=>o.paid||o.dead)){this.list=[];this.lvl++;this.time+=25;note('Nível '+this.lvl+'!','#7ee36a')}}};return m}
function svcVig(){const m={svc:'vig',title:'VIGILANTE',text:'Destrói o carro do criminoso',reward:0,time:90,lvl:1,done:0,car:null,
  pts(){return [this.car]},sub(){return 'Nível '+this.lvl+' · Apanhados '+this.done},
  bonusEnd(){return this.done*100},timeout(){return 'fail:O criminoso fugiu. Apanhaste '+this.done+'.'},
  spawn(){const s=laneSpawn(550,950,true)||laneSpawn(400,1200,false);if(!s)return;const c=spawnCar(s,pick(['sedan','esportivo','pickup','van']),'crook','#5a1a1a');c.ai.cruise=260+this.lvl*10;c.hp=c.maxhp=120+this.lvl*20;this.car=track(c);this.hitCar=c},
  update(){const c=P.car;if(!c||c.type!=='policia')return 'fail:Saíste da viatura';if(!this.car||this.car.gone)this.spawn();if(!this.car)return;
    if(this.car.dead||this.car.burning>0){const v=500*this.lvl;P.money+=v;floatText(this.car.x,this.car.y,'Criminoso +'+fmt(v));this.done++;this.lvl++;this.time=Math.min(150,this.time+60);this.car.mission=false;this.car=null;tone(900,.1,.1,'triangle')}}};return m}
