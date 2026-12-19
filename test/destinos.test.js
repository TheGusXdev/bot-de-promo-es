import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';
import { dentroDoHorario, paraMinutos } from '../src/bot/horario.js';
import { paraHtml } from '../src/bot/telegram.js';
import { combinaComDestino, temasDaOferta, termosDosDestinos, girar } from '../src/bot/temas.js';
import { colarSelo, decodificar } from '../src/bot/marca.js';
import { paraLinhaJson } from '../src/config.js';

const as = (h, m) => new Date(2026, 0, 1, h, m);

test('horário de postar: janela normal e virando a noite', () => {
  assert.equal(paraMinutos('08:30'), 510);
  assert.equal(paraMinutos('25:00'), null);
  const dia = { ativo: true, inicio: '08:00', fim: '23:00' };
  assert.equal(dentroDoHorario(as(7, 59), dia), false);
  assert.equal(dentroDoHorario(as(8, 0), dia), true);
  assert.equal(dentroDoHorario(as(22, 59), dia), true);
  assert.equal(dentroDoHorario(as(23, 0), dia), false);
  const noite = { ativo: true, inicio: '18:00', fim: '02:00' };
  assert.equal(dentroDoHorario(as(1, 0), noite), true);
  assert.equal(dentroDoHorario(as(12, 0), noite), false);
  assert.equal(dentroDoHorario(as(3, 0), { ...dia, ativo: false }), true);
});

test('Telegram: negrito, riscado e itálico do WhatsApp viram HTML', () => {
  assert.equal(paraHtml('*Fone* de ~R$ 99~ por _R$ 49_ <oi>'), '<b>Fone</b> de <s>R$ 99</s> por <i>R$ 49</i> &lt;oi&gt;');
});

test('temas: cada oferta vai só para os destinos que combinam', () => {
  const notebook = { id: 'shopee:1', titulo: 'Notebook Lenovo IdeaPad 8GB SSD 256GB', desconto: 30 };
  const camiseta = { id: 'aliexpress:2', titulo: 'Camiseta Masculina Algodão Básica', desconto: 50 };
  const airfryer = { id: 'mercadolivre:3', titulo: 'Fritadeira Elétrica 4L', termo: 'air fryer', desconto: 10 };
  assert.ok(temasDaOferta(notebook).includes('informatica'));
  assert.ok(temasDaOferta(camiseta).includes('moda'));
  assert.ok(temasDaOferta(airfryer).includes('eletrodomesticos'));
  assert.deepEqual(temasDaOferta({ titulo: 'Jogo de Panelas Tramontina 10 peças' }), ['casa'], '"jogo de panelas" não é Games');
  assert.deepEqual(temasDaOferta({ titulo: 'Controle Remoto Universal' }), []);
  assert.ok(temasDaOferta({ titulo: 'Controle PS5 DualSense' }).includes('games'));

  const info = { temas: ['informatica'] };
  const roupa = { temas: ['moda'] };
  assert.equal(combinaComDestino(notebook, info), true);
  assert.equal(combinaComDestino(camiseta, info), false);
  assert.equal(combinaComDestino(camiseta, roupa), true);
  assert.equal(combinaComDestino(camiseta, {}), true, 'sem tema recebe de tudo');
  assert.equal(combinaComDestino(camiseta, { palavras: ['camiseta'] }), true);
  assert.equal(combinaComDestino(notebook, { lojas: ['aliexpress'] }), false);
  assert.equal(combinaComDestino(airfryer, { temas: ['eletrodomesticos'], descontoMinimo: 20 }), false);
});

test('temas: a busca ganha os termos dos destinos', () => {
  const termos = termosDosDestinos([{ temas: ['informatica'] }, { palavras: ['lego'] }]);
  assert.ok(termos.includes('notebook') && termos.includes('lego'));
  assert.equal(girar(termos, 0, 3).length, 3);
  assert.deepEqual(girar([], 1, 3), []);
});

test('marca na foto: cola o selo no canto escolhido', () => {
  const foto = { width: 200, height: 200, data: Buffer.alloc(200 * 200 * 4, 255) };
  const selo = new PNG({ width: 100, height: 40 });
  for (let i = 0; i < selo.data.length; i += 4) selo.data.set([255, 0, 0, 255], i);
  const saida = colarSelo(foto, selo, 'inferior-direito', 50);
  const img = decodificar(saida);
  const px = (x, y) => [...img.data.subarray((y * img.width + x) * 4, (y * img.width + x) * 4 + 3)];
  const [r, g] = px(180, 185);
  assert.ok(r > 200 && g < 60, 'canto inferior direito ficou vermelho');
  const [r2, g2] = px(10, 10);
  assert.ok(r2 > 200 && g2 > 200, 'canto superior esquerdo continua branco');
  assert.ok(jpeg.decode(saida).width === 200);
});

test('.env: lista de destinos numa linha só, sem # (que vira comentário)', () => {
  const linha = paraLinhaJson([{ nome: 'Canal #1', id: 'x' }]);
  assert.ok(!linha.includes('#'));
  assert.equal(JSON.parse(linha)[0].nome, 'Canal #1');
});
