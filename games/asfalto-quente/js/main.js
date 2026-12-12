// ===== entrada, menus, ciclo principal =====
const keys={},mouse={x:0,y:0,down:false,t:-99},touch={on:false,sx:0,sy:0,fire:false,brake:false,nitro:false};
const PREV=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Tab','ShiftLeft'];
const $=id=>document.getElementById(id);
addEventListener('keydown',e=>{
  if(state==='dialog'){if(e.code==='Escape'){const bs=[...document.querySelectorAll('#dlg:not([hidden]) button:not([disabled]),#end:not([hidden]) button')];if(bs.length)bs[bs.length-1].click()}return}
  if(PREV.includes(e.code)||(mp.on&&P2KEYS.includes(e.code)))e.preventDefault();if(e.repeat)return;
  if(mp.on&&P2KEYS.includes(e.code)&&state!=='photo'){keys2[e.code]=true;if(e.code==='Enter'||e.code==='NumpadEnter'||e.code==='Slash')p2Toggle();return}
  keys[e.code]=true;
  if(state==='menu')return;
  if(state==='replay'){if(e.code==='KeyV'||e.code==='Escape')stopReplay();return}
  if(state==='photo'){if(e.code==='KeyO'||e.code==='Escape')stopPhoto();else if(e.code==='KeyF')savePhoto();return}
  if(e.code==='KeyP'||e.code==='Escape'){togglePause();return}
  if(e.code==='KeyM'){toggleMute();return}
  if(state!=='play')return;
  if(e.code==='KeyE'||e.code==='KeyF'||e.code==='Enter')toggleCar();
  else if(e.code==='KeyT')startService();
  else if(e.code==='KeyQ'||e.code==='Tab')nextWeapon();
  else if(e.code==='KeyR')radioCycle();
  else if(e.code==='KeyH')honk();
  else if(e.code==='KeyV'){if(replay.buf.length<20)note('Ainda não há nada para repetir');else startReplay()}
  else if(e.code==='KeyO')startPhoto();
  else{const WK={Digit1:0,Digit2:1,Digit3:2,Digit4:3,Digit5:4,Digit6:5,Digit7:6,Digit8:7,Digit9:8,Digit0:9,Minus:10,Equal:11};const w=WK[e.code];if(w!=null&&P.ammo[w]>0){P.w=w;note(WEAP[w].n)}}
});
addEventListener('keyup',e=>{keys[e.code]=false;keys2[e.code]=false});
addEventListener('blur',()=>{releaseInput();for(const k in keys2)keys2[k]=false});
cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const r=cv.getBoundingClientRect();mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top;mouse.t=now});
cv.addEventListener('pointerdown',e=>{if(state==='replay'){stopReplay();return}if(e.pointerType!=='mouse'){setTouch();return}const r=cv.getBoundingClientRect();mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top;mouse.t=now;if(e.button===0&&state==='play')mouse.down=true;initAudio()});
addEventListener('pointerup',e=>{if(e.pointerType==='mouse')mouse.down=false});
cv.addEventListener('contextmenu',e=>e.preventDefault());
function setTouch(){if(!touch.on){touch.on=true;document.body.classList.add('touch')}}
if(window.matchMedia&&matchMedia('(pointer:coarse)').matches&&!matchMedia('(pointer:fine)').matches)setTouch();
const jz=$('jz'),joy=$('joy'),knob=$('knob');
let jid=null,jox=0,joy0=0;
jz.addEventListener('pointerdown',e=>{e.preventDefault();setTouch();initAudio();if(jid!==null)return;jid=e.pointerId;jz.setPointerCapture(e.pointerId);
  const r=jz.getBoundingClientRect();jox=e.clientX-r.left;joy0=e.clientY-r.top;joy.style.left=jox+'px';joy.style.top=joy0+'px';joy.style.display='block';knob.style.transform='';touch.sx=touch.sy=0});
