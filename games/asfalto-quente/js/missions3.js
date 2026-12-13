// ===== lote 3: missões e personagens =====
Object.assign(CONTACTS,{
  lawyer:{name:'Dr. Ilídio Brecha, advogado',bg:'#6a5a8a',body:'#22202e',skin:'#e0b08a',hair:'#8a8a8a',style:'slick',acc:'glasses'},
  zeca:{name:'Mestre Zeca',bg:'#a8562a',body:'#3a3c41',skin:'#c98c64',hair:'#d9d9d9',style:'short',acc:'wrench'},
  mom:{name:'A tua mãe',bg:'#d98aa8',body:'#6a3a5a',skin:'#e0b08a',hair:'#bdbdbd',style:'bun',acc:'none'},
  ines:{name:'Inês',bg:'#4a7a9a',body:'#7a2a3a',skin:'#f1c9a5',hair:'#3a1a10',style:'long',acc:'none'},
  tramp:{name:'Zé das Latas, vagabundo',bg:'#6a6a4a',body:'#4a4030',skin:'#a86f4c',hair:'#8a8a7a',style:'short',acc:'hat'},
  master:{name:'Mestre Fausto, instrutor de condução',bg:'#2a6aa8',body:'#f2f2f2',skin:'#d9a27a',hair:'#1a1a1a',style:'short',acc:'cap'},
  pizza:{name:'Pizzaria Forno Veloz',bg:'#e2412f',body:'#f2f2f2',skin:'#f1c9a5',hair:'#1a1a1a',style:'short',acc:'apron'},
  club:{name:'Clube do Punho',bg:'#3a1a1a',body:'#1b1b1b',skin:'#a86f4c',hair:'#111',style:'short',acc:'scarf'},
  rally:{name:'Comissão Eleitoral',bg:'#c9a227',body:'#2a2a3a',skin:'#e0b08a',hair:'#5a3a22',style:'short',acc:'none'},
  depot:{name:'Depósito Municipal',bg:'#3f8a4f',body:'#d9a441',skin:'#c98c64',hair:'#2a1b10',style:'short',acc:'cap'},
  shipc:{name:'Casino flutuante Maré Alta',bg:'#1a3a5a',body:'#151515',skin:'#e0b08a',hair:'#111',style:'slick',acc:'none'},
  star:{name:'Kiki Néon',bg:'#ff4bd0',body:'#f2f2f2',skin:'#f1c9a5',hair:'#ffc21a',style:'long',acc:'glasses'},
  rail:{name:'Estação de comboios',bg:'#c2412a',body:'#2a2a3a',skin:'#d9a27a',hair:'#3a3a3a',style:'short',acc:'cap'},
});
const _cleanupM=cleanupM;cleanupM=function(m){if(m&&m.onEnd)try{m.onEnd()}catch(e){}_cleanupM(m)};
const _hurtPed=hurtPed;hurtPed=function(p,dmg,byP,ang,kind){if(p.brawler&&!p.dead){p.hp-=dmg;blood(p.x,p.y,3);if(p.hp<=0){p.ko=true;p.hp=1;p.stun=999;p.melee=false;p.hostile=false;floatText(p.x,p.y,'K.O.!','#ffd66a')}return}_hurtPed(p,dmg,byP,ang,kind)};
const _shoot3=shoot;shoot=function(){if(M&&M.noGuns&&!WEAP[P.frenzyW>=0?P.frenzyW:P.w].melee)M.gunUsed=true;_shoot3()};
const myCar=()=>P.car&&!P.car.boat&&!P.car.plane;
function giveCar(type,x,y,a,col){const c=makeCar(type,x,y,a||0,col);const [px,py]=resolveCircle(c.x,c.y,c.w/2);c.x+=px;c.y+=py;cars.push(c);return c}
function bulletsNear(x,y,r){let n=0;for(const b of bullets)if(b.by&&b.life>0&&hyp(b.x-x,b.y-y)<r){b.life=0;n++}return n}

// ---------- 3. feira: barraca de tiro e carrinhos de choque ----------
function tTiroFeira(){if(P.money<50){note('Custa $50','#ff9a7a');return null}P.money-=50;const s=fair.sites[1];const m={title:'BARRACA DE TIRO',text:'Acerta em 8 patos em 25 segundos',reward:300,time:25,hits:0,ducks:[],spawnT:0,
  sub(){return 'Patos: '+this.hits+'/8'},
  update(dt){if(P.car)return 'fail:Saíste da barraca';if(hyp(P.x-s.x,P.y-s.y)>140)return 'fail:Afastaste-te da barraca';if(P.ammo[1]<5)P.ammo[1]=12;if(P.w!==1)P.w=1;
    this.spawnT-=dt;if(this.spawnT<=0){this.spawnT=R(.5,.9);this.ducks.push({x:s.x-110,y:s.y-95+R(-12,12),v:R(120,190),hp:1})}
    for(const d of this.ducks){d.x+=d.v*dt;if(d.hp>0&&bulletsNear(d.x,d.y,13)){d.hp=0;this.hits++;tone(1200,.06,.1,'triangle')}}this.ducks=this.ducks.filter(d=>d.x<s.x+110&&d.hp>0);
    if(this.hits>=8)return 'win'},
  draw(){ctx.fillStyle='#7a2a1a';ctx.fillRect(s.x-120,s.y-118,240,46);ctx.fillStyle='#f2c230';for(let k=-120;k<120;k+=24)ctx.fillRect(s.x+k,s.y-118,12,6);for(const d of this.ducks){ctx.fillStyle='#ffd23a';ctx.beginPath();ctx.ellipse(d.x,d.y,9,6,0,0,TAU);ctx.fill();ctx.beginPath();ctx.arc(d.x+7,d.y-5,4,0,TAU);ctx.fill();ctx.fillStyle='#ff7a1a';ctx.fillRect(d.x+10,d.y-6,4,2)}},
  after(){stats.fairWins=(stats.fairWins||0)+1;P.armor=Math.max(P.armor,40);note('Prémio: um peluche à prova de bala (colete +40)','#ffd66a')}};return m}
function tChoque(){if(P.money<30){note('Custa $30','#ff9a7a');return null}P.money-=30;const a=fair.arena,cx=a.x+a.w/2,cy=a.y+a.h/2;
  if(P.car){P.car.driver=null;P.car=null}
  const mine=giveCar('carrinho',cx,cy,0,'#ffc21a');mine.keep=true;mine.driver='player';P.car=mine;
  const m={title:'CARRINHOS DE CHOQUE',text:'Dá 8 encontrões aos outros carrinhos',reward:400,time:45,bumps:0,list:[mine],
    sub(){return 'Encontrões: '+this.bumps+'/8'},
    update(dt){if(P.car!==mine)return 'fail:Saíste do carrinho';for(const c of this.list){if(c===mine||c.cd>0){c.cd=(c.cd||0)-dt;continue}const d=hyp(c.x-mine.x,c.y-mine.y),rv=hyp(mine.vx-c.vx,mine.vy-c.vy);if(d<c.w+4&&rv>70){c.cd=.8;this.bumps++;sparks((c.x+mine.x)/2,(c.y+mine.y)/2,6);tone(300,.08,.1,'square')}}if(this.bumps>=8)return 'win'},
    onEnd(){for(const c of this.list){if(c===P.car){P.car=null;c.driver=null;P.x=a.x+a.w+20;P.y=cy}c.gone=true}carrinhos.length=0},
    after(){stats.fairWins=(stats.fairWins||0)+1}};
  for(let i=0;i<3;i++){const c=giveCar('carrinho',a.x+30+i*60,a.y+30,R(0,TAU));c.keep=true;c.driver='script';c.ctrl=bumperAI;m.list.push(c);carrinhos.push(c)}return m}

// ---------- 19. pizzas que arrefecem ----------
function openPizza(){if(M)return dialog('pizza',['Estás ocupado. Volta depois.']);dialog('pizza',['Forno Veloz: pizzas em 30 minutos ou é de borla!','Leva a mota e entrega quatro pizzas. Quanto mais quentes chegarem, maior a gorjeta.'],[{t:'Aceitar',fn:()=>startM(tPizza())},{t:'Agora não'}],null,'Pizzaria Forno Veloz')}
function tPizza(){const bike=giveCar('mota',pizzaSite.x-T*.9,pizzaSite.y,0,'#e2412f');let last=pizzaSite;const drops=[];for(let i=0;i<4;i++){const p=randWalk(500,1100,last);drops.push({x:p.x,y:p.y,temp:100,done:false});last=p}
  return {title:'PIZZAS',text:'Entrega as 4 pizzas antes que arrefeçam',reward:0,time:200,drops,tips:0,ents:[track(bike)],
    pts(){return this.drops.filter(d=>!d.done)},sub(){return this.drops.map(d=>d.done?'✔':Math.round(d.temp)+'°').join('  ')},
    update(dt){for(const d of this.drops){if(d.done)continue;d.temp=Math.max(0,d.temp-dt*(raining?1.1:.75)*(P.car?1:1.6));if(near(d,P.car?60:30)){d.done=true;const t=Math.round(10+d.temp*1.2);this.tips+=t;P.money+=t;floatText(d.x,d.y,(d.temp>60?'Quentinha! ':d.temp>25?'Morna ':'Fria... ')+'+'+fmt(t),d.temp>25?'#ffd66a':'#9cc4ff')}}
      if(this.drops.every(d=>d.done)){this.reward=150;return 'win'}if(this.drops.every(d=>d.done||d.temp<=0)&&this.drops.filter(d=>d.done).length<2)return 'fail:As pizzas chegaram geladas'},
    timeout(){return this.drops.filter(d=>d.done).length>=3?'win':'fail:O tempo acabou'}}}

