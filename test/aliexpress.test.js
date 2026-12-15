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
