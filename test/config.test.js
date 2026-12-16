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

test('migrarConfig: troca só os padrões antigos (desconto 20 e limite 5)', async () => {
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const { config, migrarConfig } = await import('../src/config.js');
  const arquivo = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pz-')), '.env');
  fs.writeFileSync(arquivo, 'DESCONTO_MINIMO=20\nMAX_POR_RODADA=8\n');
  const antes = { v: config.configVersao, d: config.descontoMinimo, m: config.maxPorRodada };
  Object.assign(config, { configVersao: 1, descontoMinimo: 20, maxPorRodada: 8 });
  migrarConfig(arquivo);
  const env = fs.readFileSync(arquivo, 'utf8');
  assert.match(env, /DESCONTO_MINIMO=0/);
  assert.match(env, /MAX_POR_RODADA=8/);
  assert.match(env, /CONFIG_VERSAO=3/);
  Object.assign(config, { configVersao: antes.v, descontoMinimo: antes.d, maxPorRodada: antes.m });
});

test('migrarConfig v3: lista antiga reordenada vira a lista nova; lista com chamada própria fica', async () => {
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const { config, migrarConfig } = await import('../src/config.js');
  const { CHAMADAS_ANTIGAS } = await import('../src/bot/mensagem.js');
  const antes = { v: config.configVersao, c: config.chamadas };
  const arquivo = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pz-')), '.env');
  fs.writeFileSync(arquivo, 'CHAMADAS=x\n');
  Object.assign(config, { configVersao: 2, chamadas: [CHAMADAS_ANTIGAS[3], CHAMADAS_ANTIGAS[0]] });
  migrarConfig(arquivo);
  assert.match(fs.readFileSync(arquivo, 'utf8'), /^CHAMADAS=$/m);
  Object.assign(config, { configVersao: 2, chamadas: ['MINHA CHAMADA', CHAMADAS_ANTIGAS[0]] });
  migrarConfig(arquivo);
  assert.deepEqual(config.chamadas, ['MINHA CHAMADA', CHAMADAS_ANTIGAS[0]]);
  Object.assign(config, { configVersao: antes.v, chamadas: antes.c });
});
