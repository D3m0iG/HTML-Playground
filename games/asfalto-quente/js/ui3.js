// ===== lote 3: teclas, menus, pausa, editor =====
addEventListener('keydown',e=>{if(e.repeat)return;
  if(state==='photo'&&e.code==='KeyC'){capturePhoto();return}
  if(state!=='play')return;
  if(e.code==='KeyG')dropTrap();
  else if(e.code==='KeyK')editorMark();
});
$('bTrap').addEventListener('pointerdown',e=>{e.preventDefault();dropTrap()});
$('bRoll').addEventListener('pointerdown',e=>{e.preventDefault();if(state!=='play'||P.car||P.rollCd>0)return;P.roll=.32;P.rollCd=.9;P.rollA=P.a;tone(200,.08,.06,'triangle')});
// botão Acção também apanha o helicóptero (dispara) e larga carrinhos
// modos de menu
function beginZarc(kind){initAudio();menuEl.hidden=true;state='play';startZarc(kind);cam.x=P.x;cam.y=P.y}
$('bZomb').addEventListener('click',()=>beginZarc('zombie'));$('bArc').addEventListener('click',()=>beginZarc('arcade'));
{const r=[];if(records.arcade)r.push('Arcada: '+fmt(records.arcade));if(records.zombie)r.push('Zombies: '+records.zombie);if(records.jump)r.push('Salto: '+meters(records.jump));if(records.speed)r.push('Velocidade: '+kmh(records.speed));if(achGot.size)r.push('Conquistas: '+achGot.size+'/'+ACH.length);$('recLine').textContent=r.length?'Recordes locais · '+r.join(' · '):''}
// pausa
const _fillPause=fillPause;fillPause=function(){_fillPause();
  const gd=$('statGrid');const add=(k,v)=>{const a=document.createElement('span'),b=document.createElement('b');a.textContent=k;b.textContent=v;gd.appendChild(a);gd.appendChild(b)};
  add('O Projecto',PROJ.filter(p=>proj[p[0]]).length+'/5 peças');add('Clássicos restaurados',classicsDone+'/5');add('Técnicas de condução',['drift','jturn','abs'].filter(s=>skills[s]).length+'/3');
  add('Medalhas','slalom '+MEDAL[medals.slalom]+' · estacionar '+MEDAL[medals.park]+' · linha '+MEDAL[medals.stop]);add('Mapa do tesouro',Math.min(treasure.stage,4)+'/4'+(treasure.stage>=5?' · encontrado':''));
  add('Fotos raras vendidas',photosSold.size+'/'+PHOTO_SUBJ.length);add('Prémio pela tua cabeça',bounty?fmt(bounty):'nenhum');add('Eleições',election?(election==='clara'?'Dra. Clara Lei (mais polícia)':'Sr. Rui Folga (menos polícia)'):'por decidir');
  add('Inês',['por conhecer','1.º encontro','2.º encontro','3.º encontro','fim da história'][Math.min(4,ines.stage)]);add('Favores à mãe',momJobs);add('Pistas do infiltrado',clues.length+'/3'+(mole.solved===true?' · desmascarado':mole.solved?' · acusação errada':''));
  add('O Sombra',sombra.beaten?'derrotado':sombra.met+' encontros');add('Armadilhas','óleo '+traps.oil+' · fumo '+traps.smoke+' · cones '+traps.cones);add('Maré',tideLvl()<.3?'vazia (bancos de areia)':tideLvl()>.7?'cheia':'a mudar');
  const al=$('achList');al.textContent='';$('achN').textContent=achGot.size+'/'+ACH.length;for(const [k,n,d] of ACH){const s=document.createElement('span');s.textContent=(achGot.has(k)?'★ ':'☆ ')+n;s.title=d;if(achGot.has(k))s.className='got';al.appendChild(s)}
  const rg=$('recGrid');rg.textContent='';const rr2=[['Maior salto',records.jump?meters(records.jump):'—'],['Velocidade máxima',records.speed?kmh(records.speed):'—'],['Derrapagem mais longa',records.drift?records.drift.toFixed(1)+' s':'—'],['Arcada 3 minutos',records.arcade?fmt(records.arcade):'—'],['Zombies numa noite',records.zombie||'—']];
  for(const [k,v] of rr2){const d=document.createElement('div');d.textContent=k+': '+v;rg.appendChild(d)}
  edInfo()};
