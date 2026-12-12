// ===== núcleo: ecrã, utilidades, grelha, áudio, mensagens, gravação =====
const cv=document.getElementById('c'),ctx=cv.getContext('2d'),stage=document.getElementById('stage');
let W=800,H=600,DPR=1;
function resize(){const r=stage.getBoundingClientRect();DPR=Math.min(2,window.devicePixelRatio||1);W=Math.max(1,r.width);H=Math.max(1,r.height);cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);cv.style.width=W+'px';cv.style.height=H+'px'}
const stageRO=new ResizeObserver(resize);stageRO.observe(stage);resize();

let seed=20261212;
const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const R=(a,b)=>a+Math.random()*(b-a),RI=(a,b)=>Math.floor(R(a,b+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const pickS=a=>a[Math.floor(rnd()*a.length)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const angDiff=(a,b)=>{let d=b-a;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d};
const TAU=Math.PI*2,hyp=Math.hypot;
const dist=(a,b)=>hyp(a.x-b.x,a.y-b.y);
const fmt=v=>'$'+Math.round(v).toLocaleString('pt-PT');

// grelha da cidade
const T=64,BS=10,NB=8,CITYN=NB*BS+2,EXTRA=16,N=CITYN+EXTRA,WORLD=N*T,CITYW=CITYN*T,MAXI=NB*BS;
const ROAD=0,WALK=1,BLD=2,GRASS=3,LOT=4,WATER=5,BRIDGE=6,RAIL=7;
const RAIL_ROW=15,ISL={x0:88,x1:95,y0:20,y1:75},BRIDGE_ROW=40;
const grid=new Uint8Array(N*N);
const tile=(x,y)=>(x<0||y<0||x>=N||y>=N)?BLD:grid[y*N+x];
const tileAt=(px,py)=>tile(Math.floor(px/T),Math.floor(py/T));
const isRoadLine=i=>i%BS<2;
const walkable=t=>t===WALK||t===GRASS||t===LOT||t===RAIL||t===BRIDGE;
const DX=[1,0,-1,0],DY=[0,1,0,-1];
const laneY=(d,r)=>d===0?(r+1.5)*T:(r+.5)*T;
const laneX=(d,c)=>d===3?(c+1.5)*T:(c+.5)*T;
const districtOfB=bx=>bx<=2?0:bx<=5?1:2;
const district=(x,y)=>districtOfB(clamp(Math.floor(x/T/BS),0,NB-1));
const DNAME=['Porto','Centro','Subúrbio'];
const onIsland=(x,y)=>x>=ISL.x0*T&&x<(ISL.x1+1)*T&&y>=ISL.y0*T&&y<(ISL.y1+1)*T;
const zoneName=(x,y)=>onIsland(x,y)?'Ilha':x>=CITYW?'Rio':DNAME[district(x,y)];

// áudio
let AC=null,master,engO,engG,engF,sirO,sirG,nbuf,muted=false;
function initAudio(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new (window.AudioContext||window.webkitAudioContext)();
  master=AC.createGain();master.gain.value=muted?0:.45;master.connect(AC.destination);
  engO=AC.createOscillator();engO.type='sawtooth';engF=AC.createBiquadFilter();engF.type='lowpass';engF.frequency.value=380;engG=AC.createGain();engG.gain.value=0;engO.connect(engF);engF.connect(engG);engG.connect(master);engO.start();
  sirO=AC.createOscillator();sirO.type='triangle';sirG=AC.createGain();sirG.gain.value=0;sirO.connect(sirG);sirG.connect(master);sirO.start();
  nbuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 }catch(e){AC=null}}
function noise(dur,vol,freq){if(!AC||muted||vol<.01)return;const t=AC.currentTime,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();
  s.buffer=nbuf;f.type='lowpass';f.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(f);f.connect(g);g.connect(master);s.start(t,Math.random()*.5);s.stop(t+dur)}
function tone(fr,dur,vol,type,delay){if(!AC||muted)return;const t=AC.currentTime+(delay||0),o=AC.createOscillator(),g=AC.createGain();
  o.type=type||'square';o.frequency.value=fr;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur)}
function jingle(){[523,659,784,1046].forEach((f,i)=>tone(f,.16,.1,'triangle',i*.09))}
function sadTone(){tone(220,.3,.12,'sawtooth')}

// mensagens
let big=null,toast=null,floats=[];
function msg(text,dur,col){big={text,t:dur||2,max:dur||2,col:col||'#ffc21a'}}
function note(text,col){toast={text,t:2.6,col:col||'#fff'}}
function floatText(x,y,text,col){if(floats.length>30)floats.shift();floats.push({x,y,text,col:col||'#ffc21a',t:1.2})}

// gravação
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const SAVE_KEY='asfalto_save_v3';
const SETTINGS_KEY='asfalto_settings';
const settings=Object.assign({fuel:false},store.get(SETTINGS_KEY)||{});
