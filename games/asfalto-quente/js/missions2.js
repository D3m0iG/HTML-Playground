// ===== missões novas: furtiva, rapto, prisão, camião, defesa, sabotagem, corridas, bomba, isco, perseguição, contrabando, golpe =====
const later=(m,fn)=>setTimeout(()=>{if(M===m)fn()},0);
function placePed(x,y,role,g){const p=makePed(x,y,role,g);const [px,py]=resolveCircle(p.x,p.y,7);p.x+=px;p.y+=py;p.home={x:p.x,y:p.y};peds.push(p);return p}
// um peão que te acompanha (a pé ou dentro do carro)
function escortPed(p){
  if(p.dead)return;
  if(p.boarded){if(!P.car){p.boarded=false;p.follow=true;const [ex,ey]=[P.x+12,P.y];p.x=ex;p.y=ey;const [px,py]=resolveCircle(p.x,p.y,7);p.x+=px;p.y+=py}else{p.x=P.car.x;p.y=P.car.y}return}
  p.follow=true;
  if(P.car&&!P.car.boat&&hyp(P.car.x-p.x,P.car.y-p.y)<62&&Math.abs(P.car.fs)<80){p.boarded=true;p.follow=false;tone(700,.08,.1,'triangle')}
}
function carHpPct(c){return Math.max(0,Math.round(c.hp/c.maxhp*100))}

// 21. missão furtiva
function guardSees(g,x,y){
  const range=(isNight()?120:170)*(weather==='nevoeiro'?.6:1)*(blackout>0?.75:1);
  const d=hyp(x-g.x,y-g.y);if(d>range)return false;if(d<26)return true;
  if(Math.abs(angDiff(g.a,Math.atan2(y-g.y,x-g.x)))>.62)return false;return losClear(g.x,g.y,x,y)}
function tFurtiva(o){const c=randWalk(1000,1800);
  const m={title:o.title||'TRABALHO',text:o.text||'Entra sem ser visto e rouba o dossier',reward:o.reward||RI(30,42)*100,doc:{x:c.x,y:c.y},stage:0,seen:0,guards:[],time:200,news:o.news,
    pts(){return [this.stage===0?this.doc:this.out]},sub(){return this.seen>0?'Estão a ver-te!':this.stage===0?'Fica fora dos cones de visão dos guardas':'Afasta-te 400 m da zona'},
    update(dt){
      if(this.alarm)return 'fail:Foste visto! Os guardas deram o alarme';
      if(this.guards.some(g=>g.dead||g.hostile)){this.alarm=true;for(const q of this.guards){q.hostile=true;q.patrol=null}return}
      let seenNow=false;for(const g of this.guards){if(guardSees(g,me().x,me().y))seenNow=true}
      this.seen=seenNow?this.seen+dt:Math.max(0,this.seen-dt*.5);
      if(this.seen>.45){this.alarm=true;for(const g of this.guards){g.hostile=true;g.patrol=null}return}
      if(this.stage===0&&near(this.doc,24)){this.stage=1;this.out={x:this.doc.x,y:this.doc.y};this.text='Sai da zona sem ser visto';tone(900,.1,.1,'triangle');note('Tens o dossier!','#ffd66a')}
      if(this.stage===1&&hyp(me().x-this.doc.x,me().y-this.doc.y)>400)return o.onDone?o.onDone(this):'win'}};
  later(m,()=>{for(let i=0;i<4;i++){const a=i*Math.PI/2+R(-.3,.3),r=R(70,130),pts=[];for(let k=0;k<3;k++){const aa=a+k*.9;const q={x:c.x+Math.cos(aa)*r,y:c.y+Math.sin(aa)*r};const [px,py]=resolveCircle(q.x,q.y,8);q.x+=px;q.y+=py;pts.push(q)}
    const g=placePed(pts[0].x,pts[0].y,'guard');g.patrol=pts;g.pi=1;g.weapon='smg';m.guards.push(track(g))}});
  return m}

