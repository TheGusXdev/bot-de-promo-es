import { exec } from 'node:child_process';
import { config, migrarConfig } from './config.js';
import { Bot } from './bot/motor.js';

/**
 * Ponto de partida.
 * - Normal: abre o painel no navegador (http://localhost:3000) e conecta o WhatsApp.
 * - RUN_ONCE=true (npm run teste-seco): só faz uma rodada em modo teste, sem painel.
 */
async function main() {
  if (config.rodarUmaVez) {
    config.dryRun = true;
    const bot = new Bot({ whatsapp: null });
    await bot.rodada();
    await bot.enviarTudoEmModoTeste();
    process.exit(0);
  }

  migrarConfig();
  const { ConexaoWhatsApp } = await import('./whatsapp/conexao.js');
  const { iniciarPainel } = await import('./painel/servidor.js');

  const whatsapp = new ConexaoWhatsApp();
  const bot = new Bot({ whatsapp });

  await iniciarPainel({ bot, whatsapp, porta: config.painelPorta });
  const url = `http://localhost:${config.painelPorta}`;
  console.log(`\n✅ Painel aberto em ${url}  (deixe esta janela aberta; fechar = desligar o bot)\n`);
  if (process.env.ABRIR_NAVEGADOR !== 'false') abrirNavegador(url);

  // Já tinha conectado antes? Reconecta sozinho.
  if (whatsapp.temSessaoSalva()) await whatsapp.iniciar();
  // Estava ligado quando fechou? Volta a rodar.
  if (config.botLigado) bot.ligar();
}

function abrirNavegador(url) {
  const comando =
    process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(comando, () => {});
}

main().catch((erro) => {
  console.error('[bot] erro fatal:', erro.message);
  process.exit(1);
});
