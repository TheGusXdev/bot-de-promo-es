import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { aplicarConf, exportarConf, lerConf } from '../src/sistema/conf-pessoal.js';

const pasta = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pzconf-'));

test('lerConf ignora vazios, comentários e campos do sistema', () => {
  const v = lerConf('# oi\nSHOPEE_APP_ID=123\nSHOPEE_SECRET=\nBOT_ESTADO=ligado\nCHAMADAS="A|B"\n');
  assert.deepEqual(v, { SHOPEE_APP_ID: '123', CHAMADAS: 'A|B' });
});

test('aplicarConf preenche o .env e respeita o que foi mudado pelo painel', () => {
  const d = pasta();
  const conf = path.join(d, 'promobotgt.conf'), env = path.join(d, '.env'), aplicado = path.join(d, 'data', 'a.json');
  fs.writeFileSync(env, 'SHOPEE_APP_ID=\nDESCONTO_MINIMO=0\n');
  fs.writeFileSync(conf, 'SHOPEE_APP_ID=111\nDESCONTO_MINIMO=10\n');
  assert.deepEqual(aplicarConf({ arquivos: [conf], env, aplicado }).aplicados, ['SHOPEE_APP_ID', 'DESCONTO_MINIMO']);
  assert.match(fs.readFileSync(env, 'utf8'), /SHOPEE_APP_ID=111/);

  // Mudou pelo painel: o conf não passa por cima.
  fs.writeFileSync(env, fs.readFileSync(env, 'utf8').replace('DESCONTO_MINIMO=10', 'DESCONTO_MINIMO=30'));
  assert.deepEqual(aplicarConf({ arquivos: [conf], env, aplicado }).aplicados, []);
  assert.match(fs.readFileSync(env, 'utf8'), /DESCONTO_MINIMO=30/);

  // Mudou no conf: passa a valer.
  fs.writeFileSync(conf, 'SHOPEE_APP_ID=111\nDESCONTO_MINIMO=15\n');
  assert.deepEqual(aplicarConf({ arquivos: [conf], env, aplicado }).aplicados, ['DESCONTO_MINIMO']);
  assert.match(fs.readFileSync(env, 'utf8'), /DESCONTO_MINIMO=15/);
});

test('exportarConf gera um arquivo que volta igual', () => {
  const d = pasta();
  const env = path.join(d, '.env'), destino = path.join(d, 'promobotgt.conf'), aplicado = path.join(d, 'a.json');
  fs.writeFileSync(env, 'SHOPEE_APP_ID=9\nSHOPEE_SECRET=s3\nMERCADOLIVRE_ACCESS_TOKEN=tok\n');
  exportarConf({ destino, env, aplicado });
  const v = lerConf(fs.readFileSync(destino, 'utf8'));
  assert.equal(v.SHOPEE_APP_ID, '9');
  assert.equal(v.SHOPEE_SECRET, 's3');
  assert.equal(v.MERCADOLIVRE_ACCESS_TOKEN, undefined); // token temporário não vai
});

test('salvarConf grava em todos os destinos', async () => {
  const { salvarConf } = await import('../src/sistema/conf-pessoal.js');
  const d = pasta();
  const env = path.join(d, '.env'), aplicado = path.join(d, 'a.json');
  fs.writeFileSync(env, 'ALIEXPRESS_APP_KEY=777\n');
  const destinos = [path.join(d, 'casa.conf'), path.join(d, 'pasta.conf')];
  salvarConf({ destinos, env, aplicado });
  for (const dst of destinos) assert.equal(lerConf(fs.readFileSync(dst, 'utf8')).ALIEXPRESS_APP_KEY, '777');
});
