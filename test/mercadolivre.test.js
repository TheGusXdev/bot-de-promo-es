import { test } from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../src/config.js';
import { buscarPorPalavra, lerLinkDoML, ofertaColada } from '../src/lojas/mercadolivre.js';

function simularML(rotas) {
  const real = globalThis.fetch;
  globalThis.fetch = async (url, opcoes = {}) => {
    const caminho = String(url).replace('https://api.mercadolibre.com', '');
    const token = String(opcoes.headers?.Authorization ?? '').replace('Bearer ', '');
    for (const [prefixo, resposta] of rotas) {
      if (caminho.startsWith(prefixo)) {
        const [status, corpo] = typeof resposta === 'function' ? resposta(caminho, token) : resposta;
        return new Response(JSON.stringify(corpo), { status });
      }
    }
    return new Response('{}', { status: 404 });
  };
  return () => { globalThis.fetch = real; };
}

const anuncio = (id, preco, original) => ({ id, title: `Fone ${id}`, price: preco, original_price: original, permalink: `https://produto.mercadolivre.com.br/${id}`, thumbnail: `http://http2.mlstatic.com/${id}-I.jpg` });

test('ML: acha o desconto pelo sale_price quando a busca não traz o preço "de"', async () => {
  Object.assign(config.mercadoLivre, { accessToken: 'tok', refreshToken: '', modo: 'automatico', mattWord: 'w', mattTool: '1' });
  const desfazer = simularML([
    ['/sites/MLB/search', [200, { results: [anuncio('MLB1', 80, null), anuncio('MLB2', 50, 100), anuncio('MLB3', 30, null)] }]],
    ['/items/MLB1/sale_price', [200, { amount: 80, regular_amount: 120 }]],
    ['/items/MLB3/sale_price', [200, { amount: 30, regular_amount: null }]],
  ]);
  try {
    const ofertas = await buscarPorPalavra('fone');
    assert.deepEqual(ofertas.map((o) => o.id).sort(), ['ml:MLB1', 'ml:MLB2']);
    const o1 = ofertas.find((o) => o.id === 'ml:MLB1');
    assert.equal(o1.desconto, 33);
    assert.match(o1.link, /matt_word=w/);
    assert.match(o1.imagem, /^https:.*-O\.jpg$/);
  } finally {
    desfazer();
  }
});

test('ML: sem desconto, explica o porquê', async () => {
  Object.assign(config.mercadoLivre, { accessToken: 'tok', refreshToken: '' });
  const desfazer = simularML([
    ['/sites/MLB/search', [200, { results: [anuncio('MLB9', 80, null)] }]],
    ['/items/MLB9/sale_price', [200, { amount: 80, regular_amount: 80 }]],
    ['/products/search', [200, { results: [] }]],
  ]);
  try {
    const ofertas = await buscarPorPalavra('fone');
    assert.equal(ofertas.length, 0);
    assert.match(ofertas.aviso, /achou 1 produtos .* nenhum com desconto/);
  } finally {
    desfazer();
  }
});

test('ML: busca bloqueada (403) usa o catálogo', async () => {
  Object.assign(config.mercadoLivre, { accessToken: 'tok', refreshToken: '' });
  const desfazer = simularML([
    ['/sites/MLB/search', [403, {}]],
    ['/products/search', [200, { results: [{ id: 'MLB-P1', name: 'Fone P1', pictures: [{ url: 'https://x/p1.jpg' }] }] }]],
    ['/products/MLB-P1/items', [200, { results: [{ item_id: 'MLB77', price: 40, original_price: 80 }] }]],
  ]);
  try {
    const ofertas = await buscarPorPalavra('fone');
    assert.equal(ofertas[0].id, 'ml:MLB77');
    assert.equal(ofertas[0].desconto, 50);
  } finally {
    desfazer();
  }
});

test('ML: catálogo sem preço "de" usa o anúncio principal e o sale_price', async () => {
  Object.assign(config.mercadoLivre, { accessToken: 'tok', refreshToken: '' });
  const desfazer = simularML([
    ['/sites/MLB/search', [403, {}]],
    ['/products/search', [200, { results: [{ id: 'MLB-P2', name: 'Furadeira P2' }] }]],
    ['/products/MLB-P2/items', [403, {}]],
    ['/products/MLB-P2', [200, { buy_box_winner: { item_id: 'MLB88', price: 150 }, pictures: [{ url: 'https://x/p2.jpg' }] }]],
    ['/items/MLB88/sale_price', [200, { amount: 150, regular_amount: 200 }]],
  ]);
  try {
    const ofertas = await buscarPorPalavra('furadeira');
    assert.equal(ofertas[0].id, 'ml:MLB88');
    assert.equal(ofertas[0].desconto, 25);
    assert.equal(ofertas[0].imagem, 'https://x/p2.jpg');
  } finally {
    desfazer();
  }
});

