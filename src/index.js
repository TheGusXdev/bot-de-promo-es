import fs from 'node:fs';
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
  try {
    const { migrarAtalhoAntigo } = await import('./sistema/inicializacao.js');
    migrarAtalhoAntigo();
  } catch (e) {
    gravarLog('sistema', `Atalho do Windows: ${e.message}`, 'erro');
  }
  const { confPessoal, salvarConf } = await import('./sistema/conf-pessoal.js');
  if (confPessoal.aplicados.length) gravarLog('sistema', `promobotgt.conf: preencheu ${confPessoal.aplicados.join(', ')}`);
  // Garante que o promobotgt.conf existe e está em dia com o que já foi configurado.
  try {
    salvarConf();
  } catch (e) {
    gravarLog('sistema', `Não deu para salvar o promobotgt.conf: ${e.message}`, 'erro');
  }
  const { ConexaoWhatsApp } = await import('./whatsapp/conexao.js');
  const { iniciarPainel } = await import('./painel/servidor.js');

  const whatsapp = new ConexaoWhatsApp();
  const { numeros } = await import('./whatsapp/numeros.js');
  numeros.carregar(whatsapp); // números extras (cada um com o próprio QR Code)
  const bot = new Bot({ whatsapp });

  const url = `http://localhost:${config.painelPorta}`;
  try {
    await iniciarPainel({ bot, whatsapp, porta: config.painelPorta });
  } catch (erro) {
    // Já tem um PromoBotGT aberto nesta porta? Então só abre o painel dele.
    if (erro.code === 'EADDRINUSE' && (await promobotgtAberto(url))) {
      gravarLog('sistema', 'Já estava aberto: abrindo o painel da outra janela.');
      process.stdout.write('\n  O PromoBotGT já está aberto. Abrindo o painel...\n');
      if (process.env.ABRIR_NAVEGADOR !== 'false') abrirNavegador(url);
      setTimeout(() => process.exit(4), 1500); // 4 = já estava aberto
      return;
    }
    throw erro;
  }
  // Endereço do painel para o ícone da bandeja do Windows (Abrir painel / Encerrar).
  try {
    fs.mkdirSync('data', { recursive: true });
    fs.writeFileSync('data/painel.json', JSON.stringify({ url, pid: process.pid }));
  } catch {
    /* sem problema: a bandeja usa a porta padrão */
  }
  // A janela preta mostra só um painel de status. O resto vai para o painel e para data/logs.
  silenciarConsole();
  const { iniciarJanela } = await import('./sistema/janela.js');
  iniciarJanela({ bot, whatsapp, url, versao: lerVersao(), abrirPainel: () => abrirNavegador(url) });
  const { prepararEncerramento } = await import('./sistema/encerrar.js');
  const { limpouSessaoAntiga } = prepararEncerramento({ bot, whatsapp });
  if (process.env.ABRIR_NAVEGADOR !== 'false') abrirNavegador(url);

  // Já tinha conectado antes? Reconecta sozinho.
  if (!limpouSessaoAntiga && whatsapp.temSessaoSalva()) await whatsapp.iniciar();
  if (!limpouSessaoAntiga) numeros.iniciarSalvos().catch(() => {});
  // Estava ligado quando fechou? Volta a rodar.
  if (config.botEstado === 'ligado') bot.ligar();
  else if (config.botEstado === 'pausado') bot.pausado = true;
}

function lerVersao() {
  try {
    return JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
  } catch {
    return '';
  }
}

function abrirNavegador(url) {
  const comando =
    process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(comando, { windowsHide: true }, () => {});
}

/** Qualquer coisa que as bibliotecas escreverem no console vai para o arquivo de log. */
function silenciarConsole() {
  for (const metodo of ['log', 'info', 'warn', 'error', 'debug', 'trace']) {
    console[metodo] = (...partes) =>
      gravarLog('sistema', partes.map((p) => (p instanceof Error ? p.message : typeof p === 'string' ? p : inspect(p, { depth: 1 }))).join(' '),
        metodo === 'error' ? 'erro' : 'info');
  }
}

/** Responde como PromoBotGT nesse endereço? (outra janela/ícone já aberto) */
async function promobotgtAberto(url) {
  try {
    const resp = await fetch(`${url}/api/estado`, { signal: AbortSignal.timeout(3000) });
    const estado = await resp.json();
    return Boolean(estado?.servidor?.instancia || estado?.bot);
  } catch {
    return false;
  }
}

main().catch((erro) => {
  gravarLog('sistema', `erro fatal: ${erro.message}`, 'erro');
  process.stderr.write(`\n  ❌ O PromoBotGT parou: ${erro.message}\n`);
  process.exit(1);
});