// ---------- 32. clube de combate ----------
function openClub(){if(M)return dialog('club',['Primeira regra: acaba o que estás a fazer.']);dialog('club',['Primeira regra do Clube do Punho: sem armas.','Três rondas, três adversários cada vez mais duros. Paga a casa: $2 000 ao campeão.','Usa combos (três murros seguidos) e Shift para te desviares.'],[{t:'Entrar no ringue',fn:()=>startM(tClube())},{t:'Hoje não'}],null,'Clube do Punho')}
function tClube(){const c=clubSite,ring={x:c.x+(clubSite.x<T*6?T*1.6:-T*1.6),y:c.y};const w=walkNear(ring.x,ring.y);ring.x=w.x;ring.y=w.y;
  const m={title:'CLUBE DO PUNHO',text:'Ronda 1: vence o adversário',reward:2000,time:null,round:0,foes:[],noGuns:true,ring,
    pts(){return this.round===0?[ring]:[]},sub(){return 'Ronda '+Math.max(1,this.round)+'/3 · só punhos ou bastão'},
    spawn(){this.round++;this.text='Ronda '+this.round+': vence '+(this.round===3?'o campeão "Bigorna"':'o adversário');const n=this.round===2?2:1;for(let i=0;i<n;i++){const p=placePed(ring.x+R(-40,40),ring.y+R(-40,40),'civ');p.brawler=true;p.melee=true;p.hostile=true;p.hp=50+this.round*35;p.msp=125+this.round*10;p.mdmg=5+this.round*2;p.mcd=.7;p.color=['#3a6ea5','#a33b3b','#1b1b1b'][this.round-1];track(p);this.foes.push(p)}msg('RONDA '+this.round,1.4,'#ff6a4a')},
    update(dt){if(this.gunUsed)return 'fail:Disparaste! Expulso do clube';if(P.car)return 'fail:Fugiste do ringue';
      if(this.round===0){if(near(ring,40))this.spawn();return}
      if(hyp(P.x-ring.x,P.y-ring.y)>320)return 'fail:Saíste do ringue';
      if(this.foes.every(f=>f.ko||f.dead)){this.foes=[];if(this.round>=3)return 'win';P.hp=Math.min(P.maxhp,P.hp+30);this.spawn()}},
    onEnd(){for(const f of this.foes)f.dead=true},after(){stats.fights=(stats.fights||0)+1}};return m}

// ---------- 25. caça ao tesouro ----------
const treasure={stage:0};const TREASURE=[];{for(let i=0;i<5;i++){for(let k=0;k<200;k++){const tx=Math.floor(rnd3()*CITYN),ty=Math.floor(rnd3()*CITYN);const t=tile(tx,ty);if(t!==GRASS&&t!==LOT)continue;const x=(tx+.5)*T,y=(ty+.5)*T;if(TREASURE.some(q=>hyp(q.x-x,q.y-y)<1500))continue;TREASURE.push({x,y});break}}while(TREASURE.length<5)TREASURE.push({x:HOSP.x+TREASURE.length*300,y:HOSP.y})}
const TREASURE_HINT=['Onde o '+DNAME[0]+' cheira a sal e a ferrugem, debaixo de uma árvore velha.','Perto do coração da cidade, onde a relva resiste ao alcatrão.','Lá para os lados do '+DNAME[2]+', num terreno onde ninguém estaciona.','Segue a linha das gaivotas, quase no fim do mapa.','O X marca o sítio. Cava com paciência: três segundos parado.'];
function openTramp(){const s=treasure.stage;if(s>=5)return dialog('tramp',['Encontraste o tesouro do velho capitão. Eu sabia que eras tu.']);if(M)return dialog('tramp',['Estás com pressa. Volta depois.']);
  dialog('tramp',s===0?['Psst. Tenho aqui um pedaço de mapa do tesouro do Capitão Ferrolho.','Dou-to por uma sandes e $100. Os outros pedaços... encontra-os.']:['Ainda à procura? O pedaço '+(s+1)+' diz:','"'+TREASURE_HINT[s]+'"'],[{t:s===0?'Comprar o mapa · $100':'Continuar a procurar',dis:s===0&&P.money<100,fn:()=>{if(s===0)P.money-=100;startM(tTesouro())}},{t:'Agora não'}],null,'Zé das Latas')}
function tTesouro(){const m={title:'CAÇA AO TESOURO',text:'',reward:0,time:null,dig:0,
  pts(){const q=TREASURE[treasure.stage];return hyp(me().x-q.x,me().y-q.y)<700?[q]:[]},
  sub(){return (treasure.stage<4?'Pedaço '+(treasure.stage+1)+'/4':'O tesouro')+' · '+TREASURE_HINT[treasure.stage]},
  update(dt){const q=TREASURE[treasure.stage];this.text=treasure.stage<4?'Segue a pista do mapa (o alvo aparece quando estiveres perto)':'Cava no X!';
    if(treasure.stage<4){if(near(q,36)){treasure.stage++;msg('PEDAÇO DE MAPA '+treasure.stage+'/4',1.8,'#ffd66a');tone(900,.1,.1,'triangle');autoSave()}return}
    if(!P.car&&near(q,30)){this.dig+=dt;if(Math.random()<.4)part(P.x,P.y,R(-60,60),R(-60,60),.4,3,'#7a5a3a','spark');if(this.dig>3){treasure.stage=5;this.reward=8000;P.ammo[7]+=4;return 'win'}}else this.dig=0}};return m}

// ---------- 28. eleições ----------
const CAND={clara:'Dra. Clara Lei (mais polícia)',rui:'Sr. Rui Folga (menos polícia)'};
function openRally(){if(election)return dialog('rally',['As eleições acabaram. Ganhou '+CAND[election]+'.',election==='clara'?'Há mais polícia na rua e os subornos ficaram caros.':'A polícia anda mais relaxada, e nota-se.']);if(M)return dialog('rally',['Acaba primeiro o que estás a fazer.']);
  dialog('rally',['Eleições municipais! O comício da Dra. Clara Lei é hoje.','Ela promete mais polícia. O Sr. Rui Folga, o rival, promete "deixar a cidade respirar".','Quem ganhar muda as leis da cidade.'],[{t:'Proteger o comício da Dra. Clara Lei',fn:()=>startM(tComicio(true))},{t:'Sabotar o comício (ajudar o Sr. Rui Folga)',fn:()=>startM(tComicio(false))},{t:'Não me meto em política'}],null,'Comício')}
