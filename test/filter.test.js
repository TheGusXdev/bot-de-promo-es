import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { filtrarOfertas } from '../src/filter.js';
import { formatarMensagem } from '../src/format.js';
import { HistoricoEnvios } from '../src/store.js';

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

test('mensagem mostra preço de/por e link', () => {
  const t = formatarMensagem({ ...oferta('a', 50), precoOriginal: 200 });
  assert.match(t, /De ~R\$\s?200,00~/);
  assert.match(t, /Por \*R\$\s?100,00\* \(50% OFF\)/);
  assert.match(t, /https:\/\/x/);
});
