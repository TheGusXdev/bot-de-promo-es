import { exec } from 'node:child_process';
import { inspect } from 'node:util';
import { gravarLog } from './sistema/log.js';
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
  // A janela preta fica limpa: só esta mensagem. O resto vai para o painel e para data/logs.
  process.stdout.write(
    `\n  ⚡ PromoZap aberto em ${url}\n\n` +
      '  Deixe esta janela aberta (fechar = desligar o PromoZap).\n' +
      '  Os logs ficam no painel, em Configurações › Logs.\n\n',
  );
  silenciarConsole();
  if (process.env.ABRIR_NAVEGADOR !== 'false') abrirNavegador(url);

  // Já tinha conectado antes? Reconecta sozinho.
  if (whatsapp.temSessaoSalva()) await whatsapp.iniciar();
  // Estava ligado quando fechou? Volta a rodar.
  if (config.botEstado === 'ligado') bot.ligar();
  else if (config.botEstado === 'pausado') bot.pausado = true;
}

function abrirNavegador(url) {
  const comando =
    process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(comando, () => {});
}

/** Qualquer coisa que as bibliotecas escreverem no console vai para o arquivo de log. */
function silenciarConsole() {
  for (const metodo of ['log', 'info', 'warn', 'error', 'debug', 'trace']) {
    console[metodo] = (...partes) =>
      gravarLog('sistema', partes.map((p) => (p instanceof Error ? p.message : typeof p === 'string' ? p : inspect(p, { depth: 1 }))).join(' '),
        metodo === 'error' ? 'erro' : 'info');
  }
}

main().catch((erro) => {
  gravarLog('sistema', `erro fatal: ${erro.message}`, 'erro');
  process.stderr.write(`\n  ❌ O PromoZap parou: ${erro.message}\n`);
  process.exit(1);
});