jz.addEventListener('pointermove',e=>{if(e.pointerId!==jid)return;const r=jz.getBoundingClientRect();let dx=e.clientX-r.left-jox,dy=e.clientY-r.top-joy0;const d=hyp(dx,dy),mx=48;
  if(d>mx){dx*=mx/d;dy*=mx/d}touch.sx=dx/mx;touch.sy=dy/mx;knob.style.transform='translate('+dx+'px,'+dy+'px)'});
const jend=e=>{if(e.pointerId!==jid)return;jid=null;touch.sx=touch.sy=0;joy.style.display='none'};
jz.addEventListener('pointerup',jend);jz.addEventListener('pointercancel',jend);
function holdBtn(id,key){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();initAudio();touch[key]=true;b.setPointerCapture(e.pointerId)});const f=()=>{touch[key]=false};b.addEventListener('pointerup',f);b.addEventListener('pointercancel',f)}
holdBtn('bFire','fire');holdBtn('bBrake','brake');
$('bCar').addEventListener('pointerdown',e=>{e.preventDefault();toggleCar()});
$('bWeap').addEventListener('pointerdown',e=>{e.preventDefault();nextWeapon()});
$('bAct').addEventListener('pointerdown',e=>{e.preventDefault();if(P.car&&(P.car.type==='reboque'||P.car.plane)){vehicleFire(P.car);return}if(P.car&&SVC[P.car.type]&&!M)startService();else{touch.nitro=true;setTimeout(()=>touch.nitro=false,150)}});
const menuEl=$('menu'),pauseEl=$('pause'),bMute=$('bMute'),bPause=$('bPause');