// 22. rapto e resgate
function tRapto(o){const c=randWalk(900,1600),e=o.enemy!=null?o.enemy:RI(0,2);
  const m={title:o.title||'TRABALHO',text:o.text||'Liberta o refém (elimina os raptores)',reward:o.reward||RI(40,55)*100,stage:0,loc:c,time:null,base:0,news:o.news,
    pts(){return this.stage===0?[this.loc]:this.stage===1?[this.hostage]:[this.dest]},
    sub(){return this.stage===2&&P.car?'Carro: '+carHpPct(P.car)+'% · não deixes baixar de '+this.minPct+'%':''},
    update(dt){const h=this.hostage;if(!h)return;if(h.dead&&!h.boarded)return 'fail:'+(o.who||'O refém')+' morreu';
      if(this.stage===0){if(this.guards.every(g=>g.dead)){this.stage=1;this.text=o.text2||'Vem buscar o refém de carro';h.stun=0;h.role='civ';note((o.who||'O refém')+' está livre!','#7ee36a')}return}
      escortPed(h);
      if(this.stage===1&&h.boarded){this.stage=2;this.car=P.car;this.minPct=Math.max(10,carHpPct(P.car)-35);this.dest=o.dest||randWalk(1500,2400);this.text=o.text3||'Leva o refém para um local seguro';this.time=Math.round(hyp(this.dest.x-P.x,this.dest.y-P.y)/180+40);
        for(let i=0;i<2;i++){const s=laneSpawn(500,800,true);if(!s)continue;const hc=spawnCar(s,GANGS[e].car,'hunter',GANGS[e].c);hc.gang=e;hc.crew=2;hc.ai.cruise=270;track(hc)}note('Os '+GANGS[e].n+' vêm atrás de ti!','#ff9a7a')}
      if(this.stage===2){if(P.car&&carHpPct(P.car)<this.minPct)return 'fail:'+(o.who||'O refém')+' ficou ferido no caminho';
        if(near(this.dest,60)&&(!P.car||Math.abs(P.car.fs)<90)){h.boarded=false;h.dead=true;return 'win'}}}};
  later(m,()=>{const h=placePed(c.x,c.y,'civ');h.inj=false;h.stun=999;h.color=o.color||'#e9e4d6';m.hostage=track(h);m.guards=guardsAt(c.x,c.y,3,'gang',e,true)});
  return m}

// 20. fuga da carrinha prisional
function tPrisao(o){const s=laneSpawn(700,1100,true)||laneSpawn(400,1300,false);
  const van=spawnCar(s,'prisional','nav');van.tgt=randWalk(2400,3600);van.ai.cruise=190;van.hp=van.maxhp=300;
  const m={title:o.title||'TRABALHO',text:o.text||'Pára a carrinha prisional (danifica-a)',reward:o.reward||RI(50,65)*100,van,stage:0,time:200,esc:[],news:o.news||'Fuga espectacular de uma carrinha prisional',
    pts(){return this.stage===0?[this.van]:this.stage===1?[this.pris]:[this.dest]},sub(){return this.stage===0?'Carrinha: '+carHpPct(this.van)+'%':''},
    update(dt){const v=this.van;
      if(this.stage===0){if(v.dead)return 'fail:A carrinha explodiu com o preso lá dentro';
        if(v.hp<v.maxhp*.42){this.stage=1;v.role=null;v.driver=null;v.frozen=true;const w=walkNear(v.x-Math.sin(v.a)*22,v.y+Math.cos(v.a)*22),p=placePed(w.x,w.y,'civ');p.color='#ff7a1a';p.hair=o.hair||'#2a1b10';this.pris=track(p);
          this.text=(o.who||'O preso')+' saiu! Leva-o para longe';addHeat(Math.max(0,300-heat));for(const e of this.esc)if(e.driver==='npc'){e.role='police';e.crew=2}}
        if(v.tgt&&hyp(v.x-v.tgt.x,v.y-v.tgt.y)<120)return 'fail:A carrinha chegou à prisão';return}
      const p=this.pris;if(p.dead&&!p.boarded)return 'fail:'+(o.who||'O preso')+' morreu';escortPed(p);
      if(this.stage===1&&p.boarded){this.stage=2;this.dest=o.dest||randWalk(1600,2600);this.text='Leva-o até ao esconderijo combinado';this.time=Math.max(this.time,Math.round(hyp(this.dest.x-P.x,this.dest.y-P.y)/170+30))}
      if(this.stage===2&&near(this.dest,60)){p.boarded=false;p.dead=true;return 'win'}}};
  later(m,()=>{track(van);for(const k of [-1,1]){const e=makeCar('policia',van.x+Math.cos(van.a)*80*k,van.y+Math.sin(van.a)*80*k,van.a);e.driver='npc';e.role='nav';e.tgt=van;e.ai={dir:s.dir,road:s.road,plan:false,cruise:200,wait:0};e.crew=2;cars.push(e);m.esc.push(track(e))}});
  return m}

