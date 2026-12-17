import { test } from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../src/config.js';
import { numeros } from '../src/whatsapp/numeros.js';
import { publicar, problemaParaPostar } from '../src/bot/publicar.js';

const falsa = (nome, estado = 'conectado') => ({ nome, estado, enviados: [], async enviarParaCanal(id) { this.enviados.push(id); } });

test('vários números: cada destino posta pelo número escolhido', async () => {
  const principal = falsa('principal');
  const extra = falsa('extra');
  const desligado = falsa('desligado', 'desligado');
  numeros.principal = principal;
  numeros.extras.set('n1', { id: 'n1', nome: 'Número 2', conexao: extra });
  numeros.extras.set('n2', { id: 'n2', nome: 'Número 3', conexao: desligado });
  config.marcaAtiva = false;
  const lista = [
    { tipo: 'whatsapp', id: 'canal@newsletter', nome: 'Canal' },
    { tipo: 'whatsapp', id: 'g1@g.us', nome: 'Grupo 1', numero: 'n1' },
    { tipo: 'whatsapp', id: 'g2@g.us', nome: 'Grupo 2', numero: 'n2' },
  ];
  const r = await publicar(principal, 'oi', null, { lista });
  assert.deepEqual(principal.enviados, ['canal@newsletter']);
  assert.deepEqual(extra.enviados, ['g1@g.us']);
  assert.deepEqual(r.enviados, ['Canal', 'Grupo 1']);
  assert.match(r.erros[0].erro, /Número 3 não está conectado/);

  // Principal desconectado, mas o extra está: ainda dá para postar.
  principal.estado = 'desligado';
  assert.equal(problemaParaPostar(principal, lista), null);
  extra.estado = 'desligado';
  assert.equal(problemaParaPostar(principal, lista), 'WhatsApp não está conectado');
  numeros.extras.clear();
});