function togglePause(){if(state==='replay'){stopReplay();return}if(state==='photo'){stopPhoto();return}if(state==='play'){state='pause';fillPause();pauseEl.hidden=false;bPause.textContent='Continuar';releaseInput()}else if(state==='pause'){state='play';pauseEl.hidden=true;bPause.textContent='Pausa'}}
function toggleMute(){muted=!muted;bMute.textContent=muted?'Mudo':'Som';if(master)master.gain.value=muted?0:.45}
function headlines(){
  const h=[];for(let i=events.length-1;i>=0&&h.length<3;i--)h.push(events[i].t);
  const ex=[];
  if(stats.maxStars>=5)ex.push('Cidade em estado de sítio: helicóptero da polícia no ar');else if(stats.maxStars>=3)ex.push('Perseguições policiais aterrorizam a cidade');
  if(stats.kills>=30)ex.push('Onda de violência já soma '+stats.kills+' vítimas');
  if(stats.jumps>=5)ex.push('Condutor louco salta por cima do trânsito '+stats.jumps+' vezes');
  if(stats.stolen>=10)ex.push(stats.stolen+' carros roubados desde que chegaste');
  if(stats.fares>=5)ex.push('Taxista misterioso já fez '+stats.fares+' corridas');
  if(stats.explosions>=10)ex.push(stats.explosions+' explosões: bombeiros sem descanso');
  GANGS.forEach(g=>{if(g.dead)ex.push('Os '+g.n+' ficaram sem líder')});
  while(h.length<4&&ex.length)h.push(ex.shift());
  if(!h.length)h.push('Cidade calma. Até ver.','Agiota Vasco Agulha à procura de devedor recém-chegado');
  return h;
}
function fillPause(){
  $('newsDate').textContent='Edição das '+clockStr()+' · Dia '+(gameDay()+1)+' · '+SEASONS[season()]+' · '+(weather==='sol'?'tempo seco':weather);
  const ul=$('newsList');ul.textContent='';headlines().forEach((t,i)=>{const li=document.createElement(i?'li':'h4');li.textContent=t;ul.appendChild(li)});
  const rows=[['Dinheiro',fmt(P.money)],['Dívida',P.debt>0?fmt(P.debt):'paga'],['Propriedades',props.filter(p=>p.owned).length+'/8'],['Pacotes escondidos',pkgCount()+'/50'],
    ['Saltos únicos',stuntDone.size+'/10'],['Frenesis',frenzies.filter(f=>f.done).length+'/6'],['Missões de história',storyProg.reduce((a,b)=>a+b,0)+'/15'],['Trabalhos rápidos',stats.jobs],
    ['Favores ao Inspector',copFavors+'/3'],['Colecção (museu)',collection.size+'/'+COLLECT.length],['Graffiti',tagSites.filter(t=>t.done).length+'/'+tagSites.length],['Campeonato',raceWins.filter(Boolean).length+'/3'],
    ['Fugas à polícia',stats.escapes||0],['Voos',stats.flights||0],['Actos heróicos',stats.heroes||0],['Recorde de sobrevivência',survBest?fmtTime(survBest):'—']].concat(GANGS.map((g,i)=>['Respeito '+g.n,g.dead?'sem líder':(resp[i]>0?'+':'')+resp[i]]));
  const gd=$('statGrid');gd.textContent='';for(const [k,v] of rows){const a=document.createElement('span'),b=document.createElement('b');a.textContent=k;b.textContent=v;gd.appendChild(a);gd.appendChild(b)}
  fillTalents();
  const cl=$('chalList');cl.textContent='';if(chal.day!==gameDay())rollChallenges();
  for(const c of chal.list){const li=document.createElement('li'),p=chalProgress(c);li.textContent=(c.done?'✔ ':'')+c.t+' — '+(c.done?'feito':Math.floor(p)+'/'+c.n);if(c.done)li.className='done';cl.appendChild(li)}
}
function fillTalents(){const tb=$('talentBox');tb.textContent='';const h=document.createElement('p');h.textContent='Nível '+prog.lvl+' · XP '+Math.floor(prog.xp)+'/'+nextXP()+' · pontos por gastar: '+prog.pts;tb.appendChild(h);
  for(const k of Object.keys(TALENT_INFO)){const row=document.createElement('div');row.className='talent';const n=document.createElement('span');n.textContent=TALENT_INFO[k][0]+' '+'●'.repeat(talents[k])+'○'.repeat(3-talents[k]);
    const d=document.createElement('small');d.textContent=TALENT_INFO[k][1];const b=document.createElement('button');b.textContent='+';b.disabled=prog.pts<=0||talents[k]>=3;b.addEventListener('click',()=>{spendTalent(k);fillTalents()});
    row.appendChild(n);row.appendChild(d);row.appendChild(b);tb.appendChild(row)}}