// 24. roubo de camião em andamento
function tCamiao(o){const s=laneSpawn(600,1000,true)||laneSpawn(400,1300,false);const tr=spawnCar(s,'camiao','nav','#3f6fb0');tr.tgt=randWalk(3000,4200);tr.ai.cruise=215;tr.fast=true;tr.hp=tr.maxhp=300;
  const m={title:o.title||'TRABALHO',text:'Salta para o camião em andamento: encosta-te ao lado dele e carrega em '+(touch.on?'Carro':'E'),reward:o.reward||RI(40,52)*100,truck:tr,stage:0,time:150,
    pts(){return [this.stage===0?this.truck:chopSite]},sub(){return this.stage===0?(P.car?'Iguala a velocidade dele e encosta-te':'Precisas de um carro para o apanhar'):''},
    update(){const t=this.truck;if(t.dead||t.burning>0)return 'fail:O camião foi destruído';
      if(this.stage===0){if(P.car===t){if(Math.abs(t.fs)>70){this.stage=1;this.text='Leva o camião ao desmanche do porto';crime(t.x,t.y,20)}else return 'fail:Tinhas de saltar com o camião em andamento'}
        if(t.tgt&&hyp(t.x-t.tgt.x,t.y-t.tgt.y)<120)return 'fail:O camião chegou ao destino';return}
      if(P.car!==t){this.text='Volta para o camião';return}this.text='Leva o camião ao desmanche do porto';
      if(near(chopSite,70)&&Math.abs(t.fs)<120){t.driver=null;P.car=null;P.x=chopSite.x;P.y=chopSite.y+30;const [px,py]=resolveCircle(P.x,P.y,7);P.x+=px;P.y+=py;t.gone=true;return 'win'}}};
  later(m,()=>track(tr));return m}

// 25. defender o território
function tDefender(o){const site=o.site,e=o.enemy!=null?o.enemy:RI(0,2);
  const m={title:o.title||'DEFESA',text:o.text||'Defende '+site.name+'!',reward:o.reward||3000,site,hp:100,wave:0,waveT:o.arm||8,time:o.time||100,news:o.news,
    pts(){const a=[this.site];return a},sub(){return (o.guardName||'Negócio')+': '+Math.max(0,Math.round(this.hp))+'%  ·  Vaga '+Math.min(3,this.wave)+'/3'},
    timeout(){return 'win'},
    update(dt){if(o.vip&&o.vip.dead)return 'fail:'+(o.guardName||'Ele')+' morreu';
      this.waveT-=dt;if(this.wave<3&&this.waveT<=0){this.wave++;this.waveT=24;const a=R(0,TAU);
        for(let i=0;i<3+this.wave;i++){const x=site.x+Math.cos(a)*R(320,420)+R(-40,40),y=site.y+Math.sin(a)*R(320,420)+R(-40,40);if(tileAt(x,y)===BLD||tileAt(x,y)===WATER)continue;const g=placePed(x,y,'gang',e);g.hostile=true;g.raider=true;track(g)}
        note('Vaga '+this.wave+'! Os '+GANGS[e].n+' estão a chegar','#ff9a7a')}
      let n=0;for(const p of this.ents)if(p.raider&&!p.dead){if(hyp(p.x-site.x,p.y-site.y)<80)n++;else if(hyp(p.x-site.x,p.y-site.y)>160&&hyp(p.x-me().x,p.y-me().y)>260){const ang=Math.atan2(site.y-p.y,site.x-p.x);p.x+=Math.cos(ang)*90*dt;p.y+=Math.sin(ang)*90*dt;p.walk+=dt*10;const [px,py]=resolveCircle(p.x,p.y,7);p.x+=px;p.y+=py}}
      this.hp-=n*5*dt;if(this.hp<=0)return 'fail:'+(o.lostTxt||'Os '+GANGS[e].n+' destruíram o negócio');
      if(this.wave>=3&&this.ents.filter(p=>p.raider&&!p.dead).length===0)return 'win'}};
  return m}

// 26. sabotagem
function tSabotagem(o){const e=o.enemy!=null?o.enemy:RI(0,2);let c=randWalk(900,1800);for(let i=0;i<40;i++){const q=randWalk(700,2400);if(district(q.x,q.y)===e){c=q;break}}
  const m={title:o.title||'TRABALHO',text:'Destrói os 3 carros e o camião-cisterna dos '+GANGS[e].n+' sem deixar testemunhas',reward:o.reward||RI(45,60)*100,tg:[],time:220,witnessed:false,
    pts(){return this.tg.filter(c=>!c.dead&&!(c.burning>0))},sub(){return 'Alvos: '+this.tg.filter(c=>c.dead||c.burning>0).length+'/'+this.tg.length+(this.witnessed?' · Viram-te! (paga a metade)':'')},
    update(){if(!this.tg.length)return;
      for(const t of this.tg)if((t.dead||t.burning>0)&&!t.counted){t.counted=true;for(const g of this.guards)if(!g.dead&&hyp(g.x-me().x,g.y-me().y)<260&&losClear(g.x,g.y,me().x,me().y)){if(!this.witnessed)note('Um dos '+GANGS[e].n+' viu-te!','#ff9a7a');this.witnessed=true}}
      if(this.tg.every(t=>t.counted)){if(this.witnessed)this.bonus=-this.reward/2;return 'win'}}};
  later(m,()=>{for(let i=0;i<3;i++){const q=randWalk(60,200,c);const s=laneSpawn(0,260,false,q);if(!s)continue;const k=makeCar(GANGS[e].car,s.x,s.y,Math.atan2(DY[s.dir],DX[s.dir]),GANGS[e].c);k.gang=e;cars.push(k);m.tg.push(track(k))}
    const s=laneSpawn(0,300,false,c);if(s){const k=makeCar('camiao',s.x,s.y,Math.atan2(DY[s.dir],DX[s.dir]),'#d9d5c8');k.hp=k.maxhp=90;k.tanker=true;cars.push(k);m.tg.push(track(k))}
    m.guards=guardsAt(c.x,c.y,4,'gang',e)});
  return m}

