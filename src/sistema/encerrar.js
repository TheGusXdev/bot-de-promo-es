// Encerrar o PromoBotGT: pelo painel, pela janela (tecla Q / Ctrl+C) ou fechando a janela no X.
// Se "desconectar ao encerrar" estiver ligado, o WhatsApp sai do aparelho (some de
// "Aparelhos conectados" no celular) e na próxima vez é preciso ler o QR Code de novo.

import { config } from '../config.js';
import { gravarLog } from './log.js';

let app = null;
let encerrando = false;

export function prepararEncerramento({ bot, whatsapp }) {
  app = { bot, whatsapp };
  // Janela fechada no X (Windows), terminal fechado ou sistema desligando.
  for (const sinal of ['SIGHUP', 'SIGTERM', 'SIGBREAK']) {
    process.on(sinal, () => encerrar({ desconectar: config.desconectarAoFechar, motivo: 'janela fechada' }));
  }
}

/** Para o bot, desconecta o WhatsApp se pedido, e fecha o programa. */
export async function encerrar({ desconectar = config.desconectarAoFechar, motivo = 'pedido' } = {}) {
  if (encerrando) return;
  encerrando = true;
  gravarLog('sistema', `Encerrando (${motivo})${desconectar ? ' e desconectando o WhatsApp' : ''}.`);
  try {
    app?.bot?.parar?.();
    if (app?.whatsapp) {
      // O Windows dá poucos segundos quando a janela é fechada: não espera mais que 4 s.
      const sair = desconectar ? app.whatsapp.sair() : app.whatsapp.fechar?.();
      await Promise.race([sair, new Promise((r) => setTimeout(r, 4000))]);
    }
  } catch (e) {
    gravarLog('sistema', `Erro ao encerrar: ${e.message}`, 'erro');
  }
  process.exit(0);
}
