// node render.js <cena.json> <pastaQuadros> [lista,de,quadros]  — desenha no Chrome sem janela, em paralelo
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const [,,cena,dir,lista]=process.argv,CH='C:/Program Files/Google/Chrome/Application/chrome.exe',NF=1680,NW=lista?1:fs.statSync(cena).size>6e7?4:10; // mapa do mundo ocupa muita memória: menos janelas
fs.mkdirSync(dir,{recursive:true});
let fim=0,n=0;const kids=[],t0=Date.now(),sair=c=>{kids.forEach(k=>k.kill());console.log('quadros',n,'em',((Date.now()-t0)/1000).toFixed(1)+'s');setTimeout(()=>process.exit(c),300);};
const srv=http.createServer((q,r)=>{const b=[];q.on('data',d=>b.push(d));q.on('end',()=>{const u=new URL(q.url,'http://x'),B=Buffer.concat(b);
  if(u.pathname==='/')return r.end(fs.readFileSync(path.join(__dirname,'render.html')));
  if(u.pathname==='/cena.json')return fs.createReadStream(cena).pipe(r);
  if(u.pathname==='/f'){fs.writeFileSync(path.join(dir,String(+u.searchParams.get('n')).padStart(5,'0')+'.jpg'),B);n++;return r.end();}
  if(u.pathname==='/log'&&!srv.l){srv.l=1;console.log(B.toString());}
  if(u.pathname==='/erro'){console.log('ERRO',B.toString());r.end();return sair(1);}
  r.end();if(u.pathname==='/fim'&&++fim===NW)sair(0);});}).listen(0,'127.0.0.1',()=>{const p=srv.address().port;
  for(let w=0;w<NW;w++){const q=lista?'lista='+lista:`de=${Math.round(NF*w/NW)}&ate=${Math.round(NF*(w+1)/NW)}`;
    kids.push(spawn(CH,['--headless=new','--no-first-run','--disable-extensions','--user-data-dir='+path.join(dir,'..','perfil'+w),`http://127.0.0.1:${p}/?${q}`],{stdio:'ignore'}));}});
setTimeout(()=>{console.log('tempo esgotado');sair(2);},(lista?60:540)*1000);