// 27. corridas ilegais (campeonato por bairro)
const RACERS=[['Faísca','Turbo Tó','Mestre Gil'],['Vespa','Lara Néon','Zé Pistão'],['Avó Rápida','Rui Raiz','Nuno Nitro']];
let raceWins=[false,false,false];
function tRua(d){const bet=[500,1000,2000][d];
  const m=tCorrida({title:'CORRIDA · '+DNAME[d].toUpperCase(),reward:bet*3+(isNight()?bet:0)});m.text='Vai à linha de partida · aposta de '+fmt(bet);m.bet=bet;m.race=d;
  const up=m.update;m.update=function(dt){const r=up.call(this,dt);this.racers.forEach((c,i)=>{if(!c.label)c.label=RACERS[d][i%3]});
    if(r==='win'){stats.races++;if(!raceWins[d]){raceWins[d]=true;note('Campeonato do '+DNAME[d]+' ganho!','#7ee36a');
      if(raceWins.every(Boolean)){this.after=()=>{P.money+=10000;msg('CAMPEÃO DA CIDADE  +$10 000',3,'#ffc21a');const c=makeCar('esportivo',P.x+40,P.y,0,'#ffc21a');c.upg={motor:true,nitro:true,pneus:true};c.nitro=1;c.trophy=true;cars.push(c);note('O desportivo do campeão está ao teu lado','#ffd66a');logEvent('Novo campeão das corridas ilegais da cidade')}}}}
    return r};
  return m}

// 28. bomba de velocidade
function tBombaVel(o){const c=nearCar('esportivo','#2b2b2b');
  const m={title:o.title||'TRABALHO',text:'Entra no carro. Quando passares dos 180, não podes abrandar!',reward:o.reward||RI(40,50)*100,car:c,stage:0,slow:0,time:null,news:'Carro com bomba atravessa a cidade em alta velocidade',
    pts(){return [this.stage===0?this.car:this.dest]},sub(){if(this.stage<2)return '';const v=Math.round(Math.abs(this.car.fs)/2.5);return 'Velocidade '+v+' · mínimo 60'+(this.slow>0?'  ABRANDASTE!':'')},
    update(dt){const c=this.car;if(c.dead||c.burning>0)return 'fail:O carro foi destruído';
      if(this.stage===0&&P.car===c){this.stage=1;this.dest=randWalk(2200,3200);this.text='Acelera! A bomba arma-se aos 180';}
      if(this.stage>=1&&P.car!==c){if(this.stage===2){c.byPlayer=false;explodeCar(c);return 'fail:Saíste do carro e a bomba rebentou'}this.text='Volta para o carro';return}
      if(this.stage===1){this.text='Acelera! A bomba arma-se aos 180';if(Math.abs(c.fs)>450){this.stage=2;msg('BOMBA ARMADA!',1.6,'#ff4b3a');tone(300,.4,.12,'square');this.text='Leva o carro ao destino sem abrandar'}}
      if(this.stage===2){if(Math.abs(c.fs)<150){this.slow+=dt;if(Math.random()<dt*8)tone(1500,.04,.06,'square')}else this.slow=Math.max(0,this.slow-dt);
        if(this.slow>1.3){c.byPlayer=false;explodeCar(c);return 'fail:Abrandaste demasiado'}
        if(near(this.dest,80)){msg('BOMBA DESARMADA',1.8,'#7ee36a');return 'win'}}}};
  later(m,()=>{if(c)track(c)});return m}

