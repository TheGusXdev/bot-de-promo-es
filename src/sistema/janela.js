// Tela da janela preta (cmd): um painel de status limpo, que se atualiza sozinho.
// Os detalhes técnicos ficam no arquivo de log e no painel (Configurações › Logs).

import { config } from '../config.js';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { encerrar } from './encerrar.js';

const cor = {
  reset: '\x1b[0m',
  negrito: '\x1b[1m',
  fraco: '\x1b[2m',
  verde: '\x1b[32m',
  amarelo: '\x1b[33m',
  vermelho: '\x1b[31m',
  ciano: '\x1b[36m',
};
const pinta = (c, t) => `${cor[c]}${t}${cor.reset}`;
const bolinha = (c) => pinta(c, '●');

const ESTADOS_BOT = {
  ligado: ['verde', 'Ligado'],
  pausado: ['amarelo', 'Pausado'],
  desligado: ['vermelho', 'Desligado'],
};
const ESTADOS_WHATS = {
  conectado: ['verde', 'Conectado'],
  conectando: ['amarelo', 'Conectando...'],
  aguardando_leitura: ['amarelo', 'Esperando ler o QR Code no painel'],
  desligado: ['vermelho', 'Desconectado'],
};

function tempo(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
}
const hora = (d) => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

function montarTela(info) {
  const { bot, whatsapp, url, versao, inicio } = info;
  const [corBot, nomeBot] = ESTADOS_BOT[bot.estado] ?? ['vermelho', bot.estado];
  const [corWa, nomeWa] = ESTADOS_WHATS[whatsapp.estado] ?? ['amarelo', whatsapp.estado];
  const numero = whatsapp.estado === 'conectado' && whatsapp.numero ? pinta('fraco', `  (+${whatsapp.numero})`) : '';

  const naFila = bot.programadas.tamanho;
  let fila = naFila ? `${naFila} oferta(s) esperando` : 'vazia';
  if (naFila && bot.estado === 'ligado' && bot.proximoEnvio) {
    const falta = bot.proximoEnvio - Date.now();
    fila += pinta('fraco', falta > 0 ? `  · próxima em ${tempo(falta)}` : '  · enviando...');
  }

  const meiaNoite = new Date().setHours(0, 0, 0, 0);
  const hoje = bot.mensagens.filter((m) => m.quando >= meiaNoite);
  const enviadas = hoje.filter((m) => m.status === 'enviada').length;
  const testes = hoje.filter((m) => m.status === 'teste').length;
  const erros = hoje.filter((m) => m.status === 'erro').length;
  let envios = `${enviadas} enviada(s)`;
  if (testes) envios += pinta('fraco', ` · ${testes} de teste`);
  if (erros) envios += ` · ${pinta('vermelho', `${erros} com erro`)}`;

  const modo = config.dryRun ? pinta('amarelo', 'Modo teste') : pinta('verde', 'Produção');
  const linha = pinta('fraco', '─'.repeat(52));
  const rotulo = (t) => pinta('fraco', t.padEnd(11));

  return [
    '',
    `  ${pinta('verde', '⚡')} ${pinta('negrito', 'PromoBotGT')}  ${pinta('fraco', `v${versao} · desenvolvido por GT`)}`,
    `  ${linha}`,
    `  ${rotulo('Painel')}${pinta('ciano', url)}`,
    `  ${rotulo('Bot')}${bolinha(corBot)} ${nomeBot}`,
    `  ${rotulo('WhatsApp')}${bolinha(corWa)} ${nomeWa}${numero}`,
    `  ${rotulo('Envio')}${modo}`,
    `  ${rotulo('Fila')}${fila}`,
    `  ${rotulo('Hoje')}${envios}`,
    `  ${linha}`,
    pinta('fraco', `  Aberto desde ${hora(inicio)} · atualizado ${hora(Date.now())}`),
    '',
    ...(info.perguntando
      ? [
          `  ${pinta('negrito', 'Deseja encerrar o PromoBotGT?')}`,
          `  ${pinta('verde', '[S]')} Sim, e desconectar o WhatsApp`,
          `  ${pinta('amarelo', '[M]')} Sim, mas manter o WhatsApp conectado`,
          `  ${pinta('fraco', '[N]')} Não, continuar rodando`,
        ]
      : [
          `  ${pinta('negrito', '[O]')} ${pinta('fraco', 'abrir o painel')}   ${pinta('negrito', '[U]')} ${pinta('fraco', 'procurar atualizações')}   ${pinta('negrito', '[Q]')} ${pinta('fraco', 'encerrar')}`,
        ]),
    '',
  ].map((l) => `${l}\x1b[K`).join('\n');
}

