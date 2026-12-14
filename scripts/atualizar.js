/**
 * Atualização automática: roda sozinho toda vez que você abre o bot (iniciar.bat / iniciar.sh).
 *
 * Confere se saiu versão nova no GitHub e, se saiu, baixa e substitui os arquivos do bot.
 * NUNCA mexe em: .env (suas configurações), auth/ (login do WhatsApp), data/ (histórico).
 *
 * - Desligar: ATUALIZACAO_AUTOMATICA=false no .env
 * - Repositório privado: coloque GITHUB_TOKEN=... no .env (token só de leitura), senão a
 *   checagem é pulada sem erro.
 *
 * Este script não usa nenhuma dependência (roda antes do npm install).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NAO_MEXER = new Set(['.env', 'auth', 'data', 'node_modules', '.git']);
// Arquivos que estão rodando agora: a versão nova vai para "<nome>.novo" e o iniciar troca na próxima linha.
const EM_USO = new Set(['iniciar.bat', 'iniciar.sh']);

function lerEnv() {
  const env = {};
  try {
    for (const linha of fs.readFileSync(path.join(RAIZ, '.env'), 'utf8').split(/\r?\n/)) {
      const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) env[m[1]] = m[2];
    }
  } catch {
    /* sem .env ainda */
  }
  return { ...env, ...process.env };
}

async function main() {
  const env = lerEnv();
  if (String(env.ATUALIZACAO_AUTOMATICA).toLowerCase() === 'false') return;

  // Instalado com git clone? Então é só puxar as novidades.
  if (fs.existsSync(path.join(RAIZ, '.git'))) {
    try {
      execFileSync('git', ['pull', '--ff-only'], { cwd: RAIZ, stdio: 'inherit' });
    } catch {
      console.log('[atualização] não consegui atualizar pelo git, seguindo com a versão atual.');
    }
    return;
  }

  const repo = env.BOT_REPOSITORIO || 'TheGusXdev/bot-de-promo-es';
  const cabecalhos = { 'User-Agent': 'bot-de-promocoes', Accept: 'application/vnd.github+json' };
  if (env.GITHUB_TOKEN) cabecalhos.Authorization = `Bearer ${env.GITHUB_TOKEN}`;

  const resp = await fetch(`https://api.github.com/repos/${repo}/commits/main`, {
    headers: cabecalhos,
    signal: AbortSignal.timeout(10000),
  });
  if (!resp.ok) {
    if (resp.status === 404 && !env.GITHUB_TOKEN) {
      console.log('[atualização] repositório privado: coloque GITHUB_TOKEN no .env para atualizar sozinho (veja o README).');
    } else {
      console.log(`[atualização] não deu para verificar agora (HTTP ${resp.status}).`);
    }
    return;
  }
  const { sha, commit } = await resp.json();

  const arquivoVersao = path.join(RAIZ, 'data', 'versao.json');
  let atual = null;
  try {
    atual = JSON.parse(fs.readFileSync(arquivoVersao, 'utf8')).sha;
  } catch {
    /* primeira vez */
  }
  if (atual === sha) {
    console.log('[atualização] você já está na versão mais nova.');
    return;
  }

  console.log(`[atualização] baixando versão nova: ${commit?.message?.split('\n')[0] ?? sha.slice(0, 7)}`);
  const tar = await fetch(`https://api.github.com/repos/${repo}/tarball/${sha}`, {
    headers: cabecalhos,
    signal: AbortSignal.timeout(120000),
  });
  if (!tar.ok) throw new Error(`download falhou (HTTP ${tar.status})`);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bot-promo-'));
  try {
    const arquivoTar = path.join(tmp, 'versao.tar.gz');
    fs.writeFileSync(arquivoTar, Buffer.from(await tar.arrayBuffer()));
    const pasta = path.join(tmp, 'x');
    fs.mkdirSync(pasta);
    // "tar" já vem no Windows 10/11, no Mac e no Linux
    execFileSync('tar', ['-xzf', arquivoTar, '-C', pasta]);
    const origem = path.join(pasta, fs.readdirSync(pasta)[0]);

    for (const nome of fs.readdirSync(origem)) {
      if (NAO_MEXER.has(nome)) continue;
      const de = path.join(origem, nome);
      if (EM_USO.has(nome)) {
        const atualArquivo = path.join(RAIZ, nome);
        const igual = fs.existsSync(atualArquivo) && fs.readFileSync(atualArquivo).equals(fs.readFileSync(de));
        if (!igual) fs.copyFileSync(de, `${atualArquivo}.novo`);
        continue;
      }
      fs.cpSync(de, path.join(RAIZ, nome), { recursive: true, force: true });
    }
    fs.mkdirSync(path.dirname(arquivoVersao), { recursive: true });
    fs.writeFileSync(arquivoVersao, JSON.stringify({ sha, quando: new Date().toISOString() }));
    console.log('[atualização] pronto, bot atualizado!');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

main().catch((erro) => {
  // Nunca impede o bot de abrir: se falhar, segue com a versão atual.
  console.log(`[atualização] não consegui atualizar (${erro.message}), seguindo com a versão atual.`);
});
