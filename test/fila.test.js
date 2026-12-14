import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { FilaAprovacao } from '../src/bot/fila.js';
import { validarLinkAfiliado, linkAfiliadoAutomatico } from '../src/lojas/mercadolivre.js';
import { config } from '../src/config.js';

test('fila guarda, não duplica e remove', () => {
  const f = new FilaAprovacao(path.join(os.tmpdir(), `fila-${Date.now()}.json`));
  assert.equal(f.adicionar({ id: 'ml:1', titulo: 'A' }, 'texto'), true);
  assert.equal(f.adicionar({ id: 'ml:1', titulo: 'A' }, 'texto'), false);
  assert.equal(f.itens.length, 1);
  f.remover('ml:1');
  assert.equal(f.itens.length, 0);
});

test('fila descarta ofertas com mais de 24 h', () => {
  const f = new FilaAprovacao(path.join(os.tmpdir(), `fila2-${Date.now()}.json`));
  f.adicionar({ id: 'ml:2' }, 't');
  f.limparVencidos(Date.now() + 25 * 3600 * 1000);
  assert.equal(f.itens.length, 0);
});

test('link de afiliado: aceita só Mercado Livre', () => {
  assert.equal(validarLinkAfiliado(' https://mercadolivre.com/sec/1AbC2d '), 'https://mercadolivre.com/sec/1AbC2d');
  assert.ok(validarLinkAfiliado('https://www.mercadolivre.com.br/social/fulano?matt_word=x'));
  assert.throws(() => validarLinkAfiliado('https://evil.com/mercadolivre.com'));
  assert.throws(() => validarLinkAfiliado('mercadolivre.com/sec/abc'));
});

test('modo automático coloca matt_word e matt_tool no link', () => {
  config.mercadoLivre.mattWord = 'gustavo';
  config.mercadoLivre.mattTool = '123';
  const link = linkAfiliadoAutomatico('https://produto.mercadolivre.com.br/MLB-1-x?foo=1');
  assert.equal(link, 'https://produto.mercadolivre.com.br/MLB-1-x?foo=1&matt_word=gustavo&matt_tool=123');
});
