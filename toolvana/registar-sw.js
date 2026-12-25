
function aviso(texto, fica) {
  let d = document.getElementById('aviso-web')
  if (!d) {
    d = document.createElement('div')
    d.id = 'aviso-web'
    d.setAttribute('role', 'status')
    d.style.cssText = 'position:fixed;left:16px;right:16px;bottom:88px;margin:auto;max-width:420px;padding:12px 16px;border-radius:12px;background:#27272a;color:#fff;font:15px/1.4 system-ui,sans-serif;text-align:center;z-index:9999;pointer-events:none'
    document.body.append(d)
  }
  d.textContent = texto
  if (!fica) setTimeout(() => d.remove(), 6000)
}
if ('serviceWorker' in navigator) {
  navigator.storage?.persist?.() // pede ao browser para não apagar os dados quando falta espaço
  const primeira = !navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data === 'completo') { if (document.getElementById('aviso-web')) aviso('Pronto: já funciona sem internet.') }
    else if (e.data === 'falhou') { if (navigator.onLine) aviso('Não foi possível guardar tudo para usar sem internet. Volta a abrir a app com internet.') }
    else if (e.data?.falta) aviso('A preparar para funcionar sem internet… faltam ' + e.data.falta + ' ficheiros', true)
  })
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then((r) => r.active.postMessage('completar'))
    .catch(() => { if (primeira) aviso('Este browser não deixou guardar a app para usar sem internet.') })
}