/** Mostra a tela de status e redesenha a cada poucos segundos. */
export function iniciarJanela(dados) {
  const info = { ...dados, inicio: Date.now() };
  // Sem terminal de verdade (ex.: rodando em segundo plano): só uma linha simples.
  if (!process.stdout.isTTY) {
    process.stdout.write(`PromoBotGT aberto em ${info.url}\n`);
    return;
  }
  if (process.platform === 'win32') process.stdout.write('\x1b]0;PromoBotGT\x07'); // título da janela
  const desenhar = () => {
    try {
      // Volta ao topo e redesenha por cima (sem piscar a tela).
      process.stdout.write(`\x1b[?25l\x1b[H${montarTela(info)}\x1b[J`);
    } catch {
      /* se der erro ao desenhar, não derruba o bot */
    }
  };
  process.stdout.write('\x1b[2J');
  desenhar();
  const relogio = setInterval(() => { if (!info.atualizando) desenhar(); }, 5000);
  relogio.unref();
  info.whatsapp.on?.('estado', () => { if (!info.atualizando) desenhar(); });
  process.on('exit', () => process.stdout.write('\x1b[?25h'));

  // Teclas: Q (ou Ctrl+C) pergunta se quer encerrar.
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(true);
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (tecla) => {
      const t = tecla.toLowerCase();
      if (info.confirmandoAtualizacao) {
        if (t === 's' || t === 'n' || tecla === '\u001b') responderAtualizacao(info, desenhar, t === 's' ? 's' : 'n');
        return;
      }
      if (info.atualizando) return;
      if (!info.perguntando) {
        if (t === 'q' || tecla === '\u0003') { info.perguntando = true; desenhar(); }
        if (t === 'o') info.abrirPainel?.();
        if (t === 'u') procurarAtualizacao(info, desenhar);
        return;
      }
      if (t === 's') return encerrar({ desconectar: true, motivo: 'tecla na janela' });
      if (t === 'm') return encerrar({ desconectar: false, motivo: 'tecla na janela' });
      if (t === 'n' || tecla === '\u001b') { info.perguntando = false; desenhar(); }
    });
  }
}

/** Roda o atualizador com a tela do cmd, sem dar o teclado para ele. */
function rodarAtualizador(extra, aoTerminar) {
  const script = path.resolve('scripts', 'atualizar.js');
  const filho = spawn(process.execPath, [script], {
    // O teclado fica com esta janela: no Windows, dividir o teclado com outro
    // programa fazia a resposta (S) se perder.
    stdio: ['ignore', 'inherit', 'inherit'],
    env: { ...process.env, ABRIR_NAVEGADOR: 'true', ...extra },
  });
  filho.on('error', () => aoTerminar(1));
  filho.on('exit', (codigo) => aoTerminar(codigo));
}

/** Volta para a tela de status depois de procurar/instalar atualização. */
function voltarParaStatus(info, desenhar, espera = 1500) {
  info.confirmandoAtualizacao = false;
  clearTimeout(info.tempoResposta);
  setTimeout(() => {
    info.atualizando = false;
    process.stdout.write('\x1b[2J');
    desenhar();
  }, espera);
}

/**
 * Tecla U: procura atualização aqui mesmo. Se tiver, mostra o que mudou e
 * pergunta S/N. Sim: instala, fecha mantendo o WhatsApp conectado e o
 * iniciar.bat reabre na versão nova (o painel aberto recarrega sozinho).
 */
function procurarAtualizacao(info, desenhar) {
  info.atualizando = true;
  process.stdout.write('\x1b[2J\x1b[H');
  rodarAtualizador({ ATUALIZACAO_SO_VERIFICAR: '1', ATUALIZACAO_MANUAL: '1' }, (codigo) => {
    if (codigo !== 11) return voltarParaStatus(info, desenhar, 2500);
    info.confirmandoAtualizacao = true;
    process.stdout.write(`  Instalar a atualização agora? ${pinta('negrito', '[S]')} Sim  ${pinta('negrito', '[N]')} Não\n`);
    // Sem resposta em 60 s: não atualiza.
    info.tempoResposta = setTimeout(() => responderAtualizacao(info, desenhar, 'n'), 60000);
  });
}

function responderAtualizacao(info, desenhar, t) {
  if (!info.confirmandoAtualizacao) return;
  if (t === 's') {
    info.confirmandoAtualizacao = false;
    clearTimeout(info.tempoResposta);
    process.stdout.write(`  ${pinta('ciano', '●')} Instalando...\n`);
    rodarAtualizador({ ATUALIZACAO_INSTALAR: '1' }, (codigo) => {
      if (codigo === 10) {
        process.stdout.write('\n  Reabrindo o PromoBotGT na versão nova...\n');
        return encerrar({ desconectar: false, motivo: 'atualização', codigo: 3 });
      }
      voltarParaStatus(info, desenhar, 3000);
    });
    return;
  }
  process.stdout.write(`  ${pinta('ciano', '●')} Atualização adiada. Mantendo a versão atual.\n`);
  voltarParaStatus(info, desenhar);
}
