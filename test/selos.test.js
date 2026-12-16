import test from 'node:test';
import assert from 'node:assert/strict';
import { gerarSelos } from '../src/bot/selos.js';

test('selos automáticos a partir dos dados da oferta', () => {
  const selos = gerarSelos(
    { preco: 90, freteGratis: true, full: true, lojaOficial: true, loja: 'Mercado Livre', vendidos: 15300, nota: 4.76, cupom: 'BEMVINDO' },
    { menorPrecoAnterior: 100 },
  );
  assert.deepEqual(selos, [
    '📉 Menor preço que já vimos',
    '🎟️ Use o cupom BEMVINDO',
    '🚚 Frete grátis',
    '⚡ Enviado pelo FULL (chega rápido)',
    '🏅 Loja oficial',
    '🔥 +15 mil vendidos',
    '⭐ Nota 4,8',
  ]);
});

test('sem dados, sem selos; preço igual ao menor não ganha selo', () => {
  assert.deepEqual(gerarSelos({ preco: 100, vendidos: 50, nota: 4.2 }, { menorPrecoAnterior: 100 }), []);
  assert.deepEqual(gerarSelos({ preco: 100, lojaOficial: true, loja: 'Loja Oficial do ML' }), ['🏅 Loja oficial']); // a loja no anúncio agora é só "Mercado Livre"
});
