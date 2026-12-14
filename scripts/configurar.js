/**
 * Assistente de configuração: faz algumas perguntas e preenche o arquivo .env.
 * Também conecta o WhatsApp (QR Code) e descobre o ID do canal, se você quiser.
 *
 * Uso: npm run configurar   (os instaladores já chamam isto)
 */
import fs from 'node:fs';
import readline from 'node:readline';
import { definirVariavel, lerVariavel } from '../src/env-arquivo.js';

const ARQUIVO = '.env';
if (!fs.existsSync(ARQUIVO)) fs.copyFileSync('.env.example', ARQUIVO);
let env = fs.readFileSync(ARQUIVO, 'utf8');

// Lê as respostas linha a linha (funciona digitando ou colando várias de uma vez).
const rl = readline.createInterface({ input: process.stdin });
const linhas = [];
let esperando = null;
rl.on('line', (l) => (esperando ? (esperando(l), (esperando = null)) : linhas.push(l)));
rl.on('close', () => esperando?.(''));
const lerLinha = () => (linhas.length ? Promise.resolve(linhas.shift()) : new Promise((r) => (esperando = r)));

const perguntar = async (texto, padrao) => {
  process.stdout.write(`${texto}${padrao ? ` [${padrao}]` : ''}: `);
  const resposta = (await lerLinha()).trim();
  return resposta || padrao || '';
};
const simOuNao = async (texto, padrao = 'n') =>
  (await perguntar(`${texto} (s/n)`, padrao)).toLowerCase().startsWith('s');

console.log('\n=== Configuração do Bot de Promoções ===');
console.log('Aperte Enter para manter o valor entre colchetes.\n');

env = definirVariavel(env, 'PALAVRAS_CHAVE',
  await perguntar('O que buscar nas lojas? (separe por vírgula)', lerVariavel(env, 'PALAVRAS_CHAVE')));
env = definirVariavel(env, 'DESCONTO_MINIMO',
  await perguntar('Desconto mínimo em % para publicar', lerVariavel(env, 'DESCONTO_MINIMO')));
env = definirVariavel(env, 'INTERVALO_MINUTOS',
  await perguntar('Buscar promoções a cada quantos minutos', lerVariavel(env, 'INTERVALO_MINUTOS')));

if (await simOuNao('\nVocê já tem o App ID e o Secret da Shopee (afiliado)?')) {
  env = definirVariavel(env, 'SHOPEE_APP_ID', await perguntar('SHOPEE_APP_ID', lerVariavel(env, 'SHOPEE_APP_ID')));
  env = definirVariavel(env, 'SHOPEE_SECRET', await perguntar('SHOPEE_SECRET', lerVariavel(env, 'SHOPEE_SECRET')));
  env = definirVariavel(env, 'FONTES', 'shopee');
} else {
  console.log('Tudo bem: por enquanto o bot usa ofertas de EXEMPLO. Rode este assistente de novo quando tiver.');
}

fs.writeFileSync(ARQUIVO, env);

if (await simOuNao('\nQuer conectar o WhatsApp do bot agora? (precisa do celular do número do bot)')) {
  const link = await perguntar('Cole o link do seu canal (ex.: https://whatsapp.com/channel/0029Va...)');
  rl.close();
  if (link) {
    const { conectarWhatsApp } = await import('../src/whatsapp.js');
    const { descobrirCanal } = await import('../src/canal.js');
    console.log('\nNo celular: Configurações > Aparelhos conectados > Conectar um aparelho, e leia o QR abaixo.');
    const sock = await conectarWhatsApp();
    try {
      const canal = await descobrirCanal(sock, link);
      env = definirVariavel(env, 'WHATSAPP_CHANNEL_JID', canal.id);
      env = definirVariavel(env, 'DRY_RUN', 'false');
      fs.writeFileSync(ARQUIVO, env);
      console.log(`\n✅ Canal "${canal.nome}" configurado. O bot vai publicar de verdade.`);
    } catch (erro) {
      console.error(`\n❌ Não consegui achar o canal: ${erro.message}`);
      console.error('Confira o link e rode o instalador (ou "npm run configurar") de novo.');
    }
  }
} else {
  rl.close();
  console.log('\nOk. O bot fica em MODO TESTE (só mostra as mensagens na tela, não envia).');
}

console.log('\nConfiguração salva no arquivo .env.');
console.log('Para ligar o bot: dê dois cliques em "iniciar.bat" (Windows) ou rode ./iniciar.sh (Mac/Linux).\n');
process.exit(0);