// 29. carro-isco
function tIsco(o){const c=nearCar('esportivo','#e8262b');
  const m={title:o.title||'TRABALHO',text:'Entra no desportivo vermelho e atrai a polícia',reward:o.reward||RI(45,55)*100,car:c,stage:0,time:null,
    pts(){return this.stage===0?[this.car]:[]},sub(){return this.stage===1?'Mantém pelo menos 2 estrelas, longe do banco':''},
    timeout(){return this.stage===1?'win':'fail:O tempo acabou'},
    update(dt){const c=this.car;if(this.stage===0){if(c.dead)return 'fail:O carro foi destruído';if(P.car===c){this.stage=1;this.time=75;addHeat(Math.max(0,330-heat));this.text='Faz-te perseguir durante 75 segundos';msg('ATRAI A POLÍCIA!',1.6)}return}
      if(stars()<2){this.low=(this.low||0)+dt;if(this.low>4)return 'fail:A polícia desistiu de ti e voltou ao banco'}else this.low=0;
      if(hyp(me().x-bankSite.x,me().y-bankSite.y)<1100)this.text='Afasta-te do banco!';else this.text='Faz-te perseguir. Não deixes a polícia ir para o banco'}};
  later(m,()=>{if(c)track(c)});return m}

// 30. perseguição a pé
function tPerseguicao(o){const p0=randWalk(250,450);
  const m={title:o.title||'TRABALHO',text:'Apanha o informador a pé (encosta-te a ele ou dá-lhe um soco)',reward:o.reward||RI(25,32)*100,time:90,close:0,
    pts(){return [this.r]},sub(){return this.r?Math.round(hyp(this.r.x-P.x,this.r.y-P.y)/8)+' m':''},
    onPunch(p){if(p===this.r)this.caught=true},
    update(dt){const r=this.r;if(!r)return;if(r.dead)return 'fail:Precisávamos dele vivo';if(P.car)return 'fail:Tinhas de o apanhar a pé';
      const d=hyp(r.x-P.x,r.y-P.y);if(d>700)return 'fail:Ele fugiu';
      if(d<500){r.state='flee';r.flee={x:P.x,y:P.y};r.timer=1}
      this.close=d<18?this.close+dt:0;if(this.close>.8||this.caught){r.stun=999;r.mission=false;return 'win'}}};
  later(m,()=>{const r=placePed(p0.x,p0.y,'runner');r.color='#38c6d9';r.hp=999;m.r=track(r)});return m}

// 23. contrabando de barco
function tContrabando(o){const st=nearestDock(P.x,P.y),far=docks.slice().sort((a,b)=>hyp(b.x-st.x,b.y-st.y)-hyp(a.x-st.x,a.y-st.y))[0];
  const m={title:o.title||'TRABALHO',text:'Vai ao cais e entra na lancha de contrabando',reward:o.reward||RI(45,60)*100,stage:0,boat:null,from:st,to:far,time:null,news:'Guarda costeira persegue contrabandistas no rio',
    pts(){return [this.stage===0?(this.boat||this.from):this.to]},sub(){return this.stage===1?'Barco: '+carHpPct(this.boat)+'%':''},
    update(){const b=this.boat;if(!b)return;if(b.dead||b.burning>0)return 'fail:A lancha afundou';
      if(this.stage===0&&P.car===b){this.stage=1;this.text='Leva as caixas até ao cais do outro lado';this.time=Math.round(hyp(this.to.x-b.x,this.to.y-b.y)/220+35);addHeat(Math.max(0,140-heat));note('A guarda costeira está atrás de ti!','#9cc4ff')}
      if(this.stage===1&&P.car!==b){this.text='Volta para a lancha';return}
      if(this.stage===1&&hyp(b.x-this.to.bx,b.y-this.to.by)<90)return 'win'}};
  later(m,()=>{const b=makeCar('barco',st.bx,st.by,Math.PI/2,'#2b2b2b');cars.push(b);m.boat=track(b)});return m}

