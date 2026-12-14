import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { filtrarOfertas } from '../src/bot/filtro.js';
import { formatarMensagem, escolherChamada } from '../src/bot/mensagem.js';
import { HistoricoEnvios } from '../src/bot/historico.js';

const opcoes = { descontoMinimo: 20, precoMaximo: 0, naoRepetirHoras: 72, maxPorRodada: 5 };
const oferta = (id, desconto, preco = 100) => ({ id, titulo: `Produto ${id}`, link: 'https://x', loja: 'L', preco, desconto });

test('remove desconto baixo, duplicados e ordena pelo maior desconto', () => {
  const r = filtrarOfertas([oferta('a', 10), oferta('b', 30), oferta('c', 50), oferta('b', 30)], opcoes);
  assert.deepEqual(r.map((o) => o.id), ['c', 'b']);
});

test('respeita preço máximo e limite por rodada', () => {
  const r = filtrarOfertas([oferta('a', 50, 500), oferta('b', 40), oferta('c', 30)], { ...opcoes, precoMaximo: 200, maxPorRodada: 1 });
  assert.deepEqual(r.map((o) => o.id), ['b']);
});

test('não repete oferta enviada recentemente', () => {
  const h = new HistoricoEnvios(path.join(os.tmpdir(), `hist-${Date.now()}.json`));
  h.registrar('a');
  const r = filtrarOfertas([oferta('a', 50), oferta('b', 40)], opcoes, h);
  assert.deepEqual(r.map((o) => o.id), ['b']);
});

test('mensagem no estilo chamada / ✅ / DE / 🔥POR parcelado / avisos / 🔗 / loja', () => {
  const t = formatarMensagem(
    {
      id: 'x', titulo: 'Lavadora Wap Ousada', marca: 'Wap', loja: 'Loja Oficial do ML', link: 'https://x',
      preco: 509, precoOriginal: 978, desconto: 48,
      parcelas: { quantidade: 8, valor: 63.63, semJuros: true },
      avisos: ['⚠ Oferta exclusiva Meli+'],
    },
    { chamadas: ['PREÇÃO {PARCELADO} NESSA {MARCA}'] },
  );
  assert.equal(
    t,
    [
      '*PREÇÃO PARCELADO NESSA WAP*', '',
      '✅ Lavadora Wap Ousada', '',
      'DE ~R$\u00a0978,00~',
      '🔥*POR R$\u00a0509,00* em até 8x de R$\u00a063,63 sem juros 🔥', '',
      '⚠ Oferta exclusiva Meli+', '',
      '🔗 https://x',
      'Loja Oficial do ML',
    ].join('\n'),
  );
});

test('chamada com marcador sem informação na oferta não é usada', () => {
  const chamadas = ['PREÇÃO NESSA {MARCA}', 'PARCELA EM {PARCELAS}', 'OFERTA IMPERDÍVEL'];
  assert.equal(escolherChamada({ id: 'a', desconto: 30 }, chamadas), 'OFERTA IMPERDÍVEL');
  assert.equal(escolherChamada({ id: 'a', marca: 'jbl' }, ['PREÇÃO NESSA {MARCA}']), 'PREÇÃO NESSA JBL');
  assert.equal(escolherChamada({ id: 'a' }, ['{DESCONTO}% OFF']), '');
});

test('sem preço antigo nem parcelas, mostra só o POR', () => {
  const t = formatarMensagem({ id: 'b', titulo: 'T', link: 'https://y', preco: 10, loja: 'Shopee' }, { chamadas: ['ACHADINHO'], rodape: '⚠ Preço pode mudar' });
  assert.ok(!t.includes('DE '));
  assert.match(t, /🔥\*POR R\$\s10,00\* 🔥/);
  assert.match(t, /⚠ Preço pode mudar\n\n🔗 https:\/\/y\nShopee$/);
});
