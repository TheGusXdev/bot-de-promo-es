import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FilaEnvio } from '../src/bot/programadas.js';

const nova = () => new FilaEnvio(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pz-')), 'programadas.json'));
const of = (id) => ({ id, titulo: id });

test('Fila de envio: entra no fim, aprovada entra no começo, sem repetir', () => {
  const f = nova();
  assert.ok(f.adicionar(of('a'), 'A'));
  assert.ok(f.adicionar(of('b'), 'B'));
  assert.equal(f.adicionar(of('a'), 'A'), false);
  f.adicionar(of('c'), 'C', { noComeco: true });
  assert.deepEqual(f.itens.map((i) => i.id), ['c', 'a', 'b']);
});

test('Fila de envio: reordenar, editar e remover (e salva no arquivo)', () => {
  const f = nova();
  ['a', 'b', 'c'].forEach((id) => f.adicionar(of(id), id));
  f.reordenar(['c', 'a']);
  assert.deepEqual(f.itens.map((i) => i.id), ['c', 'a', 'b']);
  f.editarTexto('a', '  novo texto ');
  assert.equal(f.pegar('a').texto, 'novo texto');
  assert.throws(() => f.editarTexto('a', '   '));
  f.remover('c');
  const relida = new FilaEnvio(f.arquivo);
  assert.deepEqual(relida.itens.map((i) => i.id), ['a', 'b']);
  assert.equal(relida.pegar('a').editado, true);
});

test('Fila de envio: oferta com mais de 24 h sai sozinha', () => {
  const f = nova();
  f.adicionar(of('velha'), 'x');
  f.itens[0].criadoEm = Date.now() - 25 * 3600 * 1000;
  f.limparVencidos();
  assert.equal(f.tamanho, 0);
});
