import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { config, atualizarConfig, configPublica } from '../src/config.js';

test('atualizarConfig muda a memória e o arquivo .env', () => {
  const arquivo = path.join(os.tmpdir(), `env-${Date.now()}`);
  fs.writeFileSync(arquivo, 'DESCONTO_MINIMO=20\nOUTRA=1\n');
  atualizarConfig({ descontoMinimo: '35', palavrasChave: 'tv, celular ', shopeeSecret: 'abc', campoInvalido: 'x' }, arquivo);
  assert.equal(config.descontoMinimo, 35);
  assert.deepEqual(config.palavrasChave, ['tv', 'celular']);
  assert.equal(config.shopee.secret, 'abc');
  const texto = fs.readFileSync(arquivo, 'utf8');
  assert.match(texto, /^DESCONTO_MINIMO=35$/m);
  assert.match(texto, /^PALAVRAS_CHAVE=tv,celular$/m);
  assert.match(texto, /^OUTRA=1$/m);
  assert.ok(!('shopeeSecret' in configPublica()), 'segredo não aparece no painel');
});

test('atualizarConfig recusa número inválido', () => {
  const arquivo = path.join(os.tmpdir(), `env2-${Date.now()}`);
  assert.throws(() => atualizarConfig({ intervaloMinutos: 'abc' }, arquivo));
});
