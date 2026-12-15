import test from 'node:test';
import assert from 'node:assert/strict';
import { termosDeTudo, CATEGORIAS } from '../src/bot/categorias.js';
import { filtrarOfertas } from '../src/bot/filtro.js';

test('Busca de tudo: destaques + categorias diferentes a cada rodada', () => {
  const r1 = termosDeTudo(0);
  const r2 = termosDeTudo(1);
  assert.equal(r1[0], '');
  assert.equal(r1.length, 5);
  assert.ok(r1.slice(1).every((t) => CATEGORIAS.includes(t)));
  assert.notDeepEqual(r1.slice(1), r2.slice(1));
});

test('Filtro alterna entre lojas e categorias', () => {
  const o = (id, termo, desconto) => ({ id, termo, desconto, titulo: id, link: 'https://x', preco: 10 });
  const ofertas = [
    o('shopee:1', 'celular', 90), o('shopee:2', 'celular', 80), o('shopee:3', 'celular', 70),
    o('aliexpress:1', 'pet', 30), o('mercadolivre:1', 'tenis', 25),
  ];
  const cfg = { descontoMinimo: 0, precoMaximo: 0, naoRepetirHoras: 1, maxPorRodada: 3 };
  const ids = filtrarOfertas(ofertas, cfg, null).map((x) => x.id.split(':')[0]);
  assert.deepEqual(ids.sort(), ['aliexpress', 'mercadolivre', 'shopee']);
});
