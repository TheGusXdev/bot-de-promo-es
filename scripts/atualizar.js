/**
 * Atualização: roda toda vez que você abre o bot (iniciar.bat / iniciar.sh).
 *
 * Confere se saiu versão nova no GitHub e, se saiu, mostra o que mudou e PERGUNTA
 * se você quer atualizar agora. Sim: baixa e troca os arquivos na mesma pasta.
 * Não: abre a versão que você já tem (e pergunta de novo na próxima vez).
 * NUNCA mexe em: .env e promobotgt.conf (suas configurações), auth/ (login do WhatsApp), data/ (histórico).
 *
 * Também apaga arquivos de versões antigas que não existem mais.
 *
 * ATUALIZACAO_AUTOMATICA no .env:
 *   perguntar (padrão) | sempre (atualiza sem perguntar) | nunca
 * Aberto junto com o Windows (sem ninguém para responder): não atualiza, só avisa na próxima vez.
 * - (Opcional) GITHUB_TOKEN=... no .env só se um dia o repositório voltar a ser privado.
 *
 * Este script não usa nenhuma dependência (roda antes do npm install).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NAO_MEXER = new Set(['.env', 'promobotgt.conf', 'promozap.conf', 'auth', 'data', 'node_modules', '.git']);
// Arquivos que estão rodando agora: a versão nova vai para "<nome>.novo" e o iniciar troca na próxima linha.
const EM_USO = new Set(['iniciar.bat', 'iniciar.sh']);
// Arquivos de versões antigas que mudaram de lugar (são apagados se existirem).
const ANTIGOS = [
  'instalar.bat', 'instalar.sh', 'scripts/configurar.js', 'scripts/descobrir-canal.js',
  'src/bot.js', 'src/filter.js', 'src/format.js', 'src/selos.js', 'src/store.js', 'src/whatsapp.js',
  'src/inicializacao.js', 'src/versao.js', 'src/env-arquivo.js', 'src/canal.js', 'src/sources',
  'test/filter.test.js',
];

// ---------- Tela (cores funcionam no Windows 10/11, Mac e Linux) ----------
const cor = (c, t) => `\x1b[${c}m${t}\x1b[0m`;
const tela = {
  cabecalho() {
    console.log(`\n  ${cor('32', '⚡')} ${cor('1', 'PromoBotGT')}  ${cor('2', '· desenvolvido por GT')}`);
    console.log(`  ${cor('2', '─'.repeat(46))}`);
    console.log(`  ${cor('32', '✓')} Node.js ${process.version}`);
  },
  ok: (t) => console.log(`  ${cor('32', '✓')} ${t}`),
  passo: (t) => console.log(`  ${cor('36', '●')} ${t}`),
  aviso: (t) => console.log(`  ${cor('33', '!')} ${t}`),
};

function limparAntigos() {
  for (const rel of ANTIGOS) fs.rmSync(path.join(RAIZ, rel), { recursive: true, force: true });
}

/** Lista todos os arquivos de uma pasta (caminhos relativos), para saber o que a versão traz. */
function listarArquivos(pasta, base = pasta) {
  return fs.readdirSync(pasta, { withFileTypes: true }).flatMap((e) => {
    const completo = path.join(pasta, e.name);
    return e.isDirectory() ? listarArquivos(completo, base) : [path.relative(base, completo).split(path.sep).join('/')];
  });
}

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

/** Pergunta S/N no terminal. Sem resposta em `segundos`, fica com `padrao`. */
function perguntar(texto, { segundos = 60, padrao = false } = {}) {
  if (!process.stdin.isTTY) return Promise.resolve(padrao);
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const timer = setTimeout(() => { rl.close(); console.log(''); resolve(padrao); }, segundos * 1000);
    rl.question(texto, (resposta) => {
      clearTimeout(timer);
      rl.close();
      const r = resposta.trim().toLowerCase();
      resolve(r ? ['s', 'sim', 'y', 'yes'].includes(r) : padrao);
    });
  });
}

/** Mostra o que mudou e pergunta se quer atualizar. */
async function querAtualizar(modo, novidades) {
  if (modo === 'sempre') return true;
  if (process.env.ABRIR_NAVEGADOR === 'false' || !process.stdin.isTTY) {
    tela.aviso('Tem versão nova. Abra o iniciar.bat para atualizar.');
    return false;
  }
  console.log('');
  console.log(`  ${cor('1', 'Atualização disponível')}`);
  console.log(`  ${cor('2', 'Alterações nesta versão:')}`);
  for (const n of novidades.slice(0, 8)) console.log(`    ${cor('2', '-')} ${n}`);
  if (novidades.length > 8) console.log(`    ${cor('2', `- e outras ${novidades.length - 8} alterações`)}`);
  console.log('');
  const sim = await perguntar(`  Instalar a atualização agora? ${cor('1', '[S]')} Sim  ${cor('1', '[N]')} Não: `, { padrao: false });
  if (!sim) tela.passo('Atualização adiada. Mantendo a versão atual.');
  return sim;
}