// ---------- 44. editor de missões ----------
const ed={rec:false,pts:[]};
function edInfo(){$('edInfo').textContent=ed.rec?'A gravar: '+ed.pts.length+' ponto'+(ed.pts.length!==1?'s':'')+' marcado'+(ed.pts.length!==1?'s':'')+'. Máximo 12.':'Pontos gravados: '+ed.pts.length}
function editorMark(){if(!ed.rec)return;if(ed.pts.length>=12){note('Máximo de 12 pontos','#ff9a7a');return}const o=me();ed.pts.push([Math.round(o.x),Math.round(o.y)]);note('Ponto '+ed.pts.length+' marcado','#7fd3ff');tone(1100,.06,.08,'triangle')}
$('edStart').addEventListener('click',()=>{ed.rec=true;ed.pts=[];edInfo();togglePause();note('Editor: marca pontos com K (ou na pausa, "Marcar ponto aqui")','#7fd3ff')});
$('edMark').addEventListener('click',()=>{if(!ed.rec){ed.rec=true;ed.pts=[]}editorMark();edInfo()});
$('edGen').addEventListener('click',()=>{if(ed.pts.length<2){$('edInfo').textContent='Marca pelo menos 2 pontos.';return}const d={n:'Percurso de '+ed.pts.length+' pontos',k:P.car?'carro':'pe',t:Math.round(20+ed.pts.length*18),c:ed.pts};
  const code='AQ-'+btoa(unescape(encodeURIComponent(JSON.stringify(d))));$('edCode').value=code;ed.rec=false;$('edInfo').textContent='Código gerado. Copia-o e partilha. ('+(d.k==='carro'?'de carro':'a pé')+', '+d.t+' s)';try{navigator.clipboard&&navigator.clipboard.writeText(code).catch(()=>{})}catch(e){}});
function decodeMission(code){try{code=code.trim();if(!code.startsWith('AQ-'))return null;const d=JSON.parse(decodeURIComponent(escape(atob(code.slice(3)))));if(!Array.isArray(d.c)||d.c.length<2||d.c.length>12)return null;
  const c=d.c.map(p=>({x:clamp(+p[0]||0,20,WORLD-20),y:clamp(+p[1]||0,20,WORLD-20)}));return {n:String(d.n||'Missão partilhada').slice(0,40),k:d.k==='pe'?'pe':'carro',t:clamp(+d.t||60,15,600),c}}catch(e){return null}}
function tEditor(d){return {title:d.n.toUpperCase(),text:d.k==='carro'?'Percurso de carro: passa por todos os pontos':'Percurso a pé: passa por todos os pontos',reward:Math.min(3000,d.c.length*150),time:d.t,i:0,
  pts(){return [d.c[this.i],d.c[this.i+1]].filter(Boolean)},sub(){return 'Ponto '+this.i+'/'+d.c.length},
  update(){if(d.k==='carro'&&!P.car){return}if(d.k==='pe'&&P.car){this.text='Este percurso é a pé!';return}if(near(d.c[this.i],P.car?60:34)){this.i++;tone(1000,.08,.1,'triangle');if(this.i>=d.c.length)return 'win'}}}}
$('edPlay').addEventListener('click',()=>{const d=decodeMission($('edCode').value);if(!d){$('edInfo').textContent='Código inválido.';return}if(M){$('edInfo').textContent='Acaba primeiro a missão actual.';return}togglePause();startM(tEditor(d))});
// depuração
if(window.G)Object.defineProperties(window.G,Object.getOwnPropertyDescriptors({skills,traps,dropTrap,get bounty(){return bounty},setBounty:v=>{bounty=v},sandAt,tideLvl,openSewer,sewers,ladders,climbRoof,constr,fair,STAD,stalls,marketOpen,funiSites,FUNI,get funi(){return funi},
  tTiroFeira,tChoque,tPizza,tClube,tTesouro,tComicio,tReboqueNoite,tEncontro,tCompras,tMedico,tLicao,tDesafio,tMaquinista,tDesgovernado,tEsquadra,tFugaCasino,tHelifuga,tEstrela,tQuadros,tBarcos,tCarrinha,tDuelo,tEpilogo,tEditor,decodeMission,
  openLawyer,openClothes,openOficina,openPizza,openClub,openTramp,openRally,openDepot,openCafe,openMom,openSchool,openStation,openCasino,casinoStep,accuseMenu,catMenu,startWildfire,get wild(){return wild},startZarc,get zarc(){return zarc},endZarc,
  ACH,achGot,records,proj,barns,restoreClassic,capturePhoto,photosTaken,photosSold,sellPhotos,get election(){return election},sombra,ines,mole,get clues(){return clues},treasure,TREASURE,cat,medals,trainBoard,toggleLever,get agulha(){return agulha},STATIONS3,leverSite,
  spawnZombies,halloween,matchDay,setEnding:v=>{ending=v},get buddyJailed(){return buddyJailed},setJailed:v=>{buddyJailed=v},casinoSite,schoolSite,oficinaSite,depotSite,cafeSite,momSite,clothesSite,lawyerSite,pizzaSite,clubSite,trampSite,rallySite,cambistaSite,ship,amphSpot,homeHeli,ed,editorMark,setZmode:v=>{zmode=v}}));
