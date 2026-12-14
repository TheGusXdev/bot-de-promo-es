import makeWASocket, { DisconnectReason, useMultiFileAuthState, fetchLatestBaileysVersion } from 'baileys';
import qrcode from 'qrcode-terminal';
import pino from 'pino';

/**
 * Conecta no WhatsApp usando o Baileys (biblioteca NÃO oficial que imita o WhatsApp Web).
 *
 * Na primeira vez aparece um QR Code no terminal: abra o WhatsApp do número do bot >
 * Aparelhos conectados > Conectar um aparelho, e leia o QR. A sessão fica salva na
 * pasta ./auth e nas próximas vezes conecta sozinho.
 *
 * ⚠️ Use um número dedicado ao bot. Automação não oficial pode levar a bloqueio do número.
 */
export function conectarWhatsApp({ pastaSessao = 'auth' } = {}) {
  return new Promise(async (resolve, reject) => {
    let resolvido = false;

    const iniciar = async () => {
      const { state, saveCreds } = await useMultiFileAuthState(pastaSessao);
      const { version } = await fetchLatestBaileysVersion();

      const sock = makeWASocket({
        version,
        auth: state,
        logger: pino({ level: 'warn' }),
        browser: ['Bot de Promoções', 'Chrome', '1.0'],
        markOnlineOnConnect: false,
      });

      sock.ev.on('creds.update', saveCreds);

      sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
        if (qr) {
          console.log('\n[whatsapp] Leia o QR Code abaixo com o WhatsApp do número do bot:\n');
          qrcode.generate(qr, { small: true });
        }

        if (connection === 'open') {
          console.log('[whatsapp] conectado!');
          if (!resolvido) {
            resolvido = true;
            resolve(sock);
          }
        }

        if (connection === 'close') {
          const codigo = lastDisconnect?.error?.output?.statusCode;
          if (codigo === DisconnectReason.loggedOut) {
            const erro = new Error('Sessão desconectada pelo celular. Apague a pasta "auth" e leia o QR de novo.');
            if (!resolvido) reject(erro);
            else console.error('[whatsapp]', erro.message);
            return;
          }
          console.warn(`[whatsapp] conexão caiu (código ${codigo}), reconectando...`);
          iniciar().catch((e) => console.error('[whatsapp] falha ao reconectar:', e.message));
        }
      });
    };

    iniciar().catch(reject);
  });
}

/** Envia a oferta para o canal: com imagem quando houver, senão só texto. */
export async function enviarParaCanal(sock, canalJid, texto, imagem) {
  if (imagem) {
    try {
      return await sock.sendMessage(canalJid, { image: { url: imagem }, caption: texto });
    } catch (erro) {
      console.warn('[whatsapp] falhou ao enviar com imagem, mandando só texto:', erro.message);
    }
  }
  return sock.sendMessage(canalJid, { text: texto });
}
