/**
 * Descobre o ID (JID) do seu Canal do WhatsApp a partir do link de convite.
 *
 * Uso:  npm run descobrir-canal -- https://whatsapp.com/channel/0029Va...
 *
 * O número conectado precisa ser ADMIN do canal para conseguir publicar nele.
 * (O assistente "npm run configurar" já faz isso por você.)
 */
import { conectarWhatsApp } from '../src/whatsapp.js';
import { descobrirCanal } from '../src/canal.js';

const link = process.argv[2];
if (!link) {
  console.error('Uso: npm run descobrir-canal -- <link do canal>');
  process.exit(1);
}

const sock = await conectarWhatsApp();
try {
  const canal = await descobrirCanal(sock, link);
  console.log(`\nCanal: ${canal.nome}`);
  console.log(`JID:   ${canal.id}`);
  console.log(`\nColoque no .env:\nWHATSAPP_CHANNEL_JID=${canal.id}\n`);
} catch (erro) {
  console.error('Erro:', erro.message);
}
process.exit(0);
