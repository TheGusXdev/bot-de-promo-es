/**
 * Descobre o ID (JID) do seu Canal do WhatsApp a partir do link de convite.
 *
 * Uso:  npm run descobrir-canal -- https://whatsapp.com/channel/0029Va...
 *
 * O número conectado precisa ser ADMIN do canal para conseguir publicar nele.
 */
import { conectarWhatsApp } from '../src/whatsapp.js';

const link = process.argv[2];
if (!link) {
  console.error('Uso: npm run descobrir-canal -- <link do canal>');
  process.exit(1);
}
const codigo = link.trim().replace(/\/+$/, '').split('/').pop();

const sock = await conectarWhatsApp();
try {
  const meta = await sock.newsletterMetadata('invite', codigo);
  if (!meta) throw new Error('Canal não encontrado. Confira o link.');
  console.log(`\nCanal: ${meta.name}`);
  console.log(`JID:   ${meta.id}`);
  console.log(`\nColoque no .env:\nWHATSAPP_CHANNEL_JID=${meta.id}\n`);
} catch (erro) {
  console.error('Erro:', erro.message);
}
process.exit(0);
