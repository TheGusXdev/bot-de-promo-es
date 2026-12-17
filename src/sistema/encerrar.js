// Encerrar o PromoBotGT: pelo painel, pela janela (tecla Q / Ctrl+C) ou fechando a janela no X.
// Se "desconectar ao encerrar" estiver ligado, o WhatsApp sai do aparelho (some de
// "Aparelhos conectados" no celular) e na próxima vez é preciso ler o QR Code de novo.

import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { gravarLog } from './log.js';
import { numeros } from '../whatsapp/numeros.js';

// Marca que a pessoa escolheu "encerrar mantendo o WhatsApp conectado".
const MANTER = path.join('data', 'manter-whatsapp');

let app = null;
let encerrando = false;

export function prepararEncerramento({ bot, whatsapp }) {
  app = { bot, whatsapp };
  // A última vez não conseguiu desconectar (ex.: janela fechada sem internet)? Termina agora.
  const manter = fs.existsSync(MANTER);
  fs.rmSync(MANTER, { force: true });
  if (config.desconectarAoFechar && !manter && (whatsapp.temSessaoSalva() || numeros.temSessaoExtra())) {
    gravarLog('sistema', 'Terminando de desconectar o WhatsApp da última vez.');
    if (whatsapp.temSessaoSalva()) whatsapp.sair().catch(() => {});
    numeros.sairExtras().catch(() => {});
    return { limpouSessaoAntiga: true };
  }
  return { limpouSessaoAntiga: false };
}

function registrarSinais() {
  // Janela fechada no X (Windows), terminal fechado ou sistema desligando.
  for (const sinal of ['SIGHUP', 'SIGTERM', 'SIGBREAK']) {
    process.on(sinal, () => encerrar({ desconectar: config.desconectarAoFechar, motivo: 'janela fechada' }));
  }
}
registrarSinais();

/** Para o bot, desconecta o WhatsApp se pedido, e fecha o programa. */
export async function encerrar({ desconectar = config.desconectarAoFechar, motivo = 'pedido', codigo = 0 } = {}) {
  if (encerrando) return;
  encerrando = true;
  gravarLog('sistema', `Encerrando (${motivo})${desconectar ? ' e desconectando o WhatsApp' : ''}.`);
  try {
    app?.bot?.parar?.();
    if (!desconectar) {
      fs.mkdirSync('data', { recursive: true });
      fs.writeFileSync(MANTER, '');
    } else if (app?.whatsapp) {
      // Fechando a janela no X, o Windows dá só uns 5 s; pelo painel ou pela tecla Q dá para esperar mais.
      const limite = motivo === 'janela fechada' ? 4500 : 12000;
      await Promise.race([
        Promise.all([app.whatsapp.sair({ espera: limite - 4000 }), numeros.sairExtras({ espera: limite - 4000 })]),
        new Promise((r) => setTimeout(r, limite)),
      ]);
    }
  } catch (e) {
    gravarLog('sistema', `Erro ao encerrar: ${e.message}`, 'erro');
  }
  process.exit(codigo); // 3 = reabrir (depois de atualizar)
}
