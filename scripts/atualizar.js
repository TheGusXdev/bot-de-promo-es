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
// Modo da bandeja do Windows: nada de tela; no fim imprime uma linha
// "@@PROMOBOTGT {json}" com a última mensagem e a lista de alterações.
const MODO_JSON = Boolean(process.env.ATUALIZACAO_JSON);
const resultado = {};
if (MODO_JSON) process.on('exit', () => console.log(`@@PROMOBOTGT ${JSON.stringify(resultado)}`));
const tela = MODO_JSON ? {
  cabecalho() {},
  ok: (t) => { resultado.mensagem = t; },
  passo: (t) => { resultado.mensagem = t; },
  aviso: (t) => { resultado.mensagem = t; resultado.aviso = true; },
} : {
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
function mostrarNovidades(novidades) {
  resultado.novidades = novidades;
  if (MODO_JSON) return;
  console.log('');
  console.log(`  ${cor('1', 'Atualização disponível')}`);
  console.log(`  ${cor('2', 'Alterações nesta versão:')}`);
  for (const n of novidades.slice(0, 8)) console.log(`    ${cor('2', '-')} ${n}`);
  if (novidades.length > 8) console.log(`    ${cor('2', `- e outras ${novidades.length - 8} alterações`)}`);
  console.log('');
}

async function querAtualizar(modo, novidades) {
  // Tecla U no PromoBotGT aberto: só mostra o que mudou e avisa (código 11).
  // Quem pergunta S/N é a própria janela, que já está lendo o teclado.
  if (modo === 'sempre') return true;
  if (process.env.ATUALIZACAO_SO_VERIFICAR) {
    mostrarNovidades(novidades);
    process.exitCode = 11;
    return false;
  }
  if (process.env.ABRIR_NAVEGADOR === 'false' || !process.stdin.isTTY) {
    tela.aviso('Tem versão nova. Abra o iniciar.bat para atualizar.');
    return false;
  }
  mostrarNovidades(novidades);
  const sim = await perguntar(`  Instalar a atualização agora? ${cor('1', '[S]')} Sim  ${cor('1', '[N]')} Não: `, { padrao: false });
  if (!sim) tela.passo('Atualização adiada. Mantendo a versão atual.');
  return sim;
}

const semNumero = (t) => t.replace(/ \(#\d+\)$/, '');
const desfazer = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

/** Últimos commits pelo feed público (github.com/.../commits/main.atom), do mais novo ao mais velho. */
async function lerFeed(repo) {
  const resp = await fetch(`https://github.com/${repo}/commits/main.atom`, {
    headers: { 'User-Agent': 'promobotgt', Accept: 'application/atom+xml' },
    signal: AbortSignal.timeout(10000),
  });
  if (!resp.ok) return null;
  const xml = await resp.text();
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
    const sha = e.match(/Commit\/([0-9a-f]{40})/)?.[1];
    // O <title> vem cortado com "…"; o título inteiro é a 1ª linha do <content>.
    const conteudo = desfazer(desfazer(e.match(/<content[^>]*>([\s\S]*?)<\/content>/)?.[1] ?? '')).replace(/<[^>]+>/g, '');
    const titulo = conteudo.trim().split('\n')[0].trim() || desfazer(e.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '').trim();
    return { sha, titulo: semNumero(titulo) };
  }).filter((c) => c.sha);
}

/**
 * Versões publicadas (github.com/.../releases.atom), da mais nova à mais velha.
 * null = repositório não encontrado; [] = ainda sem versões.
 */
async function lerVersoes(repo) {
  const resp = await fetch(`https://github.com/${repo}/releases.atom`, {
    headers: { 'User-Agent': 'promobotgt', Accept: 'application/atom+xml' },
    signal: AbortSignal.timeout(10000),
  });
  if (!resp.ok) return null;
  const xml = await resp.text();
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
    tag: desfazer(e.match(/\/releases\/tag\/([^"]+)"/)?.[1] ?? ''),
    titulo: desfazer(e.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '').trim(),
  })).filter((v) => v.tag);
}

