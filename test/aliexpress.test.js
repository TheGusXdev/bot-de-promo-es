import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { assinar, montarOferta } from '../src/lojas/aliexpress.js';

test('AliExpress: assinatura MD5 com parâmetros em ordem e secret nas pontas', () => {
  const esperado = crypto.createHash('md5').update('SEGa1b2c3SEG').digest('hex').toUpperCase();
  assert.equal(assinar({ c: '3', a: '1', b: '2', vazio: '' }, 'SEG'), esperado);
});

test('AliExpress: produto da API vira oferta com link de afiliado', () => {
  const o = montarOferta({
    product_id: 1005001, product_title: 'Fone Bluetooth', target_sale_price: '59.90',
    target_original_price: '119.80', discount: '50%', promotion_link: 'https://s.click.aliexpress.com/e/_abc',
    product_main_image_url: 'https://img/x.jpg', lastest_volume: 1200, evaluate_rate: '96.0%', shop_name: 'Loja X',
  });
  assert.equal(o.id, 'aliexpress:1005001');
  assert.equal(o.preco, 59.9);
  assert.equal(o.precoOriginal, 119.8);
  assert.equal(o.desconto, 50);
  assert.equal(o.link, 'https://s.click.aliexpress.com/e/_abc');
  assert.equal(o.nota, 4.8);
  assert.equal(o.loja, 'AliExpress · Loja X');
});

test('AliExpress: sem a API avançada, a busca sem palavra usa a busca normal', async () => {
  const { config } = await import('../src/config.js');
  const { buscarPorPalavra } = await import('../src/lojas/aliexpress.js');
  Object.assign(config.aliexpress, { appKey: 'k', appSecret: 's', trackingId: 'default' });
  const metodos = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (_url, { body }) => {
    const p = new URLSearchParams(body);
    metodos.push([p.get('method'), p.get('keywords')]);
    const json = p.get('method').includes('hotproduct')
      ? { error_response: { code: 'InsufficientPermission', msg: 'App does not have permission to access this api' } }
      : { aliexpress_affiliate_product_query_response: { resp_result: { resp_code: 200, result: { products: { product: [{ product_id: 1, product_title: 'X', target_sale_price: '10' }] } } } } };
    return { ok: true, json: async () => json };
  };
  try {
    const ofertas = await buscarPorPalavra('');
    assert.equal(ofertas.length, 1);
    assert.equal(metodos[0][0], 'aliexpress.affiliate.hotproduct.query');
    assert.equal(metodos[1][0], 'aliexpress.affiliate.product.query');
    assert.ok(metodos[1][1], 'usa uma categoria como palavra');
    await buscarPorPalavra('');
    assert.equal(metodos[2][0], 'aliexpress.affiliate.product.query'); // não tenta a avançada de novo
  } finally {
    globalThis.fetch = original;
  }
});