function begin(cont,mode){
  initAudio();menuEl.hidden=true;state='play';
  if(mode==='surv'){startSurvival();cam.x=P.x;cam.y=P.y;return}
  if(mode==='coop'||mode==='vs'){P.x=HOSP.x;P.y=HOSP.y;startMP(mode==='vs');cam.x=P.x;cam.y=P.y;return}
  if(cont&&loadGame()){P.x=homeSite.x;P.y=homeSite.y+30;msg('BEM-VINDO DE VOLTA',2);note('Estás no esconderijo.')}
  else{P.x=HOSP.x;P.y=HOSP.y;store.del(SAVE_KEY);
    setTimeout(()=>dialog('boss',['Então chegaste. Bem-vindo à cidade.','Deves-me 50 000. Não me interessa como arranjas o dinheiro.','Atende as cabines amarelas para trabalhos rápidos. As gangues têm cabines das cores delas. Paga-me no meu escritório, a sul.','E não te esqueças: eu sei onde moras. Fui eu que te arranjei a casa.'],null,()=>note('Objectivo: pagar a dívida de $50 000')),400)}
  cam.x=P.x;cam.y=P.y;
}
const bNew=$('bNew'),bCont=$('bCont');
if(hasSave()){bCont.hidden=false;bNew.textContent='Novo jogo'}else bCont.hidden=true;
const survBest=+(store.get('asfalto_surv_best')||0);
$('bSurv').addEventListener('click',()=>begin(false,'surv'));
$('bCoop').addEventListener('click',()=>begin(false,'coop'));
$('bVs').addEventListener('click',()=>begin(false,'vs'));
const fuelChk=$('optFuel');fuelChk.checked=!!settings.fuel;fuelChk.addEventListener('change',()=>{settings.fuel=fuelChk.checked;store.set(SETTINGS_KEY,settings)});
$('bPhotoSave').addEventListener('click',()=>savePhoto());$('bPhotoExit').addEventListener('click',()=>stopPhoto());
bCont.addEventListener('click',()=>begin(true));
bNew.addEventListener('click',()=>{if(!bCont.hidden&&!bNew.dataset.c){bNew.dataset.c='1';bNew.textContent='Confirmar: apagar o jogo gravado';return}begin(false)});
$('bResume').addEventListener('click',togglePause);
$('bEnd').addEventListener('click',()=>{if($('bEnd').dataset.reload){location.reload();return}$('end').hidden=true;state='play'});
bPause.addEventListener('click',()=>{if(state==='menu'||state==='dialog')return;togglePause();bPause.blur()});
bMute.addEventListener('click',()=>{initAudio();toggleMute();bMute.blur()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')togglePause()});

// tráfego inicial
for(let i=0;i<26;i++){const s=laneSpawn(150,1300,false);if(s){const t=randType();const c=spawnCar(s,t,t==='policia'?'police':'traffic');if(t==='policia')c.crew=2}}
for(let i=0;i<40;i++){for(let k=0;k<20;k++){const x=P.x+R(-1000,1000),y=P.y+R(-1000,1000);if(tileAt(x,y)===WALK){peds.push(makePed(x,y,'civ'));break}}}

let lastStars=0,inCarCls=false;
function update(dt){
  now+=dt;
  if(state==='play'){clock+=dt*4;propIncome();
    weatherT-=dt;if(weatherT<=0){const w=weather==='sol'?rollWeather():'sol';weatherT=R(90,200);if(w!==weather)setWeather(w)}}
  rainAmt=lerp(rainAmt,raining?1:0,dt*.5);fogAmt=lerp(fogAmt,weather==='nevoeiro'?1:0,dt*.4);snowAmt=lerp(snowAmt,weather==='neve'?1:0,dt*.4);
  updatePlayer(dt);
  for(const c of cars)updateCar(c,dt);
  for(const p of peds)if(!p.dead)updatePed(p,dt);
  collisions();updateBullets(dt);updateFires(dt);updateParts(dt);policeLogic(dt);
  if(state==='play'){runMission(dt);autoSites(dt);updateFrenzy(dt)}
  updateExtras(dt);
  population(dt);
  baseAlarm=Math.max(0,baseAlarm-dt);comboT-=dt;if(comboT<=0)combo=0;
  const st=stars();if(st>lastStars&&state==='play'){tone(440,.12,.08,'square');tone(660,.12,.08,'square',.12)}lastStars=st;
  const ic=!!P.car;if(ic!==inCarCls){inCarCls=ic;document.body.classList.toggle('incar',ic)}
  // câmara
  const o=me(),sp=P.car?hyp(P.car.vx,P.car.vy):0;
  const base=clamp(Math.min(W,H)/640,.55,1.6);
  let tz=base*(P.car?(P.car.type==='autocarro'||P.car.type==='tanque'?.8:1)-.38*Math.min(1,sp/520):1.05);
  if(P.car&&P.car.plane&&P.car.alt>0)tz=base*(.62-.2*P.car.alt);
  let tx=o.x+(P.car?P.car.vx*.45:0),ty=o.y+(P.car?P.car.vy*.45:0);
  if(mp.on&&P2.alive){const q=P2.car||P2;tx=(o.x+q.x)/2;ty=(o.y+q.y)/2;const need=Math.max(Math.abs(o.x-q.x)/(W*.8),Math.abs(o.y-q.y)/(H*.75));if(need>0)tz=Math.min(tz,Math.max(.32,1/need))}
  zoom=lerp(zoom,tz,dt*1.6);
  cam.x=lerp(cam.x,tx,Math.min(1,dt*5));cam.y=lerp(cam.y,ty,Math.min(1,dt*5));
  if(state==='menu'){cam.x=HOSP.x+Math.cos(now*.07)*500;cam.y=HOSP.y+Math.sin(now*.07)*400}
  shake=Math.max(0,shake-dt*1.5);hurtFlash=Math.max(0,hurtFlash-dt);
  if(big){big.t-=dt;if(big.t<=0)big=null}if(toast){toast.t-=dt;if(toast.t<=0)toast=null}
  if(AC){const t=AC.currentTime,playing=state==='play'&&!muted;
    engG.gain.setTargetAtTime(P.car&&playing?.05:0,t,.1);
    if(P.car)engO.frequency.setTargetAtTime((P.car.type==='mota'?70:38)+Math.abs(P.car.fs)*.16+(P.car.thr>0?12:0),t,.08);
    let nr=1e9;if(st>0)for(const c of cars)if(c.role==='police'||c.role==='swat'){const d=hyp(c.x-cam.x,c.y-cam.y);if(d<nr)nr=d}
    if(M&&M.svc&&P.car&&P.car.type!=='taxi')nr=Math.min(nr,200);
    sirG.gain.setTargetAtTime(nr<900&&playing?.035*(1-nr/900):0,t,.2);sirO.frequency.setTargetAtTime(700+Math.sin(now*5)*180,t,.03);
  }
}
let last=performance.now(),acc=0;const STEP=1/60;
function frame(t){
  const dt=Math.min(.1,(t-last)/1000);last=t;
  if(state==='play'||state==='menu'){acc+=dt;let n=0;while(acc>=STEP&&n<4){update(STEP);acc-=STEP;n++}if(n===4)acc=0}
  if(state==='replay')renderReplay(dt);
  else{if(state==='photo')updatePhoto(dt);render()}
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if(location.hash==='#debug')window.G={P,get cars(){return cars},get peds(){return peds},get M(){return M},startM,tEntrega,tCarro,tAlvo,tFragil,tTransporte,tCobranca,tDesmanche,tSeguir,tEscolta,tCorrida,tCarroBomba,tBanco,tGuerra,tEvidencia,tCrook,tLider,tTrono,
  svcTaxi,svcAmb,svcFire,svcVig,startService,toggleCar,setHeat:v=>{heat=v;lastSeen=now},setClock:v=>{clock=v},setRain:v=>{raining=v},makeCar,STORY,openGang,openCop,openBoss,openHome,openTuning,openGarage,phoneCall,startFrenzy,frenzies,pkgs,props,sites,ramps,stars,get state(){return state},
  get heli(){return heli},explosion,resp,GANGS,storyProg,saveGame,loadGame,stats,closeDialog,
  tFurtiva,tRapto,tPrisao,tCamiao,tDefender,tSabotagem,tRua,tBombaVel,tIsco,tPerseguicao,tContrabando,tGolpe,openHeist,openPress,openBro,playFlash,openInfo,openArms,openMuseum,openRace,hireBuddy,
  get train(){return train},bridge,get mines(){return mines},obstacles,mp,P2,keys2,startMP,startSurvival,get survival(){return survival},startReplay,stopReplay,startPhoto,stopPhoto,replay,
  setWeather,get weather(){return weather},setBlackout:v=>{blackout=v},prog,talents,spendTalent,gainXP,chal,collection,toggleTow,radioCycle,honk,hideIn,hideSites,tagSites,startSpray,metroSites,docks,PLANE_SPOT,cams,
  get eventPts(){return eventPts},get intel(){return intel},spawnIntel,detectiveAppears,choices,checkWitnessEnding,settings,clearM:()=>{M=null},tileAt,zoneName,get lobsDeal(){return lobsDeal},setLobs:v=>{lobsDeal=v},CT,fireWeapon,WEAP,pickups:()=>pickups};