// 19. o golpe do século (assalto em equipa)
const CREW=[{k:'dino',n:'Dino, o condutor',d:'deixa um carro de fuga blindado com nitro à porta',cut:4000},{k:'bia',n:'Bia, a pirata informática',d:'atrasa o alarme: só 2 estrelas na fuga',cut:4000},{k:'ruca',n:'Ruca, o atirador',d:'abate guardas a partir de um telhado',cut:4000}];
let heistDone=false;
function openHeist(){
  if(heistDone)return dialog('heist',['O golpe do século só se faz uma vez. Agora vivemos dos juros.']);
  if(M)return dialog('heist',['Acaba o que tens em mãos e volta.']);
  const crew={};
  const pickCrew=()=>dialog('heist',['Escolhe a equipa. Cada um leva '+fmt(4000)+' da tua parte de '+fmt(30000)+'.',CREW.map(c=>(crew[c.k]?'✓ ':'· ')+c.n+': '+c.d).join('\n')],
    CREW.map(c=>({t:(crew[c.k]?'Dispensar ':'Contratar ')+c.n.split(',')[0],fn:()=>{crew[c.k]=!crew[c.k];setTimeout(pickCrew,30)}})).concat([{t:'Começar o golpe',fn:()=>startM(tGolpe(crew))},{t:'Desistir'}]));
  dialog('heist',['O cofre do Casino da Esquina guarda o dinheiro das três gangues.','Entras, abres o cofre e foges. Mas não sozinho.'],null,()=>setTimeout(pickCrew,30));
}
function tGolpe(crew){const v=props.find(p=>p.name==='Casino da Esquina')||props[3];const cut=CREW.filter(c=>crew[c.k]).reduce((a,c)=>a+c.cut,0);
  const m={title:'O GOLPE DO SÉCULO',text:'Vai a pé até ao cofre do casino',reward:30000-cut,stage:0,vault:v,drill:0,time:null,sniperT:4,news:'Golpe do século: cofre do casino esvaziado',
    pts(){return [this.stage<2?this.vault:homeSite]},sub(){return this.stage===1?'A abrir o cofre: '+Math.round(this.drill/12*100)+'% (fica perto)':''},
    update(dt){
      if(this.stage===0){if(!P.car&&near(this.vault,30)){this.stage=1;this.text='Aguenta enquanto o cofre abre';guardsAt(v.x,v.y,6,'guard',-1,true).forEach(g=>{g.x+=R(-160,160);g.y+=R(-160,160);const [px,py]=resolveCircle(g.x,g.y,7);g.x+=px;g.y+=py});note('Os seguranças do casino!','#ff9a7a')}return}
      if(this.stage===1){if(hyp(me().x-v.x,me().y-v.y)<90)this.drill+=dt;if(Math.random()<dt*3)sparks(v.x,v.y,3);
        if(crew.ruca){this.sniperT-=dt;if(this.sniperT<=0){this.sniperT=3.5;const g=this.ents.find(q=>q.role==='guard'&&!q.dead);if(g){killPed(g,false);noise(.3,.5,1800);note('Ruca: "Um a menos."','#cfe08a')}}}
        if(this.drill>=12){this.stage=2;this.text='Foge para o esconderijo com o dinheiro';addHeat(Math.max(0,(crew.bia?140:620)-heat));msg('COFRE ABERTO!',1.8);
          if(crew.dino){const s=laneSpawn(0,200,false,v)||laneSpawn(0,500,false,v);if(s){const c=makeCar('esportivo',s.x,s.y,Math.atan2(DY[s.dir],DX[s.dir]),'#15161a');c.upg={nitro:true,blind:true,motor:true};c.maxhp=Math.round(c.maxhp*1.6);c.hp=c.maxhp;c.nitro=1;cars.push(c);track(c);note('Dino: "O carro está à porta, com a chave na ignição."','#cfe08a')}}}
        return}
      if(near(homeSite,40)){heistDone=true;return 'win'}}};
  return m}

// ---------- jornalista ----------
let pressJobs=0;
function exposeChoice(after){
  const alive=GANGS.map((g,i)=>i).filter(i=>!GANGS[i].dead);
  if(!alive.length){if(after)after();return}
  dialog('press',['Tenho material para fazer cair um chefe. Quem vai para a primeira página?'],alive.map(i=>({t:GANGS[i].boss+' ('+GANGS[i].n+')',fn:()=>{GANGS[i].dead=true;GANGS[i].arrested=true;logEvent('Reportagem leva à prisão de '+GANGS[i].boss);msg(GANGS[i].boss.toUpperCase()+' PRESO',2.4,'#9cc4ff');if(after)after()}})).concat([{t:'Ainda não',fn:()=>{pressPending++}}]));
}
let pressPending=0;
const PRESS_JOBS=[
  {l:['Os chefes das gangues vão encontrar-se num armazém.','Preciso de fotografias. Aproxima-te, mas não demasiado.'],m:()=>tFoto()},
  {l:['Há um gravador escondido num carro dos Vidraça.','Traz-me o carro inteiro, aqui à redacção.'],m:()=>{const m=tCarro({title:'REPORTAGEM',reward:3000});m.tgt=pressSite;m.text='Rouba o carro com o gravador';const up=m.update;m.update=function(dt){if(this.stage===1)this.tgt=pressSite;return up.call(this,dt)};return m}},
  {l:['Tenho um dossier na esquadra que a polícia quer destruir.','Traz-mo. Vão-te perseguir, claro.'],m:()=>{const m=tFurtiva({title:'REPORTAGEM',text:'Rouba o dossier sem seres visto',reward:3500});return m}},
];
function tFoto(){const c=randWalk(900,1700),e=RI(0,2);
  const m={title:'REPORTAGEM',text:'Fotografa o encontro (fica entre 9 e 20 m do grupo)',reward:3000,loc:c,shot:0,time:150,
    pts(){return [this.loc]},sub(){const d=hyp(me().x-c.x,me().y-c.y)/8;return 'Fotos: '+Math.round(this.shot/3*100)+'%'+(d<9?' · DEMASIADO PERTO':d<20?' · boa distância':'')},
    update(dt){if(this.ents.some(p=>p.hostile))return 'fail:Viram-te com a máquina!';
      const d=hyp(me().x-c.x,me().y-c.y);if(d<72){for(const p of this.ents)p.hostile=true;return}
      if(d<165&&losClear(me().x,me().y,c.x,c.y)){this.shot+=dt;if(Math.random()<dt*2){tone(2000,.03,.05,'square');part(me().x,me().y,0,0,.08,10,'#fff','flash')}}
      if(this.shot>=3)return 'win'}};
  later(m,()=>{const gs=guardsAt(c.x,c.y,2,'gang',e).concat(guardsAt(c.x,c.y,2,'gang',(e+1)%3));const b=placePed(c.x,c.y,'guard');b.color='#c9a227';gs.push(track(b));
    for(const q of gs){q.patrol=[{x:q.x,y:q.y}];q.a=Math.atan2(c.y-q.y,c.x-q.x)}});return m}
