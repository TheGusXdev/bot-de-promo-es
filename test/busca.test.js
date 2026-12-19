import { test } from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../src/config.js';
import { termosDaRodada } from '../src/bot/motor.js';
import { TEMAS } from '../src/bot/temas.js';

const destino = (temas) => ({ filtro: { temas, palavras: [] } });

test('busca inteligente: só os temas dos canais e grupos', () => {
  Object.assign(config, { buscaInteligente: true, buscaModo: 'tudo' });
  const termos = termosDaRodada([destino(['games']), destino(['beleza'])], 0);
  const permitidos = [...TEMAS.games.termos, ...TEMAS.beleza.termos];
  assert.ok(termos.length > 0);
  assert.ok(termos.every((t) => permitidos.includes(t)), termos.join(', '));
});

test('busca inteligente: destino que recebe de tudo faz buscar de tudo', () => {
  Object.assign(config, { buscaInteligente: true, buscaModo: 'tudo' });
  const avisos = [];
  const termos = termosDaRodada([destino(['games']), destino([])], 0, (t) => avisos.push(t));
  assert.ok(termos.length > 3);
  assert.match(avisos[0], /de tudo/);
});

test('só o que eu escolher: categorias marcadas + palavras-chave', () => {
  Object.assign(config, { buscaInteligente: false, buscaModo: 'palavras', palavrasChave: ['lego star wars'], buscaTemas: ['pet'] });
  const termos = termosDaRodada([destino([])], 0);
  assert.ok(termos.includes('lego star wars'));
  assert.ok(termos.some((t) => TEMAS.pet.termos.includes(t)));
  Object.assign(config, { buscaModo: 'tudo', palavrasChave: [], buscaTemas: [] });
});
