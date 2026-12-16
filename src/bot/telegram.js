// Telegram: o mesmo post vai para canais/grupos do Telegram pelo bot da própria pessoa
// (criado no @BotFather). O bot precisa ser administrador do canal (ou membro do grupo).
import { config } from '../config.js';

const API = 'https://api.telegram.org';

/** Formatação do WhatsApp (*negrito*, _itálico_, ~riscado~) -> HTML do Telegram. */
export function paraHtml(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=$|[\s).,!?:;])/gm, '$1<b>$2</b>')
    .replace(/(^|[\s(])~([^~\n]+)~(?=$|[\s).,!?:;])/gm, '$1<s>$2</s>')
    .replace(/(^|[\s(])_([^_\n]+)_(?=$|[\s).,!?:;])/gm, '$1<i>$2</i>');
}

async function chamar(token, metodo, corpo) {
  const ehForm = corpo instanceof FormData;
  const resp = await fetch(`${API}/bot${token}/${metodo}`, {
    method: 'POST',
    headers: ehForm ? undefined : { 'Content-Type': 'application/json' },
    body: ehForm ? corpo : JSON.stringify(corpo),
    signal: AbortSignal.timeout(30000),
  });
  const dados = await resp.json().catch(() => ({}));
  if (!dados.ok) throw new Error(traduzir(dados.description || `HTTP ${resp.status}`));
  return dados.result;
}

function traduzir(erro) {
  if (/unauthorized/i.test(erro)) return 'token do bot inválido (confira no @BotFather)';
  if (/chat not found/i.test(erro)) return 'canal/grupo não encontrado (confira o @ ou o ID, e se o bot foi adicionado)';
  if (/not enough rights|administrator|kicked|not a member/i.test(erro)) return 'o bot não tem permissão: adicione ele como administrador do canal';
  return erro;
}

/** Posta em um chat. imagem: URL, Buffer (foto com a marca) ou nada. */
export async function enviarTelegram(chat, texto, imagem, token = config.telegramToken) {
  const html = paraHtml(texto);
  // Legenda de foto vai até 1024 letras; mais que isso, manda só o texto (com a prévia do link).
  if (imagem && html.length <= 1024) {
    if (Buffer.isBuffer(imagem)) {
      const form = new FormData();
      form.append('chat_id', chat);
      form.append('caption', html);
      form.append('parse_mode', 'HTML');
      form.append('photo', new Blob([imagem], { type: 'image/jpeg' }), 'oferta.jpg');
      return chamar(token, 'sendPhoto', form);
    }
    try {
      return await chamar(token, 'sendPhoto', { chat_id: chat, photo: imagem, caption: html, parse_mode: 'HTML' });
    } catch (erro) {
      if (/permiss|token|não encontrado/.test(erro.message)) throw erro; // foto ruim: tenta só o texto
    }
  }
  return chamar(token, 'sendMessage', { chat_id: chat, text: html, parse_mode: 'HTML' });
}

/** Confere o token e manda uma mensagem de teste para cada chat. */
export async function testarTelegram(token, chats) {
  const bot = await chamar(token, 'getMe', {});
  const resultados = [];
  for (const chat of chats) {
    try {
      await chamar(token, 'sendMessage', { chat_id: chat, text: '✅ Teste do PromoBotGT: se você está vendo isto, o bot consegue publicar aqui.' });
      resultados.push({ chat, ok: true });
    } catch (erro) {
      resultados.push({ chat, ok: false, erro: erro.message });
    }
  }
  return { bot: `@${bot.username}`, resultados };
}