function openPress(){
  if(M)return dialog('press',['Estou a fechar uma edição. Volta quando estiveres livre.']);
  if(pressPending>0){pressPending--;return exposeChoice(checkWitnessEnding)}
  const extra=choices.testemunha===true&&!choices.pressWit;
  if(extra){choices.pressWit=true;return dialog('press',['A testemunha que salvaste contou-me tudo sobre o Inspector Rocha.','Com isto, posso derrubar mais alguém.'],null,()=>exposeChoice(checkWitnessEnding))}
  if(pressJobs>=PRESS_JOBS.length)return dialog('press',['Já fizemos história juntos. A cidade lê-nos todas as manhãs.']);
  const j=PRESS_JOBS[pressJobs];
  dialog('press',j.l.concat(['Reportagem '+(pressJobs+1)+' de 3 · cada uma permite-me derrubar um chefe']),[{t:'Aceitar',fn:()=>{const m=j.m();m.title='REPORTAGEM '+(pressJobs+1)+'/3';m.giver=-1;m.after=()=>{pressJobs++;heat=Math.max(0,heat-150);setTimeout(()=>exposeChoice(checkWitnessEnding),400)};startM(m)}},{t:'Agora não'}]);
}

// ---------- irmão ----------
let broStage=0,broNext=1;
const BRO=[
  {l:['Mano... estou metido num sarilho.','Os Raiz apanharam-me. Estou numa cave, com três tipos à porta. Vem buscar-me, por favor.'],
   m:()=>tRapto({title:'O DUARTE',who:'O Duarte',enemy:2,text:'Liberta o Duarte',text2:'Vem buscar o Duarte de carro',text3:'Leva o Duarte para casa',dest:homeSite,color:'#3a4a6a',reward:2000})},
  {l:['Desculpa, mano. Fui preso por uma coisa que nem fiz.','Vão levar-me na carrinha prisional daqui a pouco. Tu sabes o que fazer.'],
   m:()=>tPrisao({title:'O DUARTE',who:'O Duarte',text:'Pára a carrinha prisional do Duarte',dest:homeSite,reward:3000})},
  {l:['Último favor, juro. O agiota quer cobrar a minha dívida a mim.','Os homens dele vêm aí. Fica comigo até eles desistirem.'],m:()=>broDefend()},
];
function broDefend(){const p=randWalk(500,900);const vip=placePed(p.x,p.y,'civ');vip.color='#3a4a6a';vip.hp=200;vip.stun=999;vip.mission=true;
  const m=tDefender({site:{x:vip.x,y:vip.y,name:'o Duarte'},guardName:'O Duarte',vip,text:'Protege o Duarte dos homens do agiota',lostTxt:'Os homens do agiota levaram o Duarte',reward:3500,arm:6,time:90});m.title='O DUARTE';
  later(m,()=>track(vip));const up=m.update;m.update=function(dt){vip.hp=Math.min(vip.hp,this.hp*2);return up.call(this,dt)};return m}
function broAvailable(){return broStage<BRO.length&&gameDay()>=broNext}
function openBro(){const b=BRO[broStage];
  dialog('bro',b.l,[{t:'Vou já',fn:()=>{if(M)return note('Acaba primeiro o que tens em mãos');const m=b.m();m.giver=-1;m.after=()=>{broStage++;broNext=gameDay()+1;const t=['O Duarte está em casa, a salvo. Ele diz que te deve uma.','O Duarte voltou a ser um homem livre.','Os homens do agiota desistiram do Duarte. Ele vai sair da cidade.'][broStage-1];note(t,'#7ee36a');if(broStage>=3)logEvent('Irmão do devedor sai da cidade em segurança')};startM(m)}},{t:'Agora não'}]);
}