async function main() {
  if (!process.env.ATUALIZACAO_INSTALAR) tela.cabecalho();
  const env = lerEnv();
  // Pedido na hora (tecla U / menu da bandeja): sempre procura, mesmo com "nunca".
  // ATUALIZACAO_SO_VERIFICAR: só lista (código 11) e quem chamou pergunta S/N;
  // depois do "Sim", roda de novo com ATUALIZACAO_INSTALAR para instalar direto.
  const modo = process.env.ATUALIZACAO_INSTALAR ? 'sempre'
    : process.env.ATUALIZACAO_MANUAL ? 'perguntar'
    : String(env.ATUALIZACAO_AUTOMATICA ?? '').trim().toLowerCase();
  if (['false', 'nunca', 'nao', 'não'].includes(modo)) return tela.ok('Atualização desligada (ATUALIZACAO_AUTOMATICA=nunca)');
  tela.passo('Procurando atualizações...');
  const sempre = modo === 'sempre' ? 'sempre' : 'perguntar'; // "true" (antigo) também pergunta

  // Instalado com git clone? Então é só puxar as novidades.
  if (fs.existsSync(path.join(RAIZ, '.git'))) {
    try {
      execFileSync('git', ['fetch', '-q'], { cwd: RAIZ, stdio: 'ignore', windowsHide: true });
      const log = execFileSync('git', ['log', '--format=%s', 'HEAD..@{u}'], { cwd: RAIZ, encoding: 'utf8', windowsHide: true }).trim();
      if (!log) return tela.ok('Você já está na versão mais nova');
      if (!(await querAtualizar(sempre, log.split('\n')))) return;
      execFileSync('git', ['pull', '--ff-only'], { cwd: RAIZ, stdio: 'inherit', windowsHide: true });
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

  const arquivoVersao = path.join(RAIZ, 'data', 'versao.json');
  let atual = {};
  try {
    atual = JSON.parse(fs.readFileSync(arquivoVersao, 'utf8'));
  } catch {
    /* primeira vez */
  }

  // 1º caminho: as versões publicadas (GitHub Releases: v1.0.0, v1.0.1...).
  // Sem nenhuma versão publicada: o feed de commits; e, por último, a API.
  // (O feed e o site não têm o limite de 60 consultas por hora da API.)
  let repo, sha, tag, novidades;
  if (!env.GITHUB_TOKEN) {
    for (repo of candidatos) {
      const versoes = await lerVersoes(repo).catch(() => null);
      if (!versoes) continue; // repositório não achado com esse nome
      if (!versoes.length) break; // ainda sem versões publicadas
      tag = versoes[0].tag;
      if (atual.tag === tag) return tela.ok(`Você já está na versão mais nova (${tag})`);
      const ate = versoes.findIndex((v) => v.tag === atual.tag);
      novidades = (ate >= 0 ? versoes.slice(0, ate) : versoes.slice(0, 1)).map((v) => `${v.tag}: ${v.titulo}`);
      break;
    }
  }
  if (!tag && !env.GITHUB_TOKEN) {
    for (repo of candidatos) {
      const feed = await lerFeed(repo).catch(() => null);
      if (!feed?.length) continue;
      sha = feed[0].sha;
      const ate = feed.findIndex((c) => c.sha === atual.sha);
      novidades = (ate >= 0 ? feed.slice(0, ate) : feed).map((c) => c.titulo);
      break;
    }
  }
  if (!tag && !sha) {
    let resp;
    for (repo of candidatos) {
      resp = await fetch(`https://api.github.com/repos/${repo}/commits/main`, {
        headers: cabecalhos,
        signal: AbortSignal.timeout(10000),
      });
      if (resp.ok) break;
    }
    if (!resp.ok) {
      const restante = resp.headers.get('x-ratelimit-remaining');
      const volta = Number(resp.headers.get('x-ratelimit-reset')) * 1000;
      if (restante === '0' && volta) {
        const minutos = Math.max(1, Math.ceil((volta - Date.now()) / 60000));
        tela.aviso(`O GitHub limitou as consultas por agora. Tente de novo em ${minutos} min.`);
      } else {
        tela.aviso(`Não deu para procurar atualizações agora (HTTP ${resp.status}). Mantendo a versão atual.`);
      }
      return;
    }
    const dados = await resp.json();
    sha = dados.sha;
    novidades = [semNumero(dados.commit?.message?.split('\n')[0] ?? sha.slice(0, 7))];
    if (atual.sha && atual.sha !== sha) {
      try {
        const cmp = await fetch(`https://api.github.com/repos/${repo}/compare/${atual.sha}...${sha}`, {
          headers: cabecalhos,
          signal: AbortSignal.timeout(10000),
        });
        if (cmp.ok) {
          const lista = ((await cmp.json()).commits ?? []).map((c) => semNumero(c.commit.message.split('\n')[0])).reverse();
          if (lista.length) novidades = lista;
        }
      } catch {
        /* sem lista: mostra só a última */
      }
    }
  }
  if (!tag && atual.sha === sha) return tela.ok('Você já está na versão mais nova');
  if (!novidades.length) novidades = [tag ?? sha.slice(0, 7)];
  if (!(await querAtualizar(sempre, novidades))) return;

  tela.passo('Baixando a versão nova...');
  // Download pelo codeload (também sem o limite da API); com token, pela API.
  const tar = await fetch(
    env.GITHUB_TOKEN ? `https://api.github.com/repos/${repo}/tarball/${sha}`
      : `https://codeload.github.com/${repo}/tar.gz/${tag ? `refs/tags/${tag}` : sha}`,
    { headers: cabecalhos, signal: AbortSignal.timeout(120000) },
  );
  if (!tar.ok) throw new Error(`download falhou (HTTP ${tar.status})`);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bot-promo-'));
  try {
    const arquivoTar = path.join(tmp, 'versao.tar.gz');
    fs.writeFileSync(arquivoTar, Buffer.from(await tar.arrayBuffer()));
    const pasta = path.join(tmp, 'x');
    fs.mkdirSync(pasta);
    // "tar" já vem no Windows 10/11, no Mac e no Linux
    execFileSync('tar', ['-xzf', arquivoTar, '-C', pasta], { windowsHide: true });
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
      try {
        fs.cpSync(de, path.join(RAIZ, nome), { recursive: true, force: true });
      } catch (erro) {
        // Arquivo aberto agora (ex.: PromoBotGT.exe): vai como "<nome>.novo" e troca na próxima abertura.
        if (!fs.statSync(de).isFile()) throw erro;
        fs.copyFileSync(de, path.join(RAIZ, `${nome}.novo`));
      }
    }
    fs.mkdirSync(path.dirname(arquivoVersao), { recursive: true });
    fs.writeFileSync(arquivoVersao, JSON.stringify({ tag, sha, quando: new Date().toISOString(), arquivos: arquivosNovos }));
    tela.ok(tag ? `PromoBotGT atualizado para a ${tag}!` : 'PromoBotGT atualizado!');
    process.exitCode = 10; // atualizou (quem chamou pode reabrir)
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

main().catch((erro) => {
  // Nunca impede o bot de abrir: se falhar, segue com a versão atual.
  tela.aviso(`Não deu para atualizar agora (${erro.message}). Mantendo a versão atual.`);
});
