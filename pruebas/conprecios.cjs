// Las pruebas de compra se hacen siempre con la tienda cobrando, aunque en js/precios.js esté todo gratis.
module.exports = p => p.route(/\/js\/precios\.js/, async r => { const q = await r.fetch(); await r.fulfill({ response: q, body: (await q.text()).replace('todo: true', 'todo: false') }); });