// ---------- flashbacks ----------
let flashDone=0;
const FLASH=[
  {need:3,title:'1998 · A PRIMEIRA CORRIDA',pre:['Antes da dívida, havia o asfalto.','A primeira corrida. O primeiro carro roubado. O primeiro aplauso.'],post:['Ganhaste. Foi nessa noite que o Vasco Agulha reparou em ti.'],m:()=>tCorrida({title:'1998',reward:0})},
  {need:7,title:'2003 · O EMPRÉSTIMO',pre:['O Duarte tinha uma dívida aos Ferrugem.','Pediste 20 000 ao Vasco para o salvar. Tinhas de levar o dinheiro a tempo.'],post:['Pagaste a dívida do Duarte. Mas os juros do Vasco nunca mais pararam de crescer.'],m:()=>tEntrega({title:'2003',reward:0})},
  {need:11,title:'2009 · A NOITE EM QUE TUDO CORREU MAL',pre:['Um trabalho para o Vasco correu mal.','A polícia inteira atrás de ti. Tinhas de chegar a casa.'],post:['Chegaste a casa. O Vasco pagou a fiança, e a dívida passou para 50 000.','É por isso que estás aqui.'],m:()=>tFugaFlash()},
];
function tFugaFlash(){const m={title:'2009',text:'Foge para casa!',reward:0,time:120,
  pts(){return [homeSite]},update(){if(!this.started){this.started=true;addHeat(Math.max(0,320-heat))}if(near(homeSite,40)){heat=0;return 'win'}}};return m}
function flashAvailable(){const sp=storyProg.reduce((a,b)=>a+b,0);return flashDone<FLASH.length&&sp>=FLASH[flashDone].need}
function playFlash(){const f=FLASH[flashDone];
  dialog('flash',f.pre,[{t:'Recordar',fn:()=>{const m=f.m();m.title=f.title;m.flash=true;m.giver=-1;m.after=()=>{flashDone++;setTimeout(()=>dialog('flash',f.post),300)};startM(m)}},{t:'Agora não'}],null,f.title);
}

// ---------- final secreto: a testemunha ----------
let lobsDeal=false;
function allArrested(){return GANGS.every(g=>g.dead&&g.arrested)}
function checkWitnessEnding(){if(ending||!allArrested())return;setTimeout(()=>{
  dialog('det',['Detective Lobo. Não desligues.','Os três chefes estão presos graças a ti. Falta o peixe graúdo: o Vasco Agulha.','Vem à esquadra e testemunha contra ele. Garanto-te uma vida nova.'],[{t:'Aceitar o acordo',fn:()=>{lobsDeal=true;if(M)failMission('');startM(tTestemunha())}},{t:'Pensar nisso',fn:()=>{lobsDeal=true;note('O Detective Lobo espera-te na esquadra (estrela azul)','#9cc4ff')}}])},600)}
function tTestemunha(){const m={title:'A TESTEMUNHA',text:'Chega vivo à esquadra. Os homens do Vasco estão à tua procura.',reward:0,time:null,waves:0,t:3,news:'Vasco Agulha detido após testemunho de antigo devedor',
  pts(){return [stationSite]},
  update(dt){this.t-=dt;if(this.t<=0&&this.waves<4){this.waves++;this.t=14;const s=laneSpawn(500,900,true);if(s){const h=spawnCar(s,'sedan','hunter','#1b1b1b');h.crew=3;h.ai.cruise=280;track(h)}}
    if(near(stationSite,40))return 'win'},after(){ending='C';autoSave();showEnding('C')}};return m}

// ---------- novos trabalhos nas cabines ----------
Object.assign(JOB_INTROS,{furtiva:'Há um dossier guardado por seguranças. Entra e sai sem que ninguém te veja.',rapto:'Raptaram um dos nossos. Vai buscá-lo vivo.',camiao:'Um camião cheio de electrónica vai a passar. Salta lá para dentro em andamento.',
  sabotagem:'Uma gangue está a montar negócio. Rebenta-lhes os carros, mas sem testemunhas.',bombavel:'Puseram uma bomba num carro. Se abrandar, rebenta. Só tu o consegues levar.',isco:'Preciso que a polícia olhe para outro lado. Sê o isco.',
  perseguicao:'Um informador está a fugir a pé. Apanha-o antes que fale.',contrabando:'Há mercadoria para atravessar o rio de lancha. A guarda costeira anda por lá.'});
Object.assign(JOB_MAKE,{furtiva:o=>tFurtiva(o),rapto:o=>tRapto(o),camiao:o=>tCamiao(o),sabotagem:o=>tSabotagem(o),bombavel:o=>tBombaVel(o),isco:o=>tIsco(o),perseguicao:o=>tPerseguicao(o),contrabando:o=>tContrabando(o)});
