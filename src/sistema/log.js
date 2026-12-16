import fs from 'node:fs';
import path from 'node:path';

/**
 * Logs do PromoBotGT: nada vai para a janela preta (ela fica limpa).
 * Tudo é gravado em data/logs/promobotgt.log. Quando o arquivo passa de
 * ~512 KB, ele vira promobotgt.old.log (o antigo é apagado), então os logs
 * nunca ocupam mais que ~1 MB.
 */
const PASTA = path.resolve('data/logs');
const ARQUIVO = path.join(PASTA, 'promobotgt.log');
const ANTIGO = path.join(PASTA, 'promobotgt.old.log');
const LIMITE = 512 * 1024;

let ativo = true;

/** Desliga a gravação (usado nos testes). */
export function desligarArquivoDeLog() {
  ativo = false;
}

function girar() {
  try {
    if (fs.statSync(ARQUIVO).size > LIMITE) fs.renameSync(ARQUIVO, ANTIGO);
  } catch {
    // arquivo ainda não existe
  }
}

export function gravarLog(origem, texto, nivel = 'info') {
  if (!ativo) return;
  try {
    fs.mkdirSync(PASTA, { recursive: true });
    girar();
    const quando = new Date().toLocaleString('pt-BR');
    fs.appendFileSync(ARQUIVO, `${quando} [${origem}]${nivel === 'erro' ? ' ERRO' : ''} ${String(texto).replace(/\s*\n\s*/g, ' ⏎ ')}\n`);
  } catch {
    // Log nunca pode derrubar o bot.
  }
}

export const caminhoDoLog = ARQUIVO;
