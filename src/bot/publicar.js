// Publica um post nos destinos: o canal principal do WhatsApp, os outros
// canais/grupos do WhatsApp e os chats do Telegram. Cada destino pode ter
// temas (ex.: só Informática): a oferta vai só para os destinos que combinam.
import { config } from '../config.js';
import { gravarLog } from '../sistema/log.js';
import { fotoComMarca } from './marca.js';
import { enviarTelegram } from './telegram.js';
import { combinaComDestino } from './temas.js';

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
    if (d.tipo === 'telegram' && !config.telegramToken) continue;
    if (!['whatsapp', 'telegram'].includes(d.tipo)) continue;
    lista.push({ tipo: d.tipo, id: d.id, nome: d.nome || d.id, filtro: d, marca: d.marca !== false });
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
  if (lista.every((d) => d.tipo === 'whatsapp') && whatsapp?.estado !== 'conectado') return 'WhatsApp não está conectado';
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
  let ultimoWhats = false;
  for (const d of alvos) {
    const foto = d.marca ? comMarca : imagem;
    try {
      if (d.tipo === 'whatsapp') {
        if (whatsapp?.estado !== 'conectado') throw new Error('WhatsApp não está conectado.');
        if (ultimoWhats) await esperar(2000 + Math.random() * 3000);
        await whatsapp.enviarParaCanal(d.id, texto, foto);
        ultimoWhats = true;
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