function tComicio(protect){const c=walkNear(rallySite.x,rallySite.y+T*1.2);
  const m={title:protect?'PROTEGER O COMÍCIO':'SABOTAR O COMÍCIO',text:protect?'Protege a candidata dos desordeiros (3 vagas)':'Destrói as 3 colunas de som',reward:3000,time:protect?null:120,wave:0,waveT:3,foes:[],cand:null,spk:[],
    pts(){return protect?[this.cand].filter(Boolean):this.spk.filter(s=>s.hp>0)},sub(){return protect?'Vaga '+this.wave+'/3 · candidata '+(this.cand?Math.round(this.cand.hp/1.5):0)+'%':'Colunas: '+this.spk.filter(s=>s.hp<=0).length+'/3'},
    update(dt){if(protect){const cd=this.cand;if(!cd||cd.dead)return 'fail:A candidata foi atingida';
        if(this.foes.every(f=>f.dead||f.stun>0)){this.waveT-=dt;if(this.waveT<=0){if(this.wave>=3)return 'win';this.wave++;this.waveT=4;this.foes=[];for(let i=0;i<4+this.wave;i++){const a=R(0,TAU),p=placePed(cd.x+Math.cos(a)*R(260,360),cd.y+Math.sin(a)*R(260,360),'robber');p.foe=cd;p.weapon=Math.random()<.5?'pistol':null;p.color='#6a6a6a';if(!p.weapon){p.melee=true;p.msp=130}track(p);this.foes.push(p)}msg('VAGA '+this.wave,1.4,'#ff6a4a')}}
        for(const f of this.foes)if(!f.dead&&f.melee&&!f.hostile){const d=hyp(cd.x-f.x,cd.y-f.y);if(d<18){cd.hp-=10*dt}else{const a=Math.atan2(cd.y-f.y,cd.x-f.x);f.a=a;f.x+=Math.cos(a)*120*dt;f.y+=Math.sin(a)*120*dt;f.walk+=dt*15}}}
      else{for(const s of this.spk){if(s.hp<=0)continue;s.hp-=bulletsNear(s.x,s.y,16)*25;for(const e of fires)if(hyp(e.x-s.x,e.y-s.y)<e.r)s.hp-=60*dt;for(const c of cars)if(Math.abs(c.fs)>110&&hyp(c.x-s.x,c.y-s.y)<26)s.hp=0;
          if(s.hp<=0){sparks(s.x,s.y,10);noise(.3,.4,2000);addHeat(60)}}if(this.spk.every(s=>s.hp<=0))return 'win'}},
    draw(){for(const s of this.spk){if(s.hp<=0){ctx.fillStyle='#333';ctx.fillRect(s.x-8,s.y-8,16,16);continue}ctx.fillStyle='#1b1b1b';rr(s.x-9,s.y-12,18,24,3);ctx.fill();ctx.fillStyle='#555';ctx.beginPath();ctx.arc(s.x,s.y-4,5,0,TAU);ctx.arc(s.x,s.y+6,3,0,TAU);ctx.fill()}
      ctx.fillStyle='#c9a227';ctx.fillRect(c.x-40,c.y-60,80,14);ctx.fillStyle='#1b1b1b';ctx.font='bold 10px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('VOTA CLARA LEI',c.x,c.y-53)},
    after(){election=protect?'clara':'rui';logEvent((protect?'Dra. Clara Lei':'Sr. Rui Folga')+' vence as eleições municipais');note('Novas leis: '+(protect?'mais polícia e subornos arriscados':'menos polícia na rua'),'#ffd66a')}};
  later(m,()=>{m.cand=track(placePed(c.x,c.y,'civ'));m.cand.hp=150;m.cand.stun=9999;m.cand.color='#c9a227';for(let i=0;i<8;i++){const p=placePed(c.x+R(-90,90),c.y+R(30,90),'civ');p.stun=60;p.color=pick(['#c9a227','#f2f2f2'])}
    if(!protect)for(let i=0;i<3;i++){const a=i*TAU/3;const w=walkNear(c.x+Math.cos(a)*90,c.y+Math.sin(a)*90);m.spk.push({x:w.x,y:w.y,hp:60})}});
  return m}

// ---------- 24. reboque nocturno / 21. corrida do lixo ----------
function openDepot(){if(M)return dialog('depot',['Estás ocupado.']);const night=isNight();
  dialog('depot',['Depósito Municipal. Temos sempre trabalho para quem não tem nojo.',night?'Esta noite há carros mal estacionados a rebocar: $300 cada.':'Os reboques só saem à noite. De dia temos a corrida anual dos camiões do lixo!'],
    [{t:'Reboque nocturno',dis:!night,fn:()=>startM(tReboqueNoite())},{t:'Corrida de camiões do lixo',fn:()=>{giveCar('lixo',depotSite.x,depotSite.y-T*.9,0).keep=true;const m=tCorrida({title:'CORRIDA DO LIXO',reward:2500,rtype:'lixo',need:'lixo'});m.text='Entra no camião do lixo e vai à partida';startM(m)}},{t:'Sair'}],null,'Depósito Municipal')}
function tReboqueNoite(){const tr=giveCar('reboque',depotSite.x,depotSite.y-T*.9,0);tr.keep=true;const list=[];
  for(let i=0;i<4;i++){const p=randWalk(500,1300,depotSite);if(!p)continue;const c=makeCar(pick(['sedan','compacto','van','esportivo']),p.x,p.y,pick([0,Math.PI/2,Math.PI,-Math.PI/2]));c.keep=true;cars.push(c);list.push(c)}
  const m={title:'REBOQUE NOCTURNO',text:'Reboca os carros mal estacionados para o depósito',reward:500,time:300,towJob:list,towed:0,
    pts(){const c=P.car;if(c&&c.tow)return [depotSite];return this.towJob.filter(c=>!c.gone&&!c.dead)},sub(){return 'Rebocados: '+this.towed+'/'+this.towJob.length+' · prende-os com clique/J'},
    update(){if(this.towed>=this.towJob.length)return 'win';if(this.towJob.every(c=>c.gone||c.dead)&&this.towed<2)return 'fail:Destruíste os carros'},timeout(){return this.towed>=2?'win':'fail:O tempo acabou'}};
  m.ents=list.concat([tr]).map(track);return m}

// ---------- 13. Inês ----------
const ines={stage:0,told:false};
function openCafe(){const s=ines.stage;if(M)return dialog('ines',['Estás com ar de quem tem pressa. Volta depois.']);
  if(s>=4)return dialog('ines',ines.betrayed?['O café está fechado. Há um papel na porta: "Trespassa-se".']:['Olá, tu. Já sabes que aqui tens sempre um café por minha conta.'],null,()=>{if(!ines.betrayed){P.hp=Math.min(P.maxhp,P.hp+20)}});
  const L=[['Olá. Nunca te vi por cá. Sou a Inês.','Fecho às oito. Se quiseres, podíamos jantar... desde que me leves sem me fazer enjoar.'],['Gostei do jantar.','Há um miradouro no Bairro Alto. Leva-me lá ao pôr do sol?'],['Tenho uma coisa para te dizer.','Encontramo-nos esta noite ao pé do rio? Vem sozinho.']][s];
  dialog('ines',L,[{t:['Combinado, vamos jantar','Vamos ao miradouro','Lá estarei'][s],fn:()=>startM(tEncontro(s))},{t:'Hoje não posso'}],null,'Café Lua')}
function tEncontro(s){const her=placePed(cafeSite.x+20,cafeSite.y+16,'civ');her.color='#7a2a3a';her.hair='#3a1a10';her.skin='#f1c9a5';her.hp=120;her.keep=true;
  const dest=s===0?randWalk(900,1500,cafeSite):s===1?walkNear(62*T,3.5*T):walkNear((CITYN-.6)*T,R(46,56)*T);
  const m={title:['O JANTAR','O MIRADOURO','O ENCONTRO'][s],text:'Vai buscar a Inês de carro',reward:s===2?0:300,time:s===0?180:s===1?240:null,stage:0,her:track(her),hp0:0,ambush:[],
    pts(){return this.stage===0?[her]:[dest]},sub(){return this.stage===1&&s<2?'Conduz com cuidado: enjoo '+Math.round(this.sick)+'%':''},sick:0,
    update(dt){if(her.dead&&this.stage<10)return 'fail:A Inês ficou ferida';escortPed(her);
      if(this.stage===0){if(her.boarded){this.stage=1;this.text=s===2?'Vai ao ponto de encontro junto ao rio':'Leva-a ao destino';this.hp0=P.car.hp}return}
      if(P.car&&s<2){const lost=this.hp0-P.car.hp;if(lost>0){this.sick+=lost*1.2;this.hp0=P.car.hp}const lat=Math.abs(-P.car.vx*Math.sin(P.car.a)+P.car.vy*Math.cos(P.car.a));if(lat>160)this.sick+=dt*8;if(this.sick>=100)return 'fail:A Inês enjoou e pediu para sair'}
      if(this.stage===1&&near(dest,P.car?70:40)){
        if(s===0){ines.stage=1;return 'win'}
        if(s===1){this.stage=9;her.boarded=false;her.follow=false;dialog('ines',['Que vista... Às vezes pergunto-me o que fazes na vida.','Confias em mim?'],[{t:'Contar-lhe tudo (o esconderijo, os trabalhos)',fn:()=>{ines.told=true;ines.stage=2;winMission()}},{t:'Mudar de assunto',fn:()=>{ines.told=false;ines.stage=2;winMission()}}],null,'Miradouro');return}
        if(s===2){this.stage=9;her.boarded=false;her.follow=false;her.x=dest.x+20;her.y=dest.y;
          if(ines.told){dialog('ines',['Desculpa. O Vasco Agulha pagou-me para te vigiar.','Eles estão aqui.'],null,()=>{if(M!==this)return;ines.betrayed=true;her.dead=true;this.text='Sobrevive à emboscada';const g=guardsAt(dest.x,dest.y,5,'guard',-1,true);for(const q of g){q.x=dest.x+R(-220,220);q.y=dest.y+R(-220,220);const [px,py]=resolveCircle(q.x,q.y,7);q.x+=px;q.y+=py;track(q);this.ambush.push(q)}this.stage=10;msg('TRAIÇÃO!',2,'#ff4b3a')},'A Inês')}
          else dialog('ines',['Pagaram-me para te vigiar. Mas tu nunca me contaste nada... e eu nunca lhes contei nada a eles.','Toma. Era o dinheiro deles. Começa de novo, se quiseres. Comigo.'],null,()=>{ines.stage=4;this.reward=5000;P.armor=100;if(M===this)winMission()},'A Inês');return}}
      if(this.stage===10&&this.ambush.every(q=>q.dead)){ines.stage=4;this.reward=1500;return 'win'}},
    onEnd(){if(her&&!her.dead&&!her.boarded)her.dead=true;if(her&&her.boarded){her.boarded=false;her.dead=true}}};return m}

// ---------- 11. a mãe ----------
let momJobs=0,momFed=-1;
function openMom(){if(M)return dialog('mom',['Filho, estás sempre a correr. Vem cá quando puderes.']);const d=gameDay();
  const ch=[{t:'Ir às compras (cuidado com os ovos!)',fn:()=>startM(tCompras())},{t:'Levar a mãe ao médico',fn:()=>startM(tMedico())}];
  if(momFed!==d)ch.unshift({t:'Comer a sopa da mãe',fn:()=>{momFed=d;P.hp=P.maxhp;note('Sopa de pedra. Saúde cheia.','#7ee36a')}});ch.push({t:'Sair'});
  dialog('mom',['Estás mais magro. Andas a comer bem?',momJobs?'Obrigada pela ajuda, filho. Já fizeste '+momJobs+' favor'+(momJobs>1?'es':'')+' à tua mãe.':'Preciso de uns favores, se não for pedir muito.'],ch,null,'Casa da mãe')}
function tCompras(){const shop=props.find(p=>p.name==='Mercearia Avenida')||props[6];
  return {title:'AS COMPRAS DA MÃE',text:'Vai de carro à Mercearia Avenida',reward:300,time:220,stage:0,eggs:100,hp0:0,
    pts(){return [this.stage===0?shop:momSite]},sub(){return this.stage===1?'Ovos inteiros: '+Math.round(this.eggs)+'%':''},
    update(dt){if(this.stage===0){if(myCar()&&near(shop,70)&&Math.abs(P.car.fs)<60){this.stage=1;this.hp0=P.car.hp;this.text='Leva as compras à mãe sem partir os ovos';note('Uma dúzia de ovos no banco de trás...','#ffd66a')}return}
      if(P.car){const l=this.hp0-P.car.hp;if(l>0){this.eggs-=l*2.5;this.hp0=P.car.hp}if(P.car.air>0)this.eggs-=dt*40}if(this.eggs<=0)return 'fail:Partiste os ovos todos';
      if(near(momSite,70)){this.reward=Math.round(100+this.eggs*3);return 'win'}},after(){momJobs++;note('A mãe fez-te um bolo. Saúde cheia.','#7ee36a');P.hp=P.maxhp}}}
function tMedico(){const mom=placePed(momSite.x+18,momSite.y+10,'civ');mom.color='#6a3a5a';mom.hair='#bdbdbd';mom.hp=200;mom.keep=true;
  return {title:'A CONSULTA',text:'Leva a mãe ao hospital (ela entra quando parares perto)',reward:500,time:150,her:track(mom),done:false,
    pts(){return [mom.boarded?HOSP:mom]},sub(){return P.car&&mom.boarded&&Math.abs(P.car.fs)>380?'Mais devagar, filho!':''},
    update(dt){if(mom.dead)return 'fail:A tua mãe ficou ferida';escortPed(mom);if(mom.boarded&&P.car&&Math.abs(P.car.fs)>380)this.reward=Math.max(200,this.reward-dt*40);if(mom.boarded&&near(HOSP,80)){mom.boarded=false;mom.dead=true;return 'win'}},
    onEnd(){if(!mom.dead)mom.dead=true},after(){momJobs++;note('"Ainda bem que tenho um filho como tu."','#ffd66a')}}}

// ---------- 15. escola de condução e 46. desafios ----------
const medals={slalom:0,park:0,stop:0};const MEDAL=['—','bronze','prata','ouro'];
function schoolCar(){let c=cars.find(c=>c.school&&!c.dead&&hyp(c.x-schoolSite.x,c.y-schoolSite.y)<500);if(!c){c=giveCar('compacto',92*T,52.5*T,Math.PI/2,'#2a6aa8');c.school=true;c.keep=true}return c}
function openSchool(){if(M)return dialog('master',['Uma coisa de cada vez.']);const k=talentPrice(),lp=Math.round(500*k);
  const L=[['drift','Lição: derrapagem controlada'],['jturn','Lição: pião em marcha-atrás (J-turn)'],['abs','Lição: travagem a fundo (ABS)']];
  const ch=L.filter(([s])=>!skills[s]).map(([s,n])=>({t:n+' · '+fmt(lp),dis:P.money<lp,fn:()=>{P.money-=lp;startM(tLicao(s))}}));
  ch.push({t:'Desafio: slalom ('+MEDAL[medals.slalom]+')',fn:()=>startM(tDesafio('slalom'))},{t:'Desafio: estacionar ('+MEDAL[medals.park]+')',fn:()=>startM(tDesafio('park'))},{t:'Desafio: parar na linha ('+MEDAL[medals.stop]+')',fn:()=>startM(tDesafio('stop'))});
  if(ending==='C'&&!epiDone.C)ch.unshift({t:'Epílogo: a nova vida',fn:()=>startM(tEpilogo('C'))});ch.push({t:'Sair'});
  dialog('master',['Escola de Condução Fausto. Quarenta anos sem um arranhão.','Aprendido: '+['drift','jturn','abs'].filter(s=>skills[s]).length+'/3 técnicas. Medalhas: slalom '+MEDAL[medals.slalom]+', estacionar '+MEDAL[medals.park]+', linha '+MEDAL[medals.stop]+'.'],ch,null,'Escola de condução')}
function tLicao(s){const car=schoolCar();
  const info={drift:['DERRAPAGEM CONTROLADA','Derrapa durante 6 segundos na pista (travão de mão + curva)'],jturn:['J-TURN','Acelera em marcha-atrás e vira a direcção para rodar 180°'],abs:['TRAVAGEM A FUNDO','Passa os 300 e pára dentro do círculo']}[s];
  const zone={x:94.5*T,y:62*T};
  return {title:info[0],text:info[1],reward:0,time:60,acc:0,phase:0,t0:0,a0:0,fast:false,ents:[track(car)],
    pts(){return P.car===car?(s==='abs'?[zone]:[]):[car]},sub(){return s==='drift'?'Derrapagem: '+this.acc.toFixed(1)+'/6 s':s==='abs'?(this.fast?'Agora trava!':'Ganha velocidade'):''},
    update(dt){if(P.car!==car)return;const c=car,lat=Math.abs(-c.vx*Math.sin(c.a)+c.vy*Math.cos(c.a));
      if(s==='drift'){if(lat>140)this.acc+=dt;if(this.acc>=6)return 'win'}
      if(s==='jturn'){if(this.phase===0&&c.fs<-110){this.phase=1;this.t0=now;this.a0=c.a}if(this.phase===1){if(Math.abs(angDiff(this.a0,c.a))>2.6)return 'win';if(now-this.t0>3)this.phase=0}}
      if(s==='abs'){if(Math.abs(c.fs)>300)this.fast=true;if(this.fast&&Math.abs(c.fs)<5){if(hyp(c.x-zone.x,c.y-zone.y)<70)return 'win';this.fast=false;note('Fora do círculo. Outra vez!','#ff9a7a')}}},
    after(){skills[s]=true;msg('TÉCNICA APRENDIDA',2,'#7fd3ff');note({drift:'Com o travão de mão agarras mais na derrapagem',jturn:'Em marcha-atrás o carro agora roda mais depressa',abs:'O travão de mão trava muito mais'}[s],'#7fd3ff')}}}
function tDesafio(k){const car=schoolCar();const x=94.5*T;
  if(k==='slalom'){const gates=[];for(let i=0;i<7;i++)gates.push({x:x+(i%2?1:-1)*44,y:(70-i*2.2)*T,cone:{x:x+(i%2?-1:1)*8,y:(70-i*2.2)*T}});
    return {title:'SLALOM',text:'Passa por cada porta do lado marcado',reward:0,time:60,gi:0,pen:0,t:0,started:false,ents:[track(car)],
      pts(){return P.car===car?[gates[this.gi]]:[car]},sub(){return 'Porta '+this.gi+'/7 · '+(this.t+this.pen).toFixed(1)+' s'+(this.pen?' (+'+this.pen+' penalização)':'')},
      update(dt){if(P.car!==car)return;if(this.gi>0)this.t+=dt;const g=gates[this.gi];if(near(g,40)){this.gi++;tone(1000,.06,.1,'triangle');if(this.gi>=7)return this.finish()}
        for(const q of gates)if(!q.hit&&hyp(car.x-q.cone.x,car.y-q.cone.y)<16){q.hit=true;this.pen+=2;noise(.1,.2,2000)}},
      finish(){const tt=this.t+this.pen,md=tt<14?3:tt<19?2:tt<26?1:0;return endChallenge('slalom',md,tt.toFixed(1)+' s')},
      draw(){for(const q of gates){ctx.fillStyle=q.hit?'#7a3a1a':'#ff7a1a';ctx.beginPath();ctx.moveTo(q.cone.x,q.cone.y-8);ctx.lineTo(q.cone.x+6,q.cone.y+6);ctx.lineTo(q.cone.x-6,q.cone.y+6);ctx.fill()}}}}
  if(k==='park'){const box={x:93.6*T,y:72*T};
    return {title:'ESTACIONAR',text:'Estaciona no lugar marcado, de frente para norte',reward:0,time:40,t:0,ents:[track(car)],pts(){return P.car===car?[box]:[car]},sub(){return this.t.toFixed(1)+' s'},
      update(dt){if(P.car!==car)return;this.t+=dt;if(hyp(car.x-box.x,car.y-box.y)<18&&Math.abs(car.fs)<4&&Math.abs(angDiff(car.a,-Math.PI/2))<.22){const md=this.t<12?3:this.t<18?2:1;return endChallenge('park',md,this.t.toFixed(1)+' s')}},
      draw(){ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.strokeRect(box.x-14,box.y-26,28,52);ctx.fillStyle='#fff';ctx.font='bold 14px Inter,sans-serif';ctx.textAlign='center';ctx.fillText('P',box.x,box.y)}}}
  const line=58*T;
  return {title:'PARAR NA LINHA',text:'Acelera para norte e pára com o nariz em cima da linha',reward:0,time:40,fast:false,ents:[track(car)],pts(){return P.car===car?[{x,y:line}]:[car]},sub(){return this.fast?'Trava!':'Passa os 300'},
    update(){if(P.car!==car)return;if(Math.abs(car.fs)>300)this.fast=true;if(this.fast&&Math.abs(car.fs)<3){const nose=car.y+Math.sin(car.a)*car.l/2,d=Math.abs(nose-line),md=d<12?3:d<35?2:d<80?1:0;this.fast=false;if(md)return endChallenge('stop',md,Math.round(d/T*800)/100+' m');note('Ficaste a '+Math.round(d/T*8)+' m. Tenta outra vez!','#ff9a7a')}},
    draw(){ctx.fillStyle='#fff';ctx.fillRect(92.6*T,line-2,3*T,4)}}}
function endChallenge(k,md,score){if(md<=0){note('Sem medalha ('+score+')','#ff9a7a');return 'fail:Sem medalha. Tenta outra vez'}const best=medals[k]<md;if(best)medals[k]=md;M.reward=md*300;msg('MEDALHA DE '+MEDAL[md].toUpperCase(),2.2,['','#c9874a','#d9d9d9','#ffd23a'][md]);note(score+(best?' · novo melhor resultado':''),'#ffd66a');return 'win'}

// ---------- 41/22. comboios ----------
function openStation(s){if(M)return dialog('rail',['Estás ocupado.']);const nx=train?'O comboio está a circular agora mesmo.':'Próximo comboio dentro de '+Math.max(1,Math.ceil(trainT))+' s.';
  dialog('rail',[s.name+'. '+nx,'Podes saltar para o comboio quando ele passar (E) e conduzi-lo. Precisamos de maquinistas!'],[{t:'Trabalho de maquinista (3 estações)',fn:()=>startM(tMaquinista())},{t:'Emergência: comboio desgovernado',fn:()=>startM(tDesgovernado())},{t:'Sair'}],null,'Estação')}
function tMaquinista(){if(!train)trainT=Math.min(trainT,4);const order=STATIONS3.slice();
  return {title:'MAQUINISTA',text:'Entra no comboio e pára nas 3 estações',reward:1500,time:260,i:0,
    pts(){return P.onTrain?[order[this.i]]:(train?[{x:train.x,y:TRAIN_Y}]:[order[0]])},sub(){return P.onTrain?'Estação '+(this.i+1)+'/3 · W acelera, S trava (parado com S inverte a marcha)':'Espera pelo comboio e salta para ele'},
    update(){if(P.onTrain&&train&&train.sp<15&&Math.abs(order[this.i].x-train.x)<100){this.i++;tone(880,.1,.1,'triangle');if(this.i>=3)return 'win';note('Próxima: '+order[this.i].name,'#cfe08a')}}}}
function tDesgovernado(){train=null;trainT=99;const m={title:'COMBOIO DESGOVERNADO',text:'Salta para o comboio e trava-o (S) antes da estação terminal',reward:4000,time:null,runaway:true,started:false,
  pts(){return train?[{x:train.x,y:TRAIN_Y},leverSite]:[]},sub(){return train?'Velocidade '+Math.round(train.sp/3.3)+' km/h · ou muda a agulha para o desvio (no fim da linha)':''},
  update(dt){if(!this.started){this.started=true;train={dir:-1,x:CITYW+200,sp:340,cashHp:220,robbed:false};note('Ouve-se uma buzina sem fim a leste...','#ff9a7a')}
    if(!train)return 'fail:O comboio desapareceu';
    if(!P.onTrain)train.sp=Math.max(train.sp,340);
    if(train.sp<=0.5&&P.onTrain){train.sp=0;return 'win'}
    if(train.x<5*T&&agulha==='desvio'){train.sp=0;msg('DESVIADO!',1.6,'#7ee36a');return 'win'}
    if(train.x<2*T){explosion(2*T,TRAIN_Y,140,false,null);if(P.onTrain){P.onTrain=false;P.y=TRAIN_Y+T*1.5;hurtPlayer(60)}train=null;trainT=40;return 'fail:O comboio estampou-se na estação terminal'}},
  onEnd(){if(train){train.ctrl=false;if(train.sp<300)train.sp=330}P.onTrain=false}};return m}

// ---------- 34. assalto à esquadra ----------
function openJailbreak(){dialog('buddy',['(Bilhete passado pelas grades) Tira-me daqui, chefe. A cela fica nas traseiras.'],[{t:'Assaltar a esquadra',fn:()=>startM(tEsquadra())},{t:'Ainda não'}],null,'Tó Martelo')}
function tEsquadra(){const b=buildings.find(b=>b.special==='police'),cell={x:b.x+b.w/2,y:b.y+b.h+T*.5};
  const m={title:'ASSALTO À ESQUADRA',text:'Chega à cela nas traseiras da esquadra',reward:0,time:null,stage:0,tó:null,
    pts(){return [this.stage===0?cell:homeSite]},sub(){return this.stage===1?'Leva o Tó para o esconderijo':''},
    update(){if(this.stage===0){if(near(cell,34)&&!P.car){this.stage=1;this.text='Foge com o Tó até ao esconderijo';const p=makePed(cell.x+16,cell.y,'buddy');p.keep=true;peds.push(p);buddy=p;this.tó=p;addHeat(Math.max(0,620-heat));msg('TÓ LIBERTADO!',1.8,'#7ee36a')}return}
      if(!this.tó||this.tó.dead)return 'fail:O Tó caiu';if(near(homeSite,60))return 'win'},
    after(){buddyJailed=false;note('"Fico a dever-te uma, chefe."','#ffd66a')}};
  later(m,()=>{for(let i=0;i<6;i++){const p=placePed(b.x+R(0,b.w),b.y+b.h+R(20,60),'cop');p.color='#21407f';track(p)}});return m}

// ---------- 17. golpe ao casino flutuante ----------
const casinoSite=site('casino',0,0,0,0);casinoSite.x=(CITYN+1.55)*T;casinoSite.y=72.5*T;
let casinoDone=false;
function openCasino(){if(casinoDone)return dialog('shipc',['O casino está fechado "para obras" desde aquela noite.']);if(M)return dialog('shipc',['Ocupado.']);
  if(P.disguise!=='smoking')return dialog('shipc',['Lamento, cavalheiro. Só entra quem vier de smoking.','(Há smokings na Loja de Roupa da Dona Celeste.)'],null,null,'Porteiro');
  dialog('shipc',['Bem-vindo ao Maré Alta. Boa sorte nas mesas.','(O cofre fica no porão. Uma lancha está atracada a estibordo.)'],[{t:'Planear o golpe agora',fn:()=>casinoStep(0,0)},{t:'Só vim jogar'}],null,'Casino flutuante')}
function casinoStep(i,alarm){const S=[['O segurança do corredor olha para ti.',[['Pedir-lhe lume e puxar conversa',0],['Passar de cabeça baixa',1],['Fingir que estás bêbado',0]]],
  ['A porta do porão tem um teclado. Viste o gerente marcar "ano do naufrágio".',[['1987 (está na placa do bar)',0],['1999',1],['Rebentar a fechadura',2]]],
  ['O cofre está aberto. O que levas?',[['Só as notas (rápido)',0],['Notas e fichas (mais pesado)',1]]]];
  if(i>=S.length){startM(tFugaCasino(alarm));return}
  const [txt,opts]=S[i];dialog('shipc',[txt],opts.map(([t,a])=>({t,fn:()=>{const al=alarm+a;if(al>=2&&i<2){note('Alguém desconfiou...','#ff9a7a')}setTimeout(()=>casinoStep(i+1,al+(i===2&&a?-0.5:0)),40)}})),null,'O golpe')}
function tFugaCasino(alarm){const b=makeCar('lancha',ship.x-ship.w/2-30,ship.y,Math.PI/2,'#f4f4f4');b.keep=true;cars.push(b);P.x=ship.x-ship.w/2-26;P.y=ship.y+30;
  if(P.car){P.car.driver=null}P.car=b;b.driver='player';const goal=docks[0];if(alarm>=2)addHeat(Math.max(0,640-heat));else addHeat(Math.max(0,320-heat));
  return {title:'FUGA DO CASINO',text:'Foge de lancha até ao cais norte',reward:alarm>=2?9000:15000,time:150,pts(){return [goal]},sub(){return alarm>=2?'Deram o alarme!':'Saíste sem alarme'},
    update(){if(b.dead)return 'fail:A lancha afundou';if(near(goal,90))return 'win'},after(){casinoDone=true;logEvent('Assalto ao casino flutuante Maré Alta')}}}

// ---------- 18. fuga de helicóptero / 20. estrela pop / 23. quadros / 26. barcos / 27. carrinha ----------
function roofSpot(b){for(let k=0;k<200;k++){const side=k%4,u=((k*37)%100)/100;const x=side===0?b.x+b.w*u:side===1?b.x+b.w+T*.5:side===2?b.x+b.w*u:b.x-T*.5,y=side===0?b.y-T*.5:side===1?b.y+b.h*u:side===2?b.y+b.h+T*.5:b.y+b.h*u;
  if(tileAt(x,y)===WALK)return {x,y,dx:side===1?-1:side===3?1:0,dy:side===0?1:side===2?-1:0}}return null}
function tHelifuga(o){const tall=buildings.filter(b=>b.heli||b.style==='glass').sort((a,b)=>hyp(a.x-P.x,a.y-P.y)-hyp(b.x-P.x,b.y-P.y));let b=null,spot=null;for(const q of tall){if(hyp(q.x-P.x,q.y-P.y)<600)continue;const s=roofSpot(q);if(s){b=q;spot=s;break}}if(!b)return tEntrega(o);
  const shop=randWalk(500,900,b);
  return {title:o.title||'TRABALHO',text:'Assalta a joalharia (fica parado 3 s no ponto)',reward:o.reward||5000,time:null,stage:0,grab:0,wait:22,roofB:null,roofClimb:null,
    pts(){return [this.stage===0?shop:this.stage===1?spot:{x:b.x+b.w/2,y:b.y+b.h/2}]},sub(){return this.stage===2?'Helicóptero a chegar: '+Math.ceil(this.wait)+' s':this.stage===1?'Sobe ao telhado do prédio marcado':''},
    update(dt){if(this.stage===0){if(!P.car&&near(shop,30)){this.grab+=dt;if(this.grab>3){this.stage=1;this.roofB=b;this.roofClimb=spot;this.text='Foge pelo telhado: o helicóptero vem buscar-te';addHeat(Math.max(0,620-heat));msg('JÓIAS!',1.4,'#ffd66a')}}else this.grab=0;return}
      if(this.stage===1&&P.roof===b){this.stage=2;this.text='Aguenta no telhado até o helicóptero chegar'}
      if(this.stage===2){if(P.roof!==b){this.stage=1;this.text='Volta ao telhado!';return}this.wait-=dt;if(this.wait<=0){P.roof=null;P.x=PLANE_SPOT.x-T*1.5;P.y=PLANE_SPOT.y;heat=0;lastSeen=now-30;msg('RESGATADO!',1.6,'#7fd3ff');return 'win'}}},
    draw(){if(this.stage===2&&this.wait<8){const k=this.wait/8,p=roofPt(b,b.x+b.w/2+k*700,b.y+b.h/2-k*400);ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='#1f2f5a';rr(-22,-8,44,16,6);ctx.fill();ctx.strokeStyle='rgba(30,30,30,.7)';ctx.lineWidth=3;ctx.rotate(now*25);ctx.beginPath();ctx.moveTo(-34,0);ctx.lineTo(34,0);ctx.moveTo(0,-34);ctx.lineTo(0,34);ctx.stroke();ctx.restore()}}}}
function tEstrela(o){const p0=randWalk(500,900),venue=walkNear(STAD.x-T*3.6,STAD.y);
  const m={title:o.title||'TRABALHO',text:'Vai buscar a estrela pop Kiki Néon',reward:o.reward||3500,time:240,stage:0,star:null,stress:0,mob:[],
    pts(){return [this.stage===0?this.star:venue].filter(Boolean)},sub(){return 'Stress da Kiki: '+Math.round(this.stress)+'% · afasta fãs e paparazzi (murros servem)'},
    update(dt){const s=this.star;if(!s||s.dead)return 'fail:A Kiki Néon ficou ferida';escortPed(s);if(this.stage===0&&hyp(me().x-s.x,me().y-s.y)<60){this.stage=1;this.text='Leva a Kiki ao Estádio para o concerto'}
      if(this.stage===0)return;
      if(this.mob.filter(q=>!q.dead).length<(s.boarded?3:6)&&Math.random()<dt*1.2){const a=R(0,TAU),q=placePed(s.x+Math.cos(a)*280,s.y+Math.sin(a)*280,'civ');q.pap=Math.random()<.45;q.color=q.pap?'#2d2d2d':'#ff4bd0';q.keep=true;this.mob.push(track(q))}
      for(const q of this.mob){if(q.dead||q.state==='flee'||q.stun>0)continue;const d=hyp(s.x-q.x,s.y-q.y);if(d>24){const a=Math.atan2(s.y-q.y,s.x-q.x);q.a=a;q.x+=Math.cos(a)*(s.boarded?160:115)*dt;q.y+=Math.sin(a)*(s.boarded?160:115)*dt;q.walk+=dt*14}else{this.stress+=dt*(q.pap?9:6);if(q.pap&&Math.random()<dt*3)part(q.x,q.y,0,0,.1,14,'rgba(255,255,255,.9)','spark')}}
      if(!s.boarded)this.stress=Math.max(0,this.stress-dt*1.5);if(this.stress>=100)return 'fail:A Kiki teve um ataque de nervos e cancelou o concerto';
      if(near(venue,P.car?80:40)&&(s.boarded||hyp(s.x-venue.x,s.y-venue.y)<60)){s.boarded=false;s.dead=true;return 'win'}},
    onEnd(){for(const q of this.mob)q.dead=true;if(this.star&&this.star.boarded)this.star.dead=true}};
  later(m,()=>{const s=placePed(p0.x,p0.y,'civ');s.color='#ff4bd0';s.hair='#ffc21a';s.hp=150;s.keep=true;m.star=track(s)});return m}
function tQuadros(o){const mu=museumSite,pts=[ring(5,6,1,4),ring(5,6,3,4),ring(5,6,2,5)];const fence=randWalk(1000,1600,mu);
  const m={title:o.title||'TRABALHO',text:'Festa no museu: rouba os 3 quadros (de smoking os guardas não desconfiam... até levares um)',reward:o.reward||6500,time:null,stage:0,got:0,carry:false,guards:[],seen:0,party:true,
    pts(){return this.stage===0?pts.filter((p,i)=>!(this.done||[])[i]):[fence]},sub(){return 'Quadros: '+this.got+'/3'+(this.seen>0?' · estão a olhar para ti!':'')+(P.disguise==='smoking'?'':' · sem smoking qualquer guarda te apanha')},
    update(dt){this.done=this.done||[];if(this.alarm){if(this.stage===1&&near(fence,P.car?60:30)){this.reward=Math.round(this.reward*.5);return 'win'}return}
      if(this.shotInParty||this.guards.some(g=>g.dead||g.hostile)){this.raise();return}
      let seen=false;const o2=me();if(this.got>0||P.disguise!=='smoking')for(const g of this.guards)if(guardSees(g,o2.x,o2.y))seen=true;this.seen=seen?this.seen+dt:Math.max(0,this.seen-dt);if(this.seen>.6){this.raise();return}
      if(this.stage===0){pts.forEach((p,i)=>{if(!this.done[i]&&near(p,26)&&!P.car){this.done[i]=true;this.got++;tone(900,.1,.1,'triangle');note('Quadro '+this.got+'/3','#ffd66a')}});if(this.got>=3){this.stage=1;this.text='Entrega os quadros ao receptador'}}
      else if(near(fence,P.car?60:30))return 'win'},
    raise(){this.alarm=true;for(const g of this.guards){g.hostile=true;g.patrol=null}addHeat(Math.max(0,320-heat));this.text=this.stage===1?'Alarme! Entrega os quadros na mesma (paga metade)':'Alarme! Foste descoberto';msg('ALARME!',1.6,'#ff4b3a');if(this.stage===0&&this.got>0){this.stage=1}else if(this.stage===0)setTimeout(()=>{if(M===this)failMission('Foste descoberto antes de levar um quadro')},50)}};
  later(m,()=>{for(let i=0;i<4;i++){const a=i*Math.PI/2,c={x:mu.x+Math.cos(a)*90,y:mu.y+80+Math.sin(a)*90};const q=[];for(let k=0;k<3;k++){const w=walkNear(c.x+Math.cos(a+k*2)*80,c.y+Math.sin(a+k*2)*80);q.push(w)}const g=placePed(q[0].x,q[0].y,'guard');g.patrol=q;g.pi=1;m.guards.push(track(g))}
    for(let i=0;i<8;i++){const p=placePed(mu.x+R(-120,120),mu.y+R(20,140),'civ');p.color=pick(['#151515','#5a1a3a','#f2f2f2']);p.stun=40}});return m}
function tBarcos(o){const cps=[docks[0],{x:84.5*T,y:20*T},{x:84.5*T,y:(BRIDGE_ROW+1)*T},{x:85*T,y:56*T},{x:84.5*T,y:70*T},{x:85*T,y:(BRIDGE_ROW+1)*T},docks[0]].map(p=>({x:p.bx||p.x,y:p.by||p.y}));const start=docks[0];
  const m={title:o.title||'TRABALHO',text:'Regata do rio: vai ao cais norte e entra num barco',reward:o.reward||3000,time:300,stage:0,cp:0,racers:[],buoys:[],
    pts(){return this.stage===0?[{x:start.x,y:start.y}]:[cps[this.cp],cps[this.cp+1]].filter(Boolean)},sub(){return this.stage===2?'Ponto '+this.cp+'/'+cps.length+' · a ponte abre para os barcos passarem':''},
    update(dt){if(this.stage===0){if(P.car&&P.car.boat&&hyp(P.car.x-start.bx,P.car.y-start.by)<220){this.stage=2;this.text='Regata! Passa por todos os pontos';msg('PARTIDA!',1.2,'#7ee36a');
        for(let i=0;i<3;i++){const b=makeCar('barco',start.bx+40+i*36,start.by+40,Math.PI/2,pick(['#f2f2f0','#d9a33a','#2f6fa8']));b.driver='script';b.cp=0;b.keep=true;b.ctrl=(c,dt2)=>{const t=cps[Math.min(c.cp,cps.length-1)];steerTo(c,t.x,t.y,.82+i*.04);if(hyp(c.x-t.x,c.y-t.y)<90)c.cp++};cars.push(b);this.racers.push(track(b))}
        for(let k=0;k<10;k++){const y=(10+k*6)*T,x=(83+((k*3)%4))*T+32;const ob={x,y,hw:9,hh:9,boat:true,nodraw:true,buoy:true};obstacles.push(ob);this.buoys.push(ob)}}return}
      bridge.want=1;
      if(P.car&&P.car.boat&&near(cps[this.cp],100)){this.cp++;tone(1000,.08,.1,'triangle');if(this.cp>=cps.length){const place=1+this.racers.filter(r=>r.cp>=cps.length).length;return place===1?'win':'fail:Ficaste em '+place+'º lugar'}}},
    draw(){for(const b of this.buoys){ctx.fillStyle='#ff5a1a';ctx.beginPath();ctx.arc(b.x,b.y,8,0,TAU);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(b.x-8,b.y-2,16,4)}},
    onEnd(){for(const b of this.buoys){const i=obstacles.indexOf(b);if(i>=0)obstacles.splice(i,1)}bridge.want=0;for(const r of this.racers){r.driver=null;r.gone=!onScreen(r.x,r.y,0)}}};return m}
function tCarrinha(o){const van=makeCar('swat',-T,TRAIN_Y,0,'#4a5a6a');van.maxhp=van.hp=420;van.label='Carrinha de valores';van.driver='script';van.keep=true;van.ctrl=(c,dt)=>{c.y=TRAIN_Y;c.a=0;c.thr=c.hp>c.maxhp*.25?1:0;c.steer=0;c.hand=c.hp<=c.maxhp*.25};
  const m={title:o.title||'TRABALHO',text:'A carrinha de valores vai pela linha do comboio até ao túnel. Pára-a antes!',reward:o.reward||7000,time:null,stage:0,ents:[],
    pts(){return [van]},sub(){return this.stage===0?'Carrinha: '+carHpPct(van)+'% (pára-a abaixo de 25%)':'Apanha o dinheiro antes que o comboio chegue!'},
    update(dt){if(van.dead||van.burning>0){return 'fail:A carrinha explodiu com o dinheiro'}if(this.stage===0){if(van.x>CITYW-T*.5)return 'fail:A carrinha entrou no túnel';if(van.hp<=van.maxhp*.25){this.stage=1;van.thr=0;train={dir:-1,x:CITYW+600,sp:300,cashHp:220,robbed:false};note('Vem aí o comboio!','#ff9a7a')}return}
      if(!P.car&&near(van,40)){addHeat(200);return 'win'}},onEnd(){van.driver=null}};
  later(m,()=>{cars.push(van);track(van)});return m}
Object.assign(JOB_INTROS,{helifuga:'Assalta a joalharia e foge pelos telhados. O helicóptero espera por ti.',estrela:'Uma estrela pop precisa de guarda-costas. Os fãs são piores que a polícia.',quadros:'Há uma festa no museu esta noite. Leva smoking e sai com três quadros.',barcos:'Regata ilegal no rio. Arranja um barco e não te esqueças da ponte.',carrinha:'Uma carrinha de valores vai pela linha do comboio. Pára-a antes do túnel.'});
Object.assign(JOB_MAKE,{helifuga:o=>tHelifuga(o),estrela:o=>tEstrela(o),quadros:o=>tQuadros(o),barcos:o=>tBarcos(o),carrinha:o=>tCarrinha(o)});

// ---------- 21. corrida com camiões (corrige tCorrida) ----------
const _tCorrida=tCorrida;tCorrida=function(o){const m=_tCorrida(o);if(!o.rtype)return m;const up=m.update;m.update=function(dt){if(this.stage===0){if(!(P.car&&P.car.type===o.need)){this.text='Entra num '+CNAME[o.need]+' e vai à partida';return}}
  const r=up.call(this,dt);if(this.racers.length&&!this.fixed){this.fixed=true;for(const c of this.racers){const n=makeCar(o.rtype,c.x,c.y,c.a,pick(CT[o.rtype].cols));Object.assign(n,{driver:'npc',role:'racer',ai:c.ai,frozen:c.frozen,cp:0,tgt:c.tgt,keep:true});n.ai.cruise=330;c.gone=true;cars.push(n);track(n);this.racers[this.racers.indexOf(c)]=n}}return r};return m};

// ---------- 10. o Sombra ----------
const sombra={met:0,wins:0,lost:0,offered:false,beaten:false};
const _spawnRival=spawnRival;spawnRival=function(m,pt){if(sombra.beaten)return;sombra.met++;_spawnRival(m,pt);if(m.rival)m.rival.sombra=true;if(sombra.met>=3&&!sombra.offered){sombra.offered=true;setTimeout(()=>note('O Sombra deixou um recado no esconderijo: quer um duelo.','#cfcfcf'),4000)}};
const _rivalCheck=rivalCheck;rivalCheck=function(m,pt){const was=m.rivalPaid;const r=_rivalCheck(m,pt);if(r)sombra.wins++;if(m.rivalPaid&&!was)sombra.lost++;return r};
function tDuelo(){const st=randWalk(300,500),goal=randWalk(2600,3600,st);
  const m={title:'DUELO COM O SOMBRA',text:'Vai de carro à linha de partida',reward:6000,time:null,stage:0,cd:0,riv:null,
    pts(){return this.stage<2?[st]:[goal]},sub(){return this.stage===2&&this.riv?'O Sombra está a '+Math.round(hyp(this.riv.x-goal.x,this.riv.y-goal.y)/T*8)+' m da meta':''},
    update(dt){if(this.stage===0){if(myCar()&&near(st,70)){this.stage=1;this.cd=3;const c=makeCar('esportivo',st.x+40,st.y+40,P.car.a,'#141416');c.driver='npc';c.role='nav';c.ai={dir:0,road:0,plan:false,cruise:300,wait:0};c.tgt=goal;c.fast=true;c.frozen=true;c.sombra=true;c.hp=c.maxhp=180;c.keep=true;c.label='O Sombra';cars.push(c);this.riv=track(c);dialog('rival',['Finalmente. Três vezes nos cruzámos.','Quem chegar primeiro fica com a cidade. O outro desaparece.'],null,null)}return}
      if(this.stage===1){this.cd-=dt;if(P.car)P.car.thr=Math.min(P.car.thr,0);if(this.cd<=0){this.stage=2;this.riv.frozen=false;this.text='Chega à meta antes do Sombra (ou destrói-lhe o carro)';msg('JÁ!',1,'#7ee36a')}return}
      const r=this.riv;if(r.dead||r.burning>0)return 'win';if(hyp(r.x-goal.x,r.y-goal.y)<80)return 'fail:O Sombra chegou primeiro';if(near(goal,80))return 'win'},
    after(){sombra.beaten=true;msg('O SOMBRA DESAPARECEU',2.4,'#cfcfcf');logEvent('Misterioso piloto "O Sombra" abandona a cidade')}};return m}

// ---------- 14. o polícia infiltrado ----------
const SUSPECTS=[['info','O Bufo','um capuz castanho','um maço de tabaco de enrolar'],['buddy','Tó Martelo','um lenço roxo','uma chave de casa com um martelo gravado'],['tuning','Toino da oficina','mãos sujas de óleo','um recibo de peças de motor'],['arms','Armeiro Baltazar','um avental de couro','um invólucro de bala de colecção']];
const mole={who:-1,solved:false};let clues=[];let jobsSinceClue=0;
function ensureMole(){if(mole.who<0)mole.who=RI(0,SUSPECTS.length-1)}
const _winMission=winMission;winMission=function(){const m=M;_winMission();if(!m||m.story!=null||m.svc||mole.solved||survival||mp.on)return;jobsSinceClue++;if(jobsSinceClue>=3&&clues.length<3){jobsSinceClue=0;ensureMole();const s=SUSPECTS[mole.who],i=clues.length;
  const txt=['Viste alguém com '+s[2]+' a entrar pelas traseiras da esquadra.','No local do trabalho ficou caído '+s[3]+'. Ninguém da gangue fuma nem usa disso.','Um relatório da PSP fotografado pela Rita Prelo descreve o informador: "'+s[2]+', conhece bem as armas e os carros da cidade".'][i];clues.push(txt);
  setTimeout(()=>dialog('anon',['Pista '+(i+1)+'/3 sobre o polícia infiltrado:',txt].concat(i===2?['Já podes acusar alguém no esconderijo.']:[]),null,null,'Pista'),900)}};
function accuseMenu(){dialog('home',['Quem é o polícia infiltrado?'].concat(clues),SUSPECTS.map(([k,n],i)=>({t:'Acusar '+n,fn:()=>{if(i===mole.who){mole.solved=true;P.money+=5000;msg('INFILTRADO DESMASCARADO',2.4,'#7ee36a');dialog(k,['Está bem, está bem! Era eu. Mas o Inspector Rocha obrigou-me.','(Fugiu da cidade a correr. Alguém deixou $5 000 na tua caixa do correio.)'],null,null)}else{mole.solved='errado';dialog(k,['Eu?! Depois de tudo o que fiz por ti?','(Acusaste a pessoa errada. O verdadeiro infiltrado desapareceu sem deixar rasto.)'],null,null)}autoSave()}})).concat([{t:'Ainda não tenho certeza'}]),null,'O infiltrado')}

// ---------- 16. epílogos ----------
function tEpilogo(k){
  if(k==='A'){const p=walkNear(93.5*T,30.5*T);return {title:'EPÍLOGO: DE PASSAGEM',text:'Voltaste à cidade só de visita. Vai ver o pôr do sol à Ilha',reward:1000,time:null,pts(){return [p]},update(){if(near(p,P.car?60:30))return 'win'},after(){epiDone.A=true;dialog('bro',['Nunca pensei que voltasses.','Fica o tempo que quiseres. Desta vez, sem dívidas.'],null,null)}}}
  if(k==='B'){const st=GANGS.map((g,i)=>g.dead?null:gangPhones[i]).filter(Boolean);const list=st.length?st:[bossSite];return {title:'EPÍLOGO: O TRIBUTO',text:'És o novo dono da cidade. Recolhe o tributo nas cabines das gangues',reward:0,time:null,left:list.slice(),pts(){return this.left},
    update(){for(const s of this.left)if(near(s,40)){this.left.splice(this.left.indexOf(s),1);P.money+=2000;floatText(s.x,s.y,'Tributo +$2 000','#ffd66a');break}if(!this.left.length)return 'win'},after(){epiDone.B=true;note('As gangues pagam a tempo. Por enquanto.','#ffd66a')}}}
  const bike=giveCar('bicicleta',schoolSite.x+30,schoolSite.y+30,0);bike.keep=true;let last=schoolSite;const drops=[];for(let i=0;i<4;i++){const q=randWalk(400,900,last);drops.push(q);last=q}
  return {title:'EPÍLOGO: A NOVA VIDA',text:'Nome novo, emprego novo: distribui o correio de bicicleta',reward:400,time:240,left:drops.slice(),pts(){return this.left},sub(){return 'Cartas: '+(4-this.left.length)+'/4'},
    update(){for(const s of this.left)if(near(s,P.car?50:30)){this.left.splice(this.left.indexOf(s),1);tone(900,.08,.08,'triangle');break}if(!this.left.length)return 'win'},after(){epiDone.C=true;note('Ninguém na cidade sabe quem és. E sabe bem.','#ffd66a')}}}

// ---------- menu do esconderijo ----------
const _homeExtras=homeExtras;homeExtras=function(ch){_homeExtras(ch);catMenu(ch);
  if(sombra.offered&&!sombra.beaten&&!M)ch.push({t:'Aceitar o duelo do Sombra',fn:()=>startM(tDuelo())});
  if(clues.length>=3&&!mole.solved)ch.push({t:'Acusar o polícia infiltrado',fn:()=>setTimeout(accuseMenu,40)});
  if(buddyJailed)ch.push({t:'O Tó está preso (vai à esquadra)',dis:true});
  if(ending&&!epiDone[ending]&&ending!=='C'&&!M)ch.push({t:'Epílogo',fn:()=>startM(tEpilogo(ending))});
  if(ending==='C'&&!epiDone.C)ch.push({t:'Epílogo: vai à escola de condução na Ilha',dis:true})};

// ---------- loja do armeiro: armadilhas ----------
const _openArms=openArms;openArms=function(){const k=talentPrice();dialog('arms',['Armas ou truques? Tens '+fmt(P.money)+'. Armadilhas: óleo '+traps.oil+', fumo '+traps.smoke+', cones '+traps.cones+' (larga com G).'],
  [{t:'Ver armas',fn:()=>setTimeout(_openArms,40)},{t:'Lata de óleo · '+fmt(Math.round(250*k)),dis:P.money<250*k,fn:()=>{P.money-=Math.round(250*k);traps.oil++;setTimeout(openArms,40)}},
   {t:'Granada de fumo · '+fmt(Math.round(300*k)),dis:P.money<300*k,fn:()=>{P.money-=Math.round(300*k);traps.smoke++;setTimeout(openArms,40)}},{t:'Cones (3) · '+fmt(Math.round(100*k)),dis:P.money<100*k,fn:()=>{P.money-=Math.round(100*k);traps.cones++;setTimeout(openArms,40)}},{t:'Sair'}])};

// ---------- 45/50. modos: zombie e arcada ----------
let zarc=null;
function startZarc(kind){zarc={kind,t:kind==='arcade'?180:0,kills:0,m0:0,over:false,waveT:5};P.debt=0;ending='A';P.ammo=freshAmmo();P.ammo[1]=200;P.ammo[2]=500;P.ammo[3]=60;P.ammo[5]=8;P.armor=100;P.w=2;P.money=0;
  if(kind==='zombie'){zmode=true;clock=22*60;heat=0;P.x=HOSP.x;P.y=HOSP.y;note('Sobrevive aos mortos-vivos o máximo de tempo possível','#9adf5a')}
  else{P.x=HOSP.x;P.y=HOSP.y+T*1.2;const c=giveCar('esportivo',P.x+40,P.y,0,'#e8262b');c.keep=true;note('3 minutos: faz o máximo de dinheiro (saltos, derrapagens, caos)','#ffd66a')}zarc.m0=P.money}
function updateZarc(dt){if(!zarc||zarc.over||P.dead||P.busted)return;
  if(zarc.kind==='zombie'){zarc.t+=dt;zmode=true;heat=0;const h=(clock%1440)/60;if(h>4&&h<20)clock=22*60;zarc.waveT-=dt;if(zarc.waveT<=0){zarc.waveT=Math.max(1.2,4-zarc.t/60);spawnZombies(3+Math.floor(zarc.t/40))}for(const p of peds)if(p.role==='zombie'){p.msp=Math.min(150,(p.msp||80)+dt*.4)}}
  else{zarc.t-=dt;if(zarc.t<=0){zarc.t=0;endZarc()}}}
function zarcScore(){return zarc.kind==='zombie'?zarc.kills:Math.max(0,P.money-zarc.m0)}
function endZarc(why){if(!zarc||zarc.over)return;zarc.over=true;const s=zarcScore(),k=zarc.kind==='zombie'?'zombie':'arcade',best=Math.max(s,records[k]||0);setRecord(k,s);
  setTimeout(()=>showModeEnd(zarc.kind==='zombie'?'Fim da Noite dos Mortos':'Fim da arcada',zarc.kind==='zombie'?(why||'Caíste')+' ao fim de '+fmtTime(zarc.t)+' com '+s+' zombies abatidos.':'Fizeste '+fmt(s)+' em 3 minutos.',zarc.kind==='zombie'?'Recorde: '+best+' zombies':'Recorde: '+fmt(best)),900)}
const _onPlayerDown2=onPlayerDown;onPlayerDown=function(kind){_onPlayerDown2(kind);if(zarc&&zarc.kind==='zombie')endZarc(kind==='dead'?'Foste devorado':'Foste preso')};
const _saveGame=saveGame;saveGame=function(){if(zarc)return;_saveGame()};
