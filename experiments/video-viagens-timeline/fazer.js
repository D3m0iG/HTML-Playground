// node fazer.js <ano> [Timeline.json] [saida.mp4]
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync, spawnSync } = require('child_process');
const [, , ano, timeline = 'G:/O meu disco/Timeline.json', saida = path.join(os.homedir(), 'Downloads', `As-minhas-viagens-${ano}.mp4`)] = process.argv;
const erro = m => { console.error('ERRO: ' + m); process.exitCode = 1; };
if (!/^20\d\d$/.test(ano || '')) return erro('indica o ano, por exemplo: node fazer.js 2027');
if (!fs.existsSync(timeline)) return erro('não encontro ' + timeline);
if (fs.existsSync(saida)) return erro('já existe ' + saida + ' (muda-lhe o nome ou apaga-o primeiro)');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'viagens-')), cena = path.join(tmp, 'cena.json'), q = path.join(tmp, 'quadros'), mp4 = path.join(tmp, 'v.mp4');
const node = (...a) => execFileSync(process.execPath, a, { stdio: 'inherit' });
try {
  node(path.join(__dirname, 'dados.js'), ano, timeline, cena);
  node(path.join(__dirname, 'render.js'), cena, q);
  execFileSync('ffmpeg', ['-v', 'error', '-framerate', '60', '-i', path.join(q, '%05d.jpg'), '-vf', 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', mp4], { stdio: 'inherit' });
  // o Chrome já falhou em silêncio uma vez (quadros pretos), por isso confirma-se sempre
  const n = fs.readdirSync(q).length, log = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', mp4, '-vf', "blackdetect=d=0.01:pix_th=0.05,scale=180:-2,select='gt(scene,0.08)',showinfo", '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  if (n !== 1680 || /black_start/.test(log)) throw new Error(`vídeo com defeito: ${n} quadros de 1680${/black_start/.test(log) ? ', com partes pretas' : ''}`);
  const saltos = [...log.matchAll(/pts_time:([\d.]+)/g)].map(m => m[1] + ' s'); if (saltos.length) console.log('Atenção, mudanças bruscas de imagem em:', saltos.join(', '));
  fs.copyFileSync(mp4, saida, fs.constants.COPYFILE_EXCL); console.log('Pronto:', saida);
} catch (e) { erro(e.message); } finally { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } // apaga também os percursos
