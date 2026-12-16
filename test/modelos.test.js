import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { formatarMensagem, LINHAS_PADRAO } from '../src/bot/mensagem.js';
import { Modelos } from '../src/bot/modelos.js';

const oferta = { id: 'x', titulo: 'Fone JBL', link: 'https://l', loja: 'Loja X', preco: 100, precoOriginal: 200, desconto: 50 };

test('Modelo: linha com campo vazio some e brancos repetidos viram um', () => {
  const t = formatarMensagem({ ...oferta, precoOriginal: undefined }, {
    chamadas: ['OFERTA'],
    linhas: ['', '🔔 {TITULO}', '', '', 'DE {PRECO_DE}', 'POR {PRECO}', '', '{AVISOS}', '', '{LINK}', ''],
  });
  assert.equal(t, '🔔 Fone JBL\n\nPOR R$ 100,00\n\nhttps://l');
});

test('Modelo: linhas em outra ordem e texto livre', () => {
  const t = formatarMensagem(oferta, { chamadas: ['OFERTA'], linhas: ['{LINK}', 'Só hoje: {DESCONTO}% OFF na {LOJA}!'] });
  assert.equal(t, 'https://l\nSó hoje: 50% OFF na Loja X!');
});

test('Modelos: padrão fixo, salvar, usar, renomear e excluir', () => {
  const m = new Modelos(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pz-')), 'modelos.json'));
  assert.equal(m.ativo, 'padrao');
  assert.deepEqual(m.linhasAtivas, LINHAS_PADRAO);
  assert.throws(() => m.salvar({ nome: 'Sem link', linhas: ['{TITULO}'] }), /Link/);
  assert.throws(() => m.excluir('padrao'));
  const id = m.salvar({ nome: 'Meu', linhas: ['{TITULO}', '{LINK}'] });
  m.usar(id);
  m.renomear(id, 'Meu modelo');
  const relido = new Modelos(m.arquivo);
  assert.equal(relido.ativo, id);
  assert.deepEqual(relido.linhasAtivas, ['{TITULO}', '{LINK}']);
  assert.equal(relido.pegar(id).nome, 'Meu modelo');
  relido.excluir(id);
  assert.equal(relido.ativo, 'padrao');
});
