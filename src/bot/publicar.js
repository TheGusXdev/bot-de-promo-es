// Publica um post nos destinos: o canal principal do WhatsApp, os outros
// canais/grupos do WhatsApp e os chats do Telegram. Cada destino pode ter
// temas (ex.: só Informática): a oferta vai só para os destinos que combinam.
import { config } from '../config.js';
import { gravarLog } from '../sistema/log.js';
import { fotoComMarca } from './marca.js';
import { enviarTelegram } from './telegram.js';
import { combinaComDestino } from './temas.js';
import { numeros, PRINCIPAL } from '../whatsapp/numeros.js';

/** A conexão do WhatsApp que posta neste destino (o número escolhido para ele). */
function conexaoDo(destino, whatsapp) {
  if (!destino.numero || destino.numero === PRINCIPAL) return whatsapp ?? numeros.principal;
  return numeros.conexao(destino.numero);
}
const pronto = (destino, whatsapp) => destino.tipo === 'telegram' || conexaoDo(destino, whatsapp)?.estado === 'conectado';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/** Todos os destinos ligados: [{ tipo, id, nome, filtro, marca }]. */
export function destinos() {
  const lista = [];
  if (config.canalJid) {
    lista.push({
      tipo: 'whatsapp', id: config.canalJid, nome: config.canalNome || 'Canal principal',
      filtro: config.canalFiltro ?? {}, marca: config.canalFiltro?.marca !== false, principal: true,
    });
  }
  for (const d of Array.isArray(config.destinos) ? config.destinos : []) {
    if (!d?.id || d.ativo === false) continue;
    if (d.tipo === 'whatsapp' && d.id === config.canalJid) continue;
    if (d.tipo === 'telegram' && (!config.telegramToken || !config.telegramAtivo)) continue;
    if (!['whatsapp', 'telegram'].includes(d.tipo)) continue;
    lista.push({ tipo: d.tipo, id: d.id, nome: d.nome || d.id, filtro: d, marca: d.marca !== false, numero: d.tipo === 'whatsapp' ? d.numero || PRINCIPAL : undefined });
  }
  return lista;
}

/** Os destinos que combinam com a oferta (sem oferta = todos). */
export function destinosDaOferta(oferta, lista = destinos()) {
  return oferta ? lista.filter((d) => combinaComDestino(oferta, d.filtro)) : lista;
}

/** O que impede de postar agora (null = pode). */
export function problemaParaPostar(whatsapp, lista = destinos()) {
  if (!lista.length) return 'nenhum canal escolhido';
  if (!lista.some((d) => pronto(d, whatsapp))) return 'WhatsApp não está conectado';
  return null;
}

/**
 * Posta nos destinos. Entre um destino do WhatsApp e outro espera uns
 * segundos (anti-ban). Dá erro só se nenhum destino recebeu.
 * Devolve { enviados: [nomes], erros: [{ nome, erro }] }.
 */
export async function publicar(whatsapp, texto, imagem, { oferta, lista } = {}) {
  const alvos = lista ?? destinosDaOferta(oferta);
  if (!alvos.length) throw new Error(oferta ? 'Essa oferta não combina com os temas de nenhum destino.' : 'Escolha um canal primeiro.');
  let comMarca = imagem;
  if (imagem && config.marcaAtiva && alvos.some((d) => d.marca)) {
    try {
      comMarca = (await fotoComMarca(imagem)) ?? imagem;
    } catch (erro) {
      gravarLog('marca', `não deu para colocar a marca na foto: ${erro.message}`, 'erro');
    }
  }
  const enviados = [];
  const erros = [];
  const usados = new Set(); // números que já postaram agora (cada um espera entre um destino e outro)
  for (const d of alvos) {
    const foto = d.marca ? comMarca : imagem;
    try {
      if (d.tipo === 'whatsapp') {
        const conexao = conexaoDo(d, whatsapp);
        if (!conexao) throw new Error('o número escolhido para este destino foi removido.');
        if (conexao.estado !== 'conectado') throw new Error(`${numeros.nome(d.numero)} não está conectado.`);
        if (usados.has(conexao)) await esperar(2000 + Math.random() * 3000);
        await conexao.enviarParaCanal(d.id, texto, foto);
        usados.add(conexao);
      } else {
        await enviarTelegram(d.id, texto, foto);
      }
      enviados.push(d.nome);
    } catch (erro) {
      erros.push({ nome: d.nome, erro: erro.message });
      gravarLog('envio', `${d.nome}: ${erro.message}`, 'erro');
    }
  }
  if (!enviados.length) throw new Error(erros.map((e) => `${e.nome}: ${e.erro}`).join(' · '));
  return { enviados, erros };
}
