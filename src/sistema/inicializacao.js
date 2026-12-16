import fs from 'node:fs';
import path from 'node:path';

/**
 * "Abrir junto com o Windows": cria um atalho na pasta Inicializar do Windows
 * que abre o bot minimizado (sem abrir o navegador) quando o computador liga.
 */
const RAIZ = process.cwd();

function pastaInicializar() {
  if (process.platform !== 'win32' || !process.env.APPDATA) return null;
  return path.join(process.env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup');
}

function caminhoAtalho() {
  const pasta = pastaInicializar();
  return pasta && path.join(pasta, 'PromoBotGT.cmd');
}

// Atalhos criados por versões antigas (nomes anteriores do app)
function atalhosAntigos() {
  const pasta = pastaInicializar();
  return pasta ? ['Bot de Promocoes.cmd', 'PromoZap.cmd'].map((n) => path.join(pasta, n)) : [];
}

/** Quem tinha o atalho com o nome antigo ganha o atalho novo (continua abrindo junto com o Windows). */
export function migrarAtalhoAntigo() {
  const atalho = caminhoAtalho();
  if (!atalho) return;
  if (fs.existsSync(atalho)) {
    // Atalho antigo (abria o iniciar.bat): passa a abrir o PromoBotGT.exe, sem janela.
    if (fs.existsSync(path.join(RAIZ, 'PromoBotGT.exe')) && !fs.readFileSync(atalho, 'utf8').includes('PromoBotGT.exe')) {
      definirInicializacao(true);
    }
    return;
  }
  if (atalhosAntigos().some((a) => fs.existsSync(a))) definirInicializacao(true);
}

export function estadoInicializacao() {
  const atalho = caminhoAtalho();
  const ligado = Boolean(atalho && (fs.existsSync(atalho) || atalhosAntigos().some((a) => fs.existsSync(a))));
  return { disponivel: Boolean(atalho), ligado };
}

export function definirInicializacao(ligar) {
  const atalho = caminhoAtalho();
  if (!atalho) throw new Error('Disponível só no Windows. No Mac/Linux, veja "Deixar rodando 24h" no README.');
  for (const a of atalhosAntigos()) fs.rmSync(a, { force: true });
  if (ligar) {
    const exe = path.join(RAIZ, 'PromoBotGT.exe');
    const abrir = fs.existsSync(exe)
      ? `start "" "${exe}" --inicio` // ícone na bandeja, sem navegador
      : 'start "PromoBotGT" /min cmd /c iniciar.bat';
    fs.writeFileSync(atalho, ['@echo off', `cd /d "${RAIZ}"`, 'set ABRIR_NAVEGADOR=false', abrir, ''].join('\r\n'));
  } else {
    fs.rmSync(atalho, { force: true });
  }
  return estadoInicializacao();
}
