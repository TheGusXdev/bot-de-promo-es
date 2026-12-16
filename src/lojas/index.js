import { gravarLog } from '../sistema/log.js';
import * as exemplo from './exemplo.js';
import * as shopee from './shopee.js';
import * as mercadolivre from './mercadolivre.js';
import * as aliexpress from './aliexpress.js';

/**
 * Lojas disponíveis. Para adicionar uma loja nova, crie um arquivo nesta pasta que exporte:
 *   nome, titulo, configurada() e buscarPorPalavra(palavra)
 * (veja exemplo.js para o formato de cada oferta) e registre aqui.
 */
export const LOJAS = { shopee, aliexpress, mercadolivre, exemplo };

// Erro de rede do Node ("fetch failed") vira uma frase que dá para entender.
function erroAmigavel(erro, loja) {
  if (erro.name === 'TimeoutError') return new Error(`${loja.titulo} demorou demais para responder. Tente de novo.`);
  if (erro.message === 'fetch failed') return new Error(`Sem conexão com ${loja.titulo}. Confira a internet do computador.`);
  return erro;
}

/** Busca em todas as lojas marcadas, com todas as palavras-chave. Erros viram aviso no log. */
export async function buscarTodasAsOfertas(nomes, palavras, avisar = (t) => gravarLog('lojas', t, 'erro')) {
  const ofertas = [];
  for (const nome of nomes) {
    const loja = LOJAS[nome];
    if (!loja) {
      avisar(`Loja desconhecida "${nome}".`);
      continue;
    }
    if (!loja.configurada()) {
      avisar(`${loja.titulo}: chaves de afiliado não preenchidas, pulando.`);
      continue;
    }
    const termos = loja.soTeste ? [''] : palavras;
    for (const palavra of termos) {
      try {
        for (const o of await loja.buscarPorPalavra(palavra)) ofertas.push({ ...o, termo: palavra });
      } catch (erro) {
        avisar(`${loja.titulo}${palavra ? ` ("${palavra}")` : ''}: ${erroAmigavel(erro, loja).message}`);
      }
    }
  }
  return ofertas;
}

/** Teste de uma loja pelo painel: busca uma palavra e devolve as ofertas ou o erro. */
export async function testarLoja(nome, palavra) {
  const loja = LOJAS[nome];
  if (!loja) throw new Error('Loja desconhecida.');
  try {
    return await loja.buscarPorPalavra(palavra);
  } catch (erro) {
    throw erroAmigavel(erro, loja);
  }
}
