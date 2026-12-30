// Miniaturas de los marcos de carta: la misma carta que dibuja el juego.  node blender/tienda/mini_marcos.cjs [url]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), url = process.argv[2] || 'http://localhost:8000', OUT = path.join(__dirname, '../../assets/tienda/mini');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 480, height: 360 } }); await p.route('**/js/main.js', r => r.fulfill({ contentType: 'text/javascript', body: '' })); await p.goto(url + '/index.html');
  for (const m of ['lava', 'hielo', 'cosmos', 'real']) {
    const u = await p.evaluate(async m => {
      const { carta, cartaDe } = await import(new URL('js/cartaUI.js', document.baseURI)); document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent'; document.body.innerHTML = `<div style="position:fixed;inset:0;display:grid;place-items:center">${carta(cartaDe('condor'), { marco: 'tarjeta_' + m, mini: true })}</div>`; document.querySelector('.kc').style.cssText = 'height:338px;filter:none'; await document.fonts.ready;
      const i = document.querySelector('image'), im = new Image(); im.src = i.getAttribute('href'); await im.decode(); await new Promise(r => setTimeout(r, 300));
    }, m), png = await p.screenshot({ omitBackground: true }); const w = await p.evaluate(async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = 480; c.height = 360; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .88); }, png.toString('base64'));
    fs.writeFileSync(path.join(OUT, `tarjeta_${m}.webp`), Buffer.from(w.split(',')[1], 'base64'));
  } await b.close();
})();