test('ML: anúncios bloqueados para a conta (403) tentam o token do app', async () => {
  Object.assign(config.mercadoLivre, { accessToken: 'tok', refreshToken: '', appId: '123', secret: 's' });
  const desfazer = simularML([
    ['/oauth/token', [200, { access_token: 'app', expires_in: 21600 }]],
    ['/sites/MLB/search', [403, {}]],
    ['/products/search', [200, { results: [{ id: 'MLB-P3', name: 'Relógio P3' }] }]],
    ['/products/MLB-P3/items', (_c, token) => (token === 'app' ? [200, { results: [{ item_id: 'MLB99', price: 90, original_price: 120 }] }] : [403, {}])],
  ]);
  try {
    const ofertas = await buscarPorPalavra('smartwatch');
    assert.equal(ofertas[0].id, 'ml:MLB99');
    assert.equal(ofertas[0].desconto, 25);
  } finally {
    desfazer();
    Object.assign(config.mercadoLivre, { appId: '', secret: '' });
  }
});

test('ML: o aviso mostra o endpoint e o motivo exato do 403', async () => {
  Object.assign(config.mercadoLivre, { accessToken: 'tok', refreshToken: '', appId: '', secret: '' });
  const negado = [403, { error: 'access_denied', message: 'access to the requested resource is forbidden' }];
  const desfazer = simularML([
    ['/sites/MLB/search', negado],
    ['/products/search', [200, { results: [{ id: 'MLB123', name: 'Relógio' }, { id: 'MLB456', name: 'Relógio 2' }] }]],
    ['/products/MLB123/items', negado],
    ['/products/MLB456/items', negado],
    ['/products/', [200, { buy_box_winner: null }]],
  ]);
  try {
    const ofertas = await buscarPorPalavra('smartwatch');
    assert.equal(ofertas.length, 0);
    assert.match(ofertas.aviso, /\/sites\/MLB\/search → HTTP 403 access_denied: access to the requested resource is forbidden/);
    assert.match(ofertas.aviso, /\/products\/\{id\}\/items → HTTP 403 access_denied/);
    assert.equal(ofertas.aviso.match(/products\/\{id\}\/items/g).length, 1);
  } finally {
    desfazer();
  }
});

test('ML colado: link curto segue o redirecionamento e pega nome, foto e preço pelo catálogo', async () => {
  Object.assign(config.mercadoLivre, { accessToken: 'tok', refreshToken: '', appId: '', secret: '', modo: 'fila' });
  const real = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.startsWith('https://mercadolivre.com/sec/')) return new Response('', { status: 301, headers: { location: 'https://www.mercadolivre.com.br/cafeteira-oster/p/MLB555?pdp_filters=item_id:MLB777' } });
    if (u.startsWith('https://www.mercadolivre.com.br/')) return new Response('<html>', { status: 200 });
    if (u.includes('/products/MLB555')) return new Response(JSON.stringify({ name: 'Cafeteira Oster', pictures: [{ url: 'https://x/c.jpg' }], buy_box_winner: null }), { status: 200 });
    if (u.includes('/items/MLB777/sale_price')) return new Response(JSON.stringify({ amount: 129.9, regular_amount: 199.9 }), { status: 200 });
    return new Response('{}', { status: 403 });
  };
  try {
    const info = await lerLinkDoML('https://mercadolivre.com/sec/abc123');
    assert.equal(info.titulo, 'Cafeteira Oster');
    assert.equal(info.imagem, 'https://x/c.jpg');
    assert.equal(info.preco, 129.9);
    assert.equal(info.precoOriginal, 199.9);
    const oferta = ofertaColada({ ...info, preco: '129,90', precoOriginal: '199,90' });
    assert.equal(oferta.id, 'ml:MLB777');
    assert.equal(oferta.link, 'https://mercadolivre.com/sec/abc123');
    assert.equal(oferta.desconto, 35);
    assert.equal(oferta.precisaLinkAfiliado, false);
  } finally {
    globalThis.fetch = real;
  }
});

test('ML colado: sem API, tira o nome do endereço e valida os preços', async () => {
  Object.assign(config.mercadoLivre, { accessToken: '', refreshToken: '', mattWord: '', mattTool: '' });
  const info = await lerLinkDoML('https://produto.mercadolivre.com.br/MLB-3456789012-furadeira-bosch-650w-_JM');
  assert.equal(info.anuncio, 'MLB3456789012');
  assert.equal(info.titulo, 'Furadeira bosch 650w');
  assert.throws(() => ofertaColada({ ...info, preco: '' }), /preço/);
  assert.throws(() => ofertaColada({ ...info, preco: '100', precoOriginal: '90' }), /maior/);
  await assert.rejects(lerLinkDoML('https://exemplo.com/x'), /não é do Mercado Livre/);
  assert.throws(() => ofertaColada({ ...info, preco: '100' }), /não é de afiliado/);
  config.mercadoLivre.mattWord = 'meu';
  assert.match(ofertaColada({ ...info, preco: '100' }).link, /matt_word=meu/);
  config.mercadoLivre.mattWord = '';
});
