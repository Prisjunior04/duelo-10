// Miniaturas de los diseños de controles: la vista previa real de la tienda sobre fondo transparente. Con el juego servido:
//   node herramientas/mandos_mini.cjs [url] CARPETA   y después se convierten a webp de 480x360
const { chromium } = require('playwright'), [, , url = 'http://localhost:8000', dir = '.'] = process.argv;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 480, height: 360 } }); await p.goto(url + '/README.md');
  const html = clave => `<!DOCTYPE html><base href="${url}/"><link rel="stylesheet" href="css/estilo.css"><link rel="stylesheet" href="css/mandos.css"><style>html,body{background:none!important}*{animation:none!important}.mv figure{background:none}.mv figcaption{display:none}.mv{grid-template:minmax(0,1.6fr) minmax(0,1fr)/1fr;gap:0}.mv figure>div{top:50%}.mv .mv-def>div{transform:translate(-50%,-50%) scale(1.02)!important}.mv .mv-atq>div{transform:translate(-50%,-50%) scale(1.22)!important}</style><body>${clave}`;
  // la tienda monta los dos grupos con js/mandos.js: aquí se usa la misma función sobre los botones de index.html
  const cuerpo = await (await p.request.get(url + '/index.html')).text(), botones = cuerpo.slice(cuerpo.indexOf('<div class="bot" id="def">'), cuerpo.indexOf('<div id="asa"'));
  for (const k of ['original', 'espectral', 'hielo', 'lava', 'tormenta', 'oro']) {
    await p.setContent(html(botones)); await p.evaluate(async ([u, k]) => { const m = await import(u + '/js/mandos.js'); const h = m.muestra(k); document.body.innerHTML = ''; m.prepara(); document.body.insertAdjacentHTML('beforeend', h); await document.fonts.load('700 14px "Barlow Condensed"'); }, [url, k]);
    await p.waitForLoadState('networkidle'); await p.waitForTimeout(400); await p.screenshot({ path: `${dir}/mandos_${k}.png`, omitBackground: true });
  }
  await b.close();
})();