async function main() {
  tela.cabecalho();
  const env = lerEnv();
  // Tecla U no PromoBotGT aberto: sempre procura e pergunta.
  const modo = process.env.ATUALIZACAO_MANUAL ? 'perguntar' : String(env.ATUALIZACAO_AUTOMATICA ?? '').trim().toLowerCase();
  if (['false', 'nunca', 'nao', 'não'].includes(modo)) return tela.ok('Atualização desligada (ATUALIZACAO_AUTOMATICA=nunca)');
  tela.passo('Procurando atualizações...');
  const sempre = modo === 'sempre' ? 'sempre' : 'perguntar'; // "true" (antigo) também pergunta

  // Instalado com git clone? Então é só puxar as novidades.
  if (fs.existsSync(path.join(RAIZ, '.git'))) {
    try {
      execFileSync('git', ['fetch', '-q'], { cwd: RAIZ, stdio: 'ignore' });
      const log = execFileSync('git', ['log', '--format=%s', 'HEAD..@{u}'], { cwd: RAIZ, encoding: 'utf8' }).trim();
      if (!log) return tela.ok('Você já está na versão mais nova');
      if (!(await querAtualizar(sempre, log.split('\n')))) return;
      execFileSync('git', ['pull', '--ff-only'], { cwd: RAIZ, stdio: 'inherit' });
      process.exitCode = 10; // atualizou
    } catch {
      tela.aviso('Não deu para atualizar pelo git. Abrindo a versão atual.');
    }
    return;
  }

  limparAntigos();

  const cabecalhos = { 'User-Agent': 'promobotgt', Accept: 'application/vnd.github+json' };
  if (env.GITHUB_TOKEN) cabecalhos.Authorization = `Bearer ${env.GITHUB_TOKEN}`;

  // Nome atual do repositório e, se ainda não existir, o nome antigo (o GitHub redireciona).
  const candidatos = env.BOT_REPOSITORIO ? [env.BOT_REPOSITORIO] : ['TheGusXdev/promobotgt', 'TheGusXdev/promozap'];
  let repo, resp;
  for (repo of candidatos) {
    resp = await fetch(`https://api.github.com/repos/${repo}/commits/main`, {
      headers: cabecalhos,
      signal: AbortSignal.timeout(10000),
    });
    if (resp.ok) break;
  }
  if (!resp.ok) {
    tela.aviso(`Não deu para procurar atualizações agora (HTTP ${resp.status}). Abrindo a versão atual.`);
    return;
  }
  const { sha, commit } = await resp.json();

  const arquivoVersao = path.join(RAIZ, 'data', 'versao.json');
  let atual = {};
  try {
    atual = JSON.parse(fs.readFileSync(arquivoVersao, 'utf8'));
  } catch {
    /* primeira vez */
  }
  if (atual.sha === sha) return tela.ok('Você já está na versão mais nova');

  // O que mudou desde a sua versão (títulos dos commits).
  let novidades = [(commit?.message?.split('\n')[0] ?? sha.slice(0, 7)).replace(/ \(#\d+\)$/, '')];
  if (atual.sha) {
    try {
      const cmp = await fetch(`https://api.github.com/repos/${repo}/compare/${atual.sha}...${sha}`, {
        headers: cabecalhos,
        signal: AbortSignal.timeout(10000),
      });
      if (cmp.ok) {
        const lista = ((await cmp.json()).commits ?? []).map((c) => c.commit.message.split('\n')[0].replace(/ \(#\d+\)$/, '')).reverse();
        if (lista.length) novidades = lista;
      }
    } catch {
      /* sem lista: mostra só a última */
    }
  }
  if (!(await querAtualizar(sempre, novidades))) return;

  tela.passo('Baixando a versão nova...');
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
    const arquivosNovos = listarArquivos(origem).filter((rel) => !NAO_MEXER.has(rel.split('/')[0]));

    // Apaga o que existia na versão anterior e saiu da nova.
    for (const rel of atual.arquivos ?? []) {
      if (!arquivosNovos.includes(rel) && !NAO_MEXER.has(rel.split('/')[0]) && !EM_USO.has(rel)) {
        fs.rmSync(path.join(RAIZ, rel), { force: true });
      }
    }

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
    fs.writeFileSync(arquivoVersao, JSON.stringify({ sha, quando: new Date().toISOString(), arquivos: arquivosNovos }));
    tela.ok('PromoBotGT atualizado!');
    process.exitCode = 10; // atualizou (quem chamou pode reabrir)
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

main().catch((erro) => {
  // Nunca impede o bot de abrir: se falhar, segue com a versão atual.
  tela.aviso(`Não deu para atualizar agora (${erro.message}). Abrindo a versão atual.`);
});
